"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Lock,
  Trash2,
} from "lucide-react";
import { Button, Field, Input, Panel, Select } from "@/components/ui";

export default function SettingsPage() {
  const [settings, setSettings] = useState<{
    defaultVisibility: string;
    allowComparisons: boolean;
    retentionDays: number;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [deletionBusy, setDeletionBusy] = useState(false);
  const [deletionPending, setDeletionPending] = useState(false);

  useEffect(() => {
    fetch("/api/settings")
      .then((response) => response.json())
      .then((json) => {
        if (json?.ok && json.settings) setSettings(json.settings);
      })
      .catch(() => {});
  }, []);

  async function save() {
    if (!settings) return;
    setBusy(true);
    setError(null);
    setSaved(false);
    try {
      const response = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      const json = await response.json().catch(() => null);
      if (!response.ok || !json?.ok) throw new Error(json?.error || "Save failed.");
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Save failed.");
    } finally {
      setBusy(false);
    }
  }

  async function requestDeletion() {
    setError(null);
    setDeletionBusy(true);
    try {
      const response = await fetch("/api/deletion-requests", { method: "POST" });
      const json = await response.json().catch(() => null);
      if (!response.ok || !json?.ok) throw new Error(json?.error || "Request failed.");
      setDeletionPending(true);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Request failed.");
    } finally {
      setDeletionBusy(false);
    }
  }

  if (!settings) return null;

  return (
    <div className="space-y-6">
      <Link href="/dashboard" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-foreground">
        <ArrowLeft className="size-4" /> Back to dashboard
      </Link>

      <div>
        <Lock className="size-4 shrink-0 text-violet-soft mt-0.5" />
        <h1 className="mt-2 font-display text-2xl font-semibold">Privacy &amp; settings</h1>
        <p className="mt-1 text-sm text-muted">
          Control who can see your Wrapped stories and how long Recaps keeps your data.
        </p>
      </div>

      <Panel className="p-5 space-y-5">
        <Field label="Default visibility" htmlFor="defaultVisibility">
          <p className="text-xs text-muted">
            New Wrappeds start with this visibility. You can change it per story before sharing.
          </p>
          <Select
            id="defaultVisibility"
            value={settings.defaultVisibility}
            onChange={(event) =>
              setSettings((current) => current ? { ...current, defaultVisibility: event.target.value } : null)
            }
            className="w-48"
          >
            <option value="private">Private — only you</option>
            <option value="unlisted">Unlisted — anyone with the link</option>
            <option value="public">Public — listed and shareable</option>
          </Select>
        </Field>

        <Field label="Allow comparisons" htmlFor="allowComparisons">
          <p className="text-xs text-muted">
            Let other people compare their Wrapped against yours using your Wrapped code.
          </p>
          <div className="flex items-center gap-2">
            <input
              id="allowComparisons"
              type="checkbox"
              checked={settings.allowComparisons}
              onChange={(event) =>
                setSettings((current) => current ? { ...current, allowComparisons: event.target.checked } : null)
              }
              className="rounded border-white/10 bg-[#07050f] text-violet-500 focus:ring-violet-500"
            />
          </div>
        </Field>

        <Field label="Data retention" htmlFor="retentionDays">
          <p className="text-xs text-muted">
            Generated Wrappeds older than this are candidates for cleanup. You can delete any story at any time.
          </p>
          <Input
            id="retentionDays"
            type="number"
            min="7"
            max="3650"
            value={String(settings.retentionDays)}
            onChange={(event) =>
              setSettings((current) => current ? { ...current, retentionDays: Number(event.target.value) || 365 } : null)
            }
          />
        </Field>

        {error && (
          <div className="rounded-xl border border-rose-400/25 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
            {error}
          </div>
        )}
        {saved && (
          <p className="text-[11px] text-emerald-300">Settings saved.</p>
        )}

        <Button onClick={save} disabled={busy} size="lg" className="w-full">
          {busy ? <span>Saving…</span> : "Save settings"}
        </Button>
      </Panel>

      <Panel className="p-5 space-y-4">
        <div className="flex items-start gap-3">
          <Trash2 className="size-4 shrink-0 text-rose-300 mt-0.5" />
          <div>
            <p className="text-sm font-medium">Delete your account</p>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              Request permanent deletion of your account and all Wrappeds. An
              administrator will review the request.
            </p>
          </div>
        </div>
        {deletionPending ? (
          <p className="text-[11px] text-rose-300">
            Deletion request submitted — an administrator will review it.
          </p>
        ) : (
          <Button
            variant="danger"
            onClick={requestDeletion}
            disabled={deletionBusy}
          >
            {deletionBusy ? "Submitting…" : "Request account deletion"}
          </Button>
        )}
      </Panel>
    </div>
  );
}
