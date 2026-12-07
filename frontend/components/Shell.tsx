"use client";
 
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { BrandMark } from "./Brand";
import { Icon, type IconName } from "./Icons";
import { useSession } from "./SessionProvider";
import { ThemeToggle } from "./ThemeToggle";
import { DEMO_ROLES } from "@/lib/demo";
import { SAFETY_BANNER } from "@/lib/format";
import type { Role } from "@/lib/types";
 
interface NavItem {
  href: string;
  label: string;
  icon: IconName;
}
 
const PUBLIC_NAV: NavItem[] = [
  { href: "/", label: "Home", icon: "home" },
  { href: "/explore", label: "Explore", icon: "compass" },
  { href: "/models", label: "Model results", icon: "chart" },
];
 
const NAV_BY_ROLE: Record<Role, NavItem[]> = {
  base: [
    { href: "/welcome", label: "My health", icon: "heart" },
    { href: "/explore", label: "Explore", icon: "compass" },
    { href: "/", label: "Home", icon: "home" },
  ],
  patient: [
    { href: "/me", label: "My health", icon: "heart" },
    { href: "/explore", label: "Explore", icon: "compass" },
    { href: "/", label: "Home", icon: "home" },
  ],
  doctor: [
    { href: "/doctor", label: "My patients", icon: "users" },
    { href: "/explore", label: "Explore", icon: "compass" },
    { href: "/models", label: "Model results", icon: "chart" },
    { href: "/", label: "Home", icon: "home" },
  ],
  admin: [
    { href: "/admin", label: "Users and audit", icon: "shield" },
    { href: "/models", label: "Model results", icon: "chart" },
    { href: "/explore", label: "Explore", icon: "compass" },
    { href: "/", label: "Home", icon: "home" },
  ],
  super_admin: [
    { href: "/admin", label: "Users and audit", icon: "shield" },
    { href: "/models", label: "Model results", icon: "chart" },
    { href: "/explore", label: "Explore", icon: "compass" },
    { href: "/", label: "Home", icon: "home" },
  ],
};
 
function isCurrent(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}
 
/**
 * Routes that can put a risk number or a patient record in front of someone. The safety
 * notice belongs there and nowhere else: repeated on the home page and on aggregate
 * population charts it is just noise, and a disclaimer people have learned to skip is
 * worse than one they read.
 */
const RISK_ROUTES = ["/me", "/doctor", "/models"];
 
function needsSafetyNotice(pathname: string): boolean {
  return RISK_ROUTES.some((route) => isCurrent(pathname, route));
}
 
export function Shell({ children }: { children: React.ReactNode }) {
  const { user, loading, signOut, demo, demoRole, setDemoRole } = useSession();
  const pathname = usePathname();
  const router = useRouter();
  // Explore and Model results work in the demo too (they read baked sample data via
  // the DEMO_MODE branch in lib/api.ts), so the full nav is shown in every build.
  const nav = user ? NAV_BY_ROLE[user.role] : PUBLIC_NAV;
 
  async function handleSignOut() {
    await signOut();
    router.push("/");
  }
 
  return (
    <>
      <header className="top">
        <div className="wrap">
          <Link className="brand" href="/" aria-label="HealthLens home">
            <BrandMark />
            HealthLens
          </Link>
          <div className="who">
            {demo ? (
              <div className="roleswitch">
                <span className="lbl">View as</span>
                <div className="seg" role="group" aria-label="Demo persona">
                  {DEMO_ROLES.map((r) => (
                    <button
                      key={r.role}
                      type="button"
                      aria-pressed={demoRole === r.role}
                      onClick={() => {
                        setDemoRole(r.role);
                        router.push(r.landing);
                      }}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
            <ThemeToggle />
            {demo ? (
              <span className="pill acc">{user?.display_name}</span>
            ) : loading ? (
              <span className="small muted">Checking sign-in…</span>
            ) : user ? (
              <>
                <span className="pill acc">{user.role}</span>
                <span>{user.display_name}</span>
                <button className="btn small" type="button" onClick={handleSignOut}>
                  <Icon name="logout" size={15} />
                  Sign out
                </button>
              </>
            ) : (
              <Link className="btn small" href="/login">
                Sign in
              </Link>
            )}
          </div>
        </div>
      </header>
 
      <nav className="nav" aria-label="Sections">
        <div className="wrap">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isCurrent(pathname, item.href) ? "page" : undefined}
            >
              <Icon name={item.icon} size={17} />
              {item.label}
            </Link>
          ))}
        </div>
      </nav>
 
      {needsSafetyNotice(pathname) ? (
        <div className="banner">
          <div className="wrap">{SAFETY_BANNER}</div>
        </div>
      ) : null}
 
      <main className="wrap">{children}</main>
 
      <footer className="wrap">
        Student project · survey numbers from CDC BRFSS 2025 · every patient in the demo is
        invented
      </footer>
    </>
  );
}
 