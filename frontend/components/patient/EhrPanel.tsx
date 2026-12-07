"use client";

import { useCallback, useEffect, useState } from "react";
import { WidgetCard } from "@/components/widgets";
import { apiBlob, apiDelete, apiGet, apiUpload, errorMessage } from "@/lib/api";
import { useResource } from "@/lib/useResource";
import type { EhrDoc, Items } from "@/lib/types";

function sizeLabel(bytes: number): string {
  return bytes >= 1024 * 1024
    ? `${(bytes / 1024 / 1024).toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

/** Upload a PDF, list the caller's documents, and preview one inline. Preview only. */
export function EhrPanel() {
  const load = useCallback(
    (signal: AbortSignal) => apiGet<Items<EhrDoc>>("/me/ehr", undefined, signal),
    [],
  );
  const docs = useResource(load);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewName, setPreviewName] = useState<string | null>(null);
  const [previewId, setPreviewId] = useState<string | null>(null);

  // Clean up the object URL whenever it changes or the panel unmounts.
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  function closePreview() {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setPreviewName(null);
    setPreviewId(null);
  }

  async function remove(doc: EhrDoc) {
    setBusy(true);
    setError(null);
    try {
      await apiDelete(`/me/ehr/${doc.id}`);
      if (previewId === doc.id) closePreview();
      docs.reload();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function upload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = ""; // allow re-selecting the same file later
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const form = new FormData();
      form.append("file", file);
      await apiUpload<EhrDoc>("/me/ehr", form);
      docs.reload();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function preview(doc: EhrDoc) {
    setError(null);
    try {
      const blob = await apiBlob(`/me/ehr/${doc.id}/file`);
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setPreviewUrl(URL.createObjectURL(blob));
      setPreviewName(doc.filename);
      setPreviewId(doc.id);
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  const items = docs.data?.items ?? [];

  return (
    <WidgetCard
      title="Your records (EHR)"
      hint="Upload a PDF to keep it with your profile"
      span={2}
    >
      <label className="btn" style={{ display: "inline-block", cursor: "pointer" }}>
        {busy ? "Uploading…" : "Upload a PDF"}
        <input
          type="file"
          accept="application/pdf"
          onChange={upload}
          disabled={busy}
          style={{ display: "none" }}
        />
      </label>
      {error ? (
        <p className="small" style={{ color: "var(--up)" }}>
          {error}
        </p>
      ) : null}

      {items.length === 0 ? (
        <p className="muted" style={{ marginTop: 10 }}>
          No documents yet. Upload a lab report or discharge summary to preview it here.
        </p>
      ) : (
        <div className="w-list" style={{ marginTop: 10 }}>
          {items.map((doc) => (
            <div className="it" key={doc.id}>
              <div>
                <strong>{doc.filename}</strong>
                <div className="sub">
                  {sizeLabel(doc.size_bytes)} · {new Date(doc.uploaded_at).toLocaleString("en-CA")}
                </div>
              </div>
              <div className="row" style={{ gap: 6 }}>
                <button type="button" className="btn small" onClick={() => preview(doc)}>
                  Preview
                </button>
                <button
                  type="button"
                  className="btn small"
                  style={{ color: "var(--up)" }}
                  disabled={busy}
                  onClick={() => remove(doc)}
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {previewUrl ? (
        <div style={{ marginTop: 12 }}>
          <div className="row between" style={{ marginBottom: 6, gap: 8 }}>
            <span className="small muted">Previewing {previewName}</span>
            <button type="button" className="btn small" onClick={closePreview}>
              Close preview
            </button>
          </div>
          <iframe
            title={`Preview of ${previewName ?? "document"}`}
            src={previewUrl}
            style={{ width: "100%", height: 520, border: "1px solid var(--line)", borderRadius: 8 }}
          />
        </div>
      ) : null}
    </WidgetCard>
  );
}
