"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { ApiError, apiGet, apiSend } from "@/lib/api";
import { DEMO_MODE, DEMO_USERS, type DemoRole } from "@/lib/demo";
import type { User } from "@/lib/types";

export interface Session {
  user: User | null;
  /** True until the first `/auth/me` answer comes back. */
  loading: boolean;
  refresh: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<User>;
  signUp: (fullName: string, email: string, password: string) => Promise<User>;
  signOut: () => Promise<void>;
  /** Demo build only: which sample persona is active, and how to switch it. */
  demo: boolean;
  demoRole: DemoRole | null;
  setDemoRole: (role: DemoRole) => void;
}

const SessionContext = createContext<Session | null>(null);

/**
 * The showcase build (NEXT_PUBLIC_DEMO_MODE=1) has no backend to call: it serves a
 * sample persona straight away and the header switches between personas. Everything
 * below the demo branch is the real, backend-backed session used in local dev.
 */
function DemoSessionProvider({ children }: { children: React.ReactNode }) {
  const [demoRole, setRole] = useState<DemoRole>("patient");
  const user = DEMO_USERS[demoRole];
  const setDemoRole = useCallback((role: DemoRole) => setRole(role), []);
  const noop = useCallback(async () => {}, []);
  const asUser = useCallback(async () => user, [user]);

  return (
    <SessionContext.Provider
      value={{
        user,
        loading: false,
        refresh: noop,
        signIn: asUser,
        signUp: asUser,
        signOut: noop,
        demo: true,
        demoRole,
        setDemoRole,
      }}
    >
      {children}
    </SessionContext.Provider>
  );
}

function LiveSessionProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      setUser(await apiGet<User>("/auth/me"));
    } catch (error: unknown) {
      // 401 simply means nobody is signed in; anything else also leaves us signed out.
      if (!(error instanceof ApiError)) setUser(null);
      else setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const signIn = useCallback(async (email: string, password: string) => {
    const signedIn = await apiSend<User>("POST", "/auth/login", { email, password });
    setUser(signedIn);
    setLoading(false);
    return signedIn;
  }, []);

  const signUp = useCallback(async (fullName: string, email: string, password: string) => {
    const created = await apiSend<User>("POST", "/auth/register", {
      full_name: fullName,
      email,
      password,
    });
    setUser(created);
    setLoading(false);
    return created;
  }, []);

  const signOut = useCallback(async () => {
    try {
      await apiSend<void>("POST", "/auth/logout");
    } finally {
      setUser(null);
    }
  }, []);

  const noSwitch = useCallback(() => {}, []);

  return (
    <SessionContext.Provider
      value={{
        user,
        loading,
        refresh,
        signIn,
        signUp,
        signOut,
        demo: false,
        demoRole: null,
        setDemoRole: noSwitch,
      }}
    >
      {children}
    </SessionContext.Provider>
  );
}

export function SessionProvider({ children }: { children: React.ReactNode }) {
  return DEMO_MODE ? (
    <DemoSessionProvider>{children}</DemoSessionProvider>
  ) : (
    <LiveSessionProvider>{children}</LiveSessionProvider>
  );
}

export function useSession(): Session {
  const session = useContext(SessionContext);
  if (!session) throw new Error("useSession must be used inside <SessionProvider>");
  return session;
}
