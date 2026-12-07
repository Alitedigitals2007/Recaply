"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, UserX, CheckCircle2, ShieldAlert } from "lucide-react";
import { Panel } from "@/components/ui";

type RequestRow = {
  id: string;
  userId: string;
  userName: string | null;
  userEmail: string | null;
  scope: string;
  generationId: string | null;
  status: string;
  notes: string | null;
  requestedAt: Date;
  completedAt: Date | null;
};

export default function DeletionClient({
  requests: initialRequests,
}: {
  requests: RequestRow[];
}) {
  const [requests, setRequests] = useState<RequestRow[]>(initialRequests);
  const [busy, setBusy] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  async function process(
    id: string,
    status: "completed" | "failed",
    adminNotes: string,
  ) {
    setBusy((prev) => new Set([...prev, id]));
    setError(null);
    try {
      const response = await fetch(`/api/admin/deletion-requests/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, notes: adminNotes || undefined }),
      });
      const json = await response.json().catch(() => null);
      if (!response.ok || !json?.ok) throw new Error(json?.error || "Failed.");
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
      setRequests((current) =>
        current.map((r) =>
          r.id === id ? { ...r, status, completedAt: new Date() } : r,
        ),
      );
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Request failed.");
    } finally {
      setBusy((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
  }

  return (
    <div className="space-y-6">
      <Link href="/admin" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-foreground">
        <ArrowLeft className="size-4" /> Back to overview
      </Link>

      <div>
        <UserX className="size-4 shrink-0 text-violet-soft mt-0.5" />
        <h1 className="mt-2 font-display text-2xl font-semibold">Deletion requests</h1>
        <p className="mt-1 text-sm text-muted">
          Review and approve or reject account/data deletion requests.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-400/25 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          {error}
        </div>
      )}
      {saved && (
        <p className="text-[11px] text-emerald-300">Request processed.</p>
      )}

      <Panel className="p-5">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted mb-3">
          Pending requests
        </p>
        {requests.length ? (
          <div className="overflow-x-auto border border-white/[0.07] rounded-xl">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-white/[0.06]">
                  <th className="pb-3 text-left text-xs text-muted font-normal">User</th>
                  <th className="pb-3 text-left text-xs text-muted font-normal">Scope</th>
                  <th className="pb-3 text-left text-xs text-muted font-normal">Requested</th>
                  <th className="pb-3 text-right text-xs text-muted font-normal">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {requests.map((r) => (
                  <tr key={r.id} className="group hover:bg-white/[0.02]">
                    <td className="py-3 text-[11px]">
                      <div className="flex items-center gap-2">
                        {r.userName ? (
                          <span className="font-medium">{r.userName}</span>
                        ) : (
                          <span className="font-medium text-muted">{r.userId.slice(0, 8)}…</span>
                        )}
                      </div>
                      <p className="mt-0.5 text-[10px] text-muted">{r.userEmail}</p>
                    </td>
                    <td className="py-3 text-[11px] text-muted">
                      {r.scope} {r.generationId ? `· ${String(r.generationId).slice(0, 8)}…` : ""}
                    </td>
                    <td className="py-3 text-[11px] text-muted">
                      {new Date(r.requestedAt).toLocaleString()}
                    </td>
                    <td className="py-3 text-right">
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => process(r.id, "completed", "")}
                          disabled={busy.has(r.id)}
                          className="grid size-8 place-items-center rounded-lg border border-emerald-400/30 bg-emerald-400/10 text-emerald-200 text-[10px] transition-colors hover:bg-emerald-400/20 disabled:opacity-50"
                          title="Approve"
                        >
                          <CheckCircle2 className="size-3.5" />
                        </button>
                        <button
                          onClick={() => {
                            const notes = prompt(
                              "Reason for rejection (optional):",
                            );
                            process(r.id, "failed", notes ?? "");
                          }}
                          disabled={busy.has(r.id)}
                          className="grid size-8 place-items-center rounded-lg border border-rose-400/30 bg-rose-400/10 text-rose-200 text-[10px] transition-colors hover:bg-rose-400/20 disabled:opacity-50"
                          title="Reject"
                        >
                          <ShieldAlert className="size-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-sm text-muted">No deletion requests.</p>
        )}
      </Panel>
    </div>
  );
}
