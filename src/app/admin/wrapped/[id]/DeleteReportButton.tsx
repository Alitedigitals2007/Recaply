"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function DeleteReportButton({ id }: { id: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function del() {
    if (!window.confirm("Delete this saved Wrapped report? This soft-deletes it (content is no longer shown) and is audit-logged.")) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/wrapped/${id}`, { method: "DELETE" });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Delete failed.");
        setBusy(false);
        return;
      }
      router.push("/admin/wrapped");
      router.refresh();
    } catch {
      setError("Delete failed — network error.");
      setBusy(false);
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={() => void del()}
        disabled={busy}
        className="cursor-pointer rounded-full border border-red-300/50 bg-red-950/50 px-5 py-2.5 text-[12px] font-black tracking-wide text-red-100 uppercase transition-colors hover:bg-red-900/60 disabled:opacity-50"
      >
        {busy ? "Deleting…" : "Delete report"}
      </button>
      {error ? <p className="mt-2 text-sm text-red-200">{error}</p> : null}
    </div>
  );
}
