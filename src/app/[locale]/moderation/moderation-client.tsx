"use client";

import { Check, EyeOff, ShieldAlert, Trash2, UserX } from "lucide-react";
import { useEffect, useState } from "react";

import { getMessages, type Locale } from "@/i18n";
import { edgeApiFetch } from "@/lib/edge-api.client";
import type { DataMode } from "@/modules/demo/store";

interface ModerationReport {
  id: string;
  reference: string;
  profile: string;
  reason: string;
  details?: string | null;
  snapshot?: Record<string, unknown>;
  status: "open" | "resolved" | "escalated";
  createdAt: string;
}

type ModerationAction =
  "dismiss" | "hide_profile" | "remove_content" | "suspend_account";
type RemovableField = "bio" | "avatar" | "area" | "contact_links";

export function ModerationClient({
  locale,
  dataMode,
}: {
  locale: Locale;
  dataMode: DataMode;
}) {
  const m = getMessages(locale);
  const [reports, setReports] = useState<ModerationReport[]>(
    dataMode === "fixture"
      ? [
          {
            id: "00000000-0000-4000-8000-000000000001",
            reference: "MM-20260713-7K2QF",
            profile: "sample-profile",
            reason: "spam",
            status: "open",
            createdAt: "2026-07-13T01:00:00.000Z",
          },
        ]
      : [],
  );
  const [loading, setLoading] = useState(dataMode === "supabase");
  const [error, setError] = useState("");
  const [workingId, setWorkingId] = useState<string | null>(null);
  const [actionReasons, setActionReasons] = useState<Record<string, string>>(
    {},
  );
  const [contentFields, setContentFields] = useState<
    Record<string, RemovableField>
  >({});

  useEffect(() => {
    if (dataMode !== "supabase") return;
    const controller = new AbortController();
    void edgeApiFetch("/api/moderation/reports", {
      headers: { accept: "application/json" },
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) throw new Error("queue unavailable");
        return (await response.json()) as {
          data: Array<Omit<ModerationReport, "profile">>;
        };
      })
      .then((payload) => {
        setReports(
          payload.data.map((report) => ({
            ...report,
            profile:
              typeof report.snapshot?.username === "string"
                ? report.snapshot.username
                : "unknown",
          })),
        );
      })
      .catch((requestError: unknown) => {
        if (
          requestError instanceof DOMException &&
          requestError.name === "AbortError"
        )
          return;
        setError(m.common.states.error);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [dataMode, m.common.states.error]);

  async function moderate(id: string, action: ModerationAction) {
    const reason = actionReasons[id]?.trim() ?? "";
    if (reason.length < 3) return;
    if (dataMode === "fixture") {
      setReports((current) =>
        current.map((report) =>
          report.id === id ? { ...report, status: "resolved" } : report,
        ),
      );
      return;
    }
    setWorkingId(id);
    setError("");
    try {
      const response = await edgeApiFetch("/api/moderation/reports", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          id,
          action,
          reason,
          ...(action === "remove_content"
            ? { contentField: contentFields[id] ?? "bio" }
            : {}),
        }),
      });
      if (!response.ok) throw new Error("update failed");
      setReports((current) => current.filter((report) => report.id !== id));
    } catch {
      setError(m.common.states.error);
    } finally {
      setWorkingId(null);
    }
  }

  const reasonLabel = (reason: string) =>
    ({
      harassment: m.moderation.reasonHarassment,
      explicit: m.moderation.reasonExplicit,
      impersonation: m.moderation.reasonImpersonation,
      personal_info: m.moderation.reasonPersonalInfo,
      spam: m.moderation.reasonSpam,
      copyright: m.moderation.reasonCopyright,
      other: m.moderation.reasonOther,
    })[reason] ?? reason;
  const openReports = reports.filter((report) => report.status === "open");

  if (loading) {
    return (
      <div className="mt-8 grid gap-3" role="status" aria-busy="true">
        {[0, 1].map((item) => (
          <div
            key={item}
            className="bg-surface-strong h-52 animate-pulse rounded-3xl motion-reduce:animate-none"
          />
        ))}
      </div>
    );
  }

  return openReports.length > 0 ? (
    <div className="mt-8 grid gap-4">
      {error && (
        <p
          role="alert"
          className="bg-danger-soft text-danger rounded-2xl px-4 py-3 font-semibold"
        >
          {error}
        </p>
      )}
      {openReports.map((report) => (
        <article
          key={report.reference}
          className="border-line bg-surface rounded-3xl border p-5 shadow-xs sm:p-6"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="text-danger text-xs font-black uppercase">
                {m.moderation.statusOpen}
              </p>
              <h2 className="mt-1 text-xl font-black">@{report.profile}</h2>
              <p className="text-muted mt-1 text-sm font-semibold">
                {m.moderation.reportReference}: {report.reference}
              </p>
            </div>
            <span className="bg-danger-soft text-danger rounded-full px-3 py-1.5 text-sm font-bold">
              {reasonLabel(report.reason)}
            </span>
          </div>
          <div className="bg-surface-strong mt-5 rounded-2xl p-4">
            <p className="text-sm font-black">{m.moderation.contentSnapshot}</p>
            <p className="text-muted mt-2 text-sm leading-6 whitespace-pre-wrap">
              {report.details ||
                (typeof report.snapshot?.bio === "string"
                  ? report.snapshot.bio
                  : m.common.states.empty)}
            </p>
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <label className="grid gap-2 text-sm font-bold sm:col-span-2">
              {m.moderation.actionReason}
              <textarea
                value={actionReasons[report.id] ?? ""}
                onChange={(event) =>
                  setActionReasons((current) => ({
                    ...current,
                    [report.id]: event.target.value,
                  }))
                }
                maxLength={2000}
                rows={3}
                required
                aria-describedby={`action-reason-hint-${report.id}`}
                className="border-strong bg-canvas focus:border-brand focus:ring-brand/18 resize-y rounded-xl border p-3 outline-none focus:ring-3"
              />
              <span
                id={`action-reason-hint-${report.id}`}
                className="text-muted leading-5 font-normal"
              >
                {m.moderation.actionReasonHint}
              </span>
            </label>
            <label className="grid gap-2 text-sm font-bold">
              {m.moderation.contentField}
              <select
                value={contentFields[report.id] ?? "bio"}
                onChange={(event) =>
                  setContentFields((current) => ({
                    ...current,
                    [report.id]: event.target.value as RemovableField,
                  }))
                }
                className="border-strong bg-canvas focus:border-brand focus:ring-brand/18 min-h-11 rounded-xl border px-3 outline-none focus:ring-3"
              >
                <option value="bio">{m.moderation.contentBio}</option>
                <option value="avatar">{m.moderation.contentAvatar}</option>
                <option value="area">{m.moderation.contentArea}</option>
                <option value="contact_links">
                  {m.moderation.contentContactLinks}
                </option>
              </select>
            </label>
          </div>
          <div className="mt-5 flex flex-wrap justify-end gap-2">
            <button
              type="button"
              disabled={
                workingId === report.id ||
                (actionReasons[report.id]?.trim().length ?? 0) < 3
              }
              onClick={() => void moderate(report.id, "dismiss")}
              className="border-line hover:bg-surface-strong focus-visible:outline-brand inline-flex min-h-11 items-center gap-2 rounded-xl border px-4 font-bold focus-visible:outline-3 disabled:opacity-60"
            >
              <Check aria-hidden="true" className="size-4" />
              {m.moderation.actionDismiss}
            </button>
            <button
              type="button"
              disabled={
                workingId === report.id ||
                (actionReasons[report.id]?.trim().length ?? 0) < 3
              }
              onClick={() => void moderate(report.id, "hide_profile")}
              className="bg-danger focus-visible:outline-danger inline-flex min-h-11 items-center gap-2 rounded-xl px-4 font-bold text-white hover:opacity-90 focus-visible:outline-3 disabled:opacity-60"
            >
              <EyeOff aria-hidden="true" className="size-4" />
              {m.moderation.actionHide}
            </button>
            <button
              type="button"
              disabled={
                workingId === report.id ||
                (actionReasons[report.id]?.trim().length ?? 0) < 3
              }
              onClick={() => void moderate(report.id, "remove_content")}
              className="border-danger/40 text-danger hover:bg-danger-soft focus-visible:outline-danger inline-flex min-h-11 items-center gap-2 rounded-xl border px-4 font-bold focus-visible:outline-3 disabled:opacity-60"
            >
              <Trash2 aria-hidden="true" className="size-4" />
              {m.moderation.actionRemove}
            </button>
            <button
              type="button"
              disabled={
                workingId === report.id ||
                (actionReasons[report.id]?.trim().length ?? 0) < 3
              }
              onClick={() => void moderate(report.id, "suspend_account")}
              className="bg-danger focus-visible:outline-danger inline-flex min-h-11 items-center gap-2 rounded-xl px-4 font-bold text-white hover:opacity-90 focus-visible:outline-3 disabled:opacity-60"
            >
              <UserX aria-hidden="true" className="size-4" />
              {m.moderation.actionSuspend}
            </button>
          </div>
        </article>
      ))}
    </div>
  ) : (
    <div className="border-strong bg-surface/50 mt-8 rounded-3xl border border-dashed px-5 py-14 text-center">
      {error ? (
        <p role="alert" className="text-danger font-semibold">
          {error}
        </p>
      ) : (
        <>
          <span className="bg-brand-soft text-brand mx-auto grid size-13 place-items-center rounded-2xl">
            <ShieldAlert aria-hidden="true" className="size-6" />
          </span>
          <h2 className="mt-5 text-2xl font-black">
            {m.moderation.queueEmpty}
          </h2>
        </>
      )}
    </div>
  );
}
