"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useDropzone } from "react-dropzone";
import { toast } from "sonner";
import axios from "axios";
import { api, extractErrorMessage } from "@/lib/api";

type Phase = "idle" | "selected" | "uploading" | "processing" | "done" | "error";

type Step = {
  key: string;
  label: string;
  status: "pending" | "active" | "done" | "failed";
};

type StatusResponse = {
  status?: string;
  stage?: string;
  progress?: number;
  steps?: Array<{ key: string; status: string; label?: string }>;
  error?: string;
};

const PIPELINE: Array<{ key: string; label: string; aliases: string[] }> = [
  {
    key: "validated",
    label: "File validated",
    aliases: ["validated", "file_validated", "uploaded", "received"],
  },
  {
    key: "spadl",
    label: "Converting to SPADL format",
    aliases: ["spadl", "spadl_converted", "converted", "converting"],
  },
  {
    key: "xg",
    label: "Computing xG model",
    aliases: ["xg", "xg_computed", "xg_model"],
  },
  {
    key: "xt",
    label: "Running xT mapping",
    aliases: ["xt", "xt_mapped", "xt_mapping"],
  },
  {
    key: "vaep",
    label: "VAEP pipeline",
    aliases: ["vaep", "vaep_computed", "vaep_pipeline"],
  },
  {
    key: "report",
    label: "Generating AI tactical report",
    aliases: ["report", "ai_report", "ai_report_generated", "tactical_report"],
  },
];

const DONE_STATES = new Set(["ready", "complete", "completed", "done", "success"]);
const FAIL_STATES = new Set(["failed", "error", "errored"]);

function bytes(n: number) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

function estimateRows(file: File) {
  // Heuristic: avg CSV row ~120 bytes; parquet is denser, skip estimate
  if (file.name.toLowerCase().endsWith(".parquet")) return null;
  const approx = Math.round(file.size / 120);
  return approx;
}

function mapStepsFromStatus(s: StatusResponse | null): Step[] {
  if (!s) {
    return PIPELINE.map((p) => ({
      key: p.key,
      label: p.label,
      status: "pending",
    }));
  }
  // If backend provides explicit step list, trust it
  if (s.steps && s.steps.length > 0) {
    const byKey: Record<string, "pending" | "active" | "done" | "failed"> = {};
    for (const st of s.steps) {
      const match = PIPELINE.find(
        (p) =>
          p.key === st.key ||
          p.aliases.includes(st.key.toLowerCase()) ||
          (st.label &&
            p.aliases.some((a) =>
              (st.label as string).toLowerCase().includes(a)
            ))
      );
      if (!match) continue;
      const raw = st.status.toLowerCase();
      if (DONE_STATES.has(raw)) byKey[match.key] = "done";
      else if (FAIL_STATES.has(raw)) byKey[match.key] = "failed";
      else if (raw === "active" || raw === "running" || raw === "processing")
        byKey[match.key] = "active";
      else byKey[match.key] = "pending";
    }
    return PIPELINE.map((p) => ({
      key: p.key,
      label: p.label,
      status: byKey[p.key] ?? "pending",
    }));
  }
  // Otherwise infer from current stage
  const stage = (s.stage ?? s.status ?? "").toLowerCase();
  if (DONE_STATES.has(stage)) {
    return PIPELINE.map((p) => ({ key: p.key, label: p.label, status: "done" }));
  }
  if (FAIL_STATES.has(stage)) {
    return PIPELINE.map((p, i) => ({
      key: p.key,
      label: p.label,
      status: i === 0 ? "failed" : "pending",
    }));
  }
  const activeIdx = PIPELINE.findIndex((p) =>
    p.aliases.some((a) => stage.includes(a))
  );
  return PIPELINE.map((p, i) => ({
    key: p.key,
    label: p.label,
    status:
      activeIdx === -1
        ? i === 0
          ? "active"
          : "pending"
        : i < activeIdx
        ? "done"
        : i === activeIdx
        ? "active"
        : "pending",
  }));
}

export default function UploadPage() {
  const [phase, setPhase] = useState<Phase>("idle");
  const [file, setFile] = useState<File | null>(null);
  const [progress, setProgress] = useState(0);
  const [matchId, setMatchId] = useState<string | null>(null);
  const [status, setStatus] = useState<StatusResponse | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const pollRef = useRef<number | null>(null);

  const { getRootProps, getInputProps, isDragActive, isDragReject, open } =
    useDropzone({
      multiple: false,
      noClick: true,
      noKeyboard: true,
      disabled: phase !== "idle" && phase !== "selected",
      accept: {
        "text/csv": [".csv"],
        "application/vnd.ms-excel": [".csv"],
        "application/octet-stream": [".parquet"],
        "application/vnd.apache.parquet": [".parquet"],
      },
      validator: (f) => {
        const ok = /\.(csv|parquet)$/i.test(f.name);
        if (!ok)
          return { code: "file-invalid-type", message: "Only .csv or .parquet" };
        if (f.size > 5 * 1024 * 1024)
          return { code: "file-too-large", message: "Max 5 MB" };
        return null;
      },
      onDrop: (accepted, rejected) => {
        if (rejected.length > 0) {
          toast.error(rejected[0].errors[0]?.message ?? "File rejected");
          return;
        }
        if (accepted[0]) {
          setFile(accepted[0]);
          setPhase("selected");
        }
      },
    });

  // Poll status when processing
  useEffect(() => {
    if (phase !== "processing" || !matchId) return;
    let cancelled = false;

    const tick = async () => {
      try {
        const { data } = await api.get<StatusResponse>(
          `/api/v1/matches/${matchId}/status`
        );
        if (cancelled) return;
        setStatus(data);
        const s = (data.status ?? data.stage ?? "").toLowerCase();
        if (DONE_STATES.has(s)) {
          setPhase("done");
          return;
        }
        if (FAIL_STATES.has(s)) {
          setErrorMsg(data.error ?? "Processing failed");
          setPhase("error");
          return;
        }
      } catch (err) {
        if (cancelled) return;
        // Tolerate transient errors; keep polling
        // eslint-disable-next-line no-console
        console.warn("status poll failed", err);
      }
    };

    tick();
    pollRef.current = window.setInterval(tick, 2000);
    return () => {
      cancelled = true;
      if (pollRef.current) {
        window.clearInterval(pollRef.current);
        pollRef.current = null;
      }
    };
  }, [phase, matchId]);

  const startUpload = useCallback(async () => {
    if (!file) return;
    const form = new FormData();
    form.append("file", file);
    const controller = new AbortController();
    abortRef.current = controller;
    setPhase("uploading");
    setProgress(0);
    setErrorMsg(null);
    try {
      const { data } = await api.post("/api/v1/matches/upload", form, {
        headers: { "Content-Type": "multipart/form-data" },
        signal: controller.signal,
        onUploadProgress: (e) => {
          if (e.total) setProgress(Math.round((e.loaded / e.total) * 100));
        },
      });
      const id = data?.id ?? data?.match_id;
      if (!id) throw new Error("Backend didn't return a match ID");
      setMatchId(String(id));
      setPhase("processing");
      toast.success("Upload complete — analysis started");
    } catch (err) {
      if (axios.isCancel(err) || (err as Error)?.name === "CanceledError") {
        setPhase("selected");
        return;
      }
      const message = extractErrorMessage(err) || "Upload failed";
      setErrorMsg(message);
      setPhase("error");
      toast.error(message);
    }
  }, [file]);

  const reset = useCallback(() => {
    abortRef.current?.abort();
    setFile(null);
    setProgress(0);
    setMatchId(null);
    setStatus(null);
    setErrorMsg(null);
    setPhase("idle");
  }, []);

  const steps = mapStepsFromStatus(status);
  const rowEstimate = file ? estimateRows(file) : null;

  return (
    <div className="space-y-8">
      {/* Header */}
      <header className="space-y-1.5">
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-gold">
          Step{" "}
          {phase === "done"
            ? "3 of 3"
            : phase === "processing" || phase === "uploading"
            ? "2 of 3"
            : "1 of 3"}
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-text">
          Upload match
        </h1>
        <p className="text-sm text-text-sub max-w-prose">
          Drop in event data and we&apos;ll convert it to SPADL, compute xG/xT/VAEP,
          and generate a full AI scouting report.
        </p>
      </header>

      {/* Step indicator */}
      <ol className="flex items-center gap-2 text-xs">
        {["Upload", "Analyze", "Done"].map((label, i) => {
          const stepNum = i + 1;
          const currentStep =
            phase === "idle" || phase === "selected"
              ? 1
              : phase === "uploading" || phase === "processing" || phase === "error"
              ? 2
              : 3;
          const state =
            stepNum < currentStep
              ? "done"
              : stepNum === currentStep
              ? "active"
              : "upcoming";
          return (
            <li key={label} className="flex items-center gap-2">
              <span
                className={[
                  "grid h-6 w-6 place-items-center rounded-full text-[11px] font-semibold ring-1 transition-colors",
                  state === "done"
                    ? "bg-success/15 text-success ring-success/30"
                    : state === "active"
                    ? "bg-gold text-surface ring-gold"
                    : "bg-surface-2 text-text-sub ring-border",
                ].join(" ")}
                aria-current={state === "active" ? "step" : undefined}
              >
                {state === "done" ? (
                  <svg
                    viewBox="0 0 16 16"
                    className="h-3 w-3"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M3 8.5L6.5 12L13 5" />
                  </svg>
                ) : (
                  stepNum
                )}
              </span>
              <span
                className={[
                  "font-medium",
                  state === "active"
                    ? "text-text"
                    : state === "done"
                    ? "text-text"
                    : "text-text-sub",
                ].join(" ")}
              >
                {label}
              </span>
              {i < 2 && <span className="mx-1 h-px w-8 bg-border" aria-hidden />}
            </li>
          );
        })}
      </ol>

      {/* STEP 1 — Upload */}
      {(phase === "idle" || phase === "selected" || phase === "uploading") && (
        <section className="space-y-4">
          <div
            {...getRootProps({
              className: [
                "relative rounded-2xl border-2 border-dashed p-10 sm:p-12 transition-all",
                isDragReject
                  ? "border-danger bg-danger/5"
                  : isDragActive
                  ? "border-gold bg-gold/[0.04]"
                  : "border-border bg-surface-2 hover:border-gold/40",
                phase === "uploading" ? "cursor-progress" : "",
              ].join(" "),
            })}
            aria-label="File drop zone"
          >
            <input {...getInputProps()} aria-label="Match data file" />

            <div className="flex flex-col items-center text-center">
              <span
                aria-hidden="true"
                className={[
                  "mb-5 grid h-16 w-16 place-items-center rounded-2xl transition-colors",
                  isDragActive
                    ? "bg-gold/15 text-gold ring-1 ring-gold/30"
                    : "bg-surface-3 text-text-sub",
                ].join(" ")}
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-7 w-7"
                  aria-hidden="true"
                >
                  <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" />
                  <polyline points="17 8 12 3 7 8" />
                  <line x1="12" y1="3" x2="12" y2="15" />
                </svg>
              </span>

              <h2 className="font-display text-2xl font-semibold text-text">
                {isDragActive
                  ? "Drop to upload"
                  : "Drag & drop your match data"}
              </h2>
              <p className="mt-2 max-w-md text-sm text-text-sub">
                Supported formats: <span className="text-text">.csv</span> and{" "}
                <span className="text-text">.parquet</span>. Up to 5 MB.
              </p>

              <button
                type="button"
                onClick={open}
                disabled={phase === "uploading"}
                className="mt-6 inline-flex h-11 items-center gap-2 rounded-lg border border-border bg-surface-3 px-4 text-sm font-medium text-text hover:border-gold/40 hover:text-gold transition-colors disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/40"
              >
                Browse files
              </button>
            </div>
          </div>

          {/* File preview */}
          {file && (
            <div className="rounded-xl border border-border bg-surface-2 p-4 sm:p-5">
              <div className="flex items-start gap-4">
                <span
                  aria-hidden="true"
                  className="grid h-12 w-12 place-items-center rounded-lg bg-gold/10 text-gold ring-1 ring-gold/20"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-5 w-5"
                    aria-hidden="true"
                  >
                    <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
                    <polyline points="14 2 14 8 20 8" />
                  </svg>
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-text">
                    {file.name}
                  </p>
                  <dl className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-text-sub">
                    <div className="flex gap-1">
                      <dt>Size:</dt>
                      <dd className="text-text tabular-nums">
                        {bytes(file.size)}
                      </dd>
                    </div>
                    {rowEstimate !== null && (
                      <div className="flex gap-1">
                        <dt>Est. rows:</dt>
                        <dd className="text-text tabular-nums">
                          ~{rowEstimate.toLocaleString()}
                        </dd>
                      </div>
                    )}
                    <div className="flex gap-1">
                      <dt>Format:</dt>
                      <dd className="text-text uppercase">
                        {file.name.split(".").pop()}
                      </dd>
                    </div>
                  </dl>

                  {phase === "uploading" && (
                    <div className="mt-3">
                      <div className="h-1.5 overflow-hidden rounded-full bg-surface-3">
                        <div
                          className="h-full bg-gold transition-[width] duration-200 ease-out"
                          style={{ width: `${progress}%` }}
                          role="progressbar"
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-valuenow={progress}
                          aria-label="Upload progress"
                        />
                      </div>
                      <p className="mt-1.5 text-xs text-text-sub tabular-nums">
                        Uploading… {progress}%
                      </p>
                    </div>
                  )}
                </div>

                {phase === "selected" && (
                  <button
                    type="button"
                    onClick={reset}
                    className="grid h-9 w-9 place-items-center rounded-lg text-text-sub hover:bg-surface-3 hover:text-danger transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-danger/40"
                    aria-label="Remove file"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="h-4 w-4"
                      aria-hidden="true"
                    >
                      <line x1="18" y1="6" x2="6" y2="18" />
                      <line x1="6" y1="6" x2="18" y2="18" />
                    </svg>
                  </button>
                )}
              </div>

              {phase === "selected" && (
                <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    onClick={reset}
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-border bg-surface-3 px-4 text-sm font-medium text-text hover:border-text-sub/40 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/40"
                  >
                    Choose another file
                  </button>
                  <button
                    type="button"
                    onClick={startUpload}
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-gold px-5 text-sm font-medium text-surface shadow-[0_8px_24px_-8px_rgba(240,180,41,0.5)] hover:bg-gold/90 active:scale-[0.99] transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/40 focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
                  >
                    Upload & Analyze
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="h-4 w-4"
                      aria-hidden="true"
                    >
                      <line x1="5" y1="12" x2="19" y2="12" />
                      <polyline points="12 5 19 12 12 19" />
                    </svg>
                  </button>
                </div>
              )}

              {phase === "uploading" && (
                <div className="mt-5 flex justify-end">
                  <button
                    type="button"
                    onClick={() => abortRef.current?.abort()}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg text-xs text-text-sub hover:text-danger transition-colors"
                  >
                    Cancel upload
                  </button>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* STEP 2 — Processing */}
      {phase === "processing" && (
        <section className="rounded-2xl border border-border bg-surface-2 p-6 sm:p-8">
          <div className="mb-6 flex items-start justify-between gap-4">
            <div>
              <h2 className="font-display text-xl font-semibold text-text">
                Analysing your match
              </h2>
              <p className="mt-1 text-sm text-text-sub">
                This usually takes 30–90 seconds. You can leave this page open;
                we&apos;ll update in real time.
              </p>
            </div>
            <span className="inline-flex items-center gap-2 rounded-full bg-gold/10 px-3 py-1 text-xs font-medium text-gold ring-1 ring-gold/20">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-gold/60" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-gold" />
              </span>
              In progress
            </span>
          </div>

          <ol className="space-y-3">
            {steps.map((s, i) => (
              <li
                key={s.key}
                className="flex items-center gap-3"
                aria-current={s.status === "active" ? "step" : undefined}
              >
                <span
                  className={[
                    "grid h-7 w-7 shrink-0 place-items-center rounded-full ring-1 transition-colors",
                    s.status === "done"
                      ? "bg-success/15 text-success ring-success/30"
                      : s.status === "active"
                      ? "bg-gold/15 text-gold ring-gold/30"
                      : s.status === "failed"
                      ? "bg-danger/15 text-danger ring-danger/30"
                      : "bg-surface-3 text-text-sub ring-border",
                  ].join(" ")}
                  aria-hidden="true"
                >
                  {s.status === "done" ? (
                    <svg
                      viewBox="0 0 16 16"
                      className="h-3.5 w-3.5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M3 8.5L6.5 12L13 5" />
                    </svg>
                  ) : s.status === "active" ? (
                    <svg
                      viewBox="0 0 24 24"
                      className="h-3.5 w-3.5 animate-spin"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    >
                      <path d="M21 12a9 9 0 11-6.219-8.56" />
                    </svg>
                  ) : s.status === "failed" ? (
                    <svg
                      viewBox="0 0 24 24"
                      className="h-3 w-3"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    >
                      <line x1="18" y1="6" x2="6" y2="18" />
                      <line x1="6" y1="6" x2="18" y2="18" />
                    </svg>
                  ) : (
                    <span className="text-[11px] font-medium tabular-nums">
                      {i + 1}
                    </span>
                  )}
                </span>
                <span
                  className={[
                    "text-sm",
                    s.status === "done"
                      ? "text-text"
                      : s.status === "active"
                      ? "text-text font-medium"
                      : s.status === "failed"
                      ? "text-danger font-medium"
                      : "text-text-sub",
                  ].join(" ")}
                >
                  {s.label}
                  {s.status === "active" && (
                    <span className="ml-1 text-text-sub">…</span>
                  )}
                </span>
              </li>
            ))}
          </ol>

          {typeof status?.progress === "number" && (
            <div className="mt-6">
              <div className="flex items-center justify-between text-xs text-text-sub mb-1.5">
                <span>Overall</span>
                <span className="tabular-nums">{status.progress}%</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-surface-3">
                <div
                  className="h-full bg-gold transition-[width] duration-300 ease-out"
                  style={{ width: `${status.progress}%` }}
                  role="progressbar"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={status.progress}
                />
              </div>
            </div>
          )}
        </section>
      )}

      {/* STEP 3 — Done */}
      {phase === "done" && matchId && <DoneState matchId={matchId} onAnother={reset} />}

      {/* ERROR state */}
      {phase === "error" && (
        <section className="rounded-2xl border border-danger/30 bg-danger/5 p-6 sm:p-8">
          <div className="flex items-start gap-4">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-danger/10 text-danger ring-1 ring-danger/20">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-5 w-5"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
            </span>
            <div className="flex-1">
              <h2 className="font-display text-lg font-semibold text-text">
                Something went wrong
              </h2>
              <p className="mt-1 text-sm text-text-sub">
                {errorMsg ?? "We couldn't complete the analysis."}
              </p>
              <div className="mt-4 flex gap-3">
                <button
                  type="button"
                  onClick={reset}
                  className="inline-flex h-10 items-center rounded-lg bg-gold px-4 text-sm font-medium text-surface hover:bg-gold/90 transition-colors"
                >
                  Try another file
                </button>
                {matchId && (
                  <Link
                    href={`/analysis/${matchId}`}
                    className="inline-flex h-10 items-center rounded-lg border border-border bg-surface-3 px-4 text-sm font-medium text-text hover:border-text-sub/40 transition-colors"
                  >
                    Open partial results
                  </Link>
                )}
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

function DoneState({
  matchId,
  onAnother,
}: {
  matchId: string;
  onAnother: () => void;
}) {
  return (
    <section className="rounded-2xl border border-border bg-surface-2 p-8 sm:p-12 text-center">
      <div className="mx-auto mb-6 flex h-24 w-40 items-center justify-center">
        <BallIntoGoal />
      </div>
      <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-text">
        Analysis ready
      </h2>
      <p className="mt-2 text-sm text-text-sub max-w-md mx-auto">
        Your xG, xT, VAEP rankings and AI tactical report are all computed and
        waiting for you.
      </p>
      <div className="mt-6 flex flex-col-reverse sm:flex-row gap-3 justify-center">
        <button
          type="button"
          onClick={onAnother}
          className="inline-flex h-11 items-center justify-center rounded-lg border border-border bg-surface-3 px-5 text-sm font-medium text-text hover:border-text-sub/40 transition-colors"
        >
          Upload another
        </button>
        <Link
          href={`/analysis/${matchId}`}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-gold px-5 text-sm font-medium text-surface shadow-[0_8px_24px_-8px_rgba(240,180,41,0.5)] hover:bg-gold/90 active:scale-[0.99] transition-all"
        >
          View Full Analysis
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-4 w-4"
            aria-hidden="true"
          >
            <line x1="5" y1="12" x2="19" y2="12" />
            <polyline points="12 5 19 12 12 19" />
          </svg>
        </Link>
      </div>
    </section>
  );
}

function BallIntoGoal() {
  return (
    <svg
      viewBox="0 0 200 120"
      className="h-full w-full"
      role="img"
      aria-label="Ball into the goal"
    >
      <defs>
        <linearGradient id="goalGrad" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="#0a3d1f" stopOpacity="0.0" />
          <stop offset="100%" stopColor="#0a3d1f" stopOpacity="0.6" />
        </linearGradient>
        <pattern
          id="netPat"
          x="0"
          y="0"
          width="8"
          height="8"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M0 8 L8 0 M0 0 L8 8"
            stroke="rgba(255,255,255,0.25)"
            strokeWidth="0.6"
            fill="none"
          />
        </pattern>
      </defs>

      {/* ground */}
      <line
        x1="0"
        y1="100"
        x2="200"
        y2="100"
        stroke="rgba(255,255,255,0.2)"
        strokeWidth="1"
      />

      {/* goal back */}
      <rect
        x="130"
        y="30"
        width="60"
        height="70"
        fill="url(#netPat)"
        stroke="rgba(255,255,255,0.5)"
        strokeWidth="1.5"
      />
      <rect x="130" y="30" width="60" height="70" fill="url(#goalGrad)" />
      {/* posts */}
      <line
        x1="130"
        y1="30"
        x2="130"
        y2="100"
        stroke="white"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <line
        x1="190"
        y1="30"
        x2="190"
        y2="100"
        stroke="white"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <line
        x1="130"
        y1="30"
        x2="190"
        y2="30"
        stroke="white"
        strokeWidth="2"
        strokeLinecap="round"
      />

      {/* ball trail */}
      <path
        d="M 20 90 Q 70 30, 160 75"
        stroke="rgba(240,180,41,0.4)"
        strokeWidth="2"
        strokeDasharray="3 5"
        fill="none"
        style={{ animation: "trailDash 1.4s linear infinite" }}
      />

      {/* ball */}
      <g
        style={{
          animation: "ballArc 1.6s cubic-bezier(0.4, 0, 0.2, 1) forwards",
        }}
      >
        <circle r="6" fill="white" stroke="#0a3d1f" strokeWidth="0.8">
          <animateMotion
            dur="1.6s"
            fill="freeze"
            path="M 20 90 Q 70 30, 160 75"
          />
        </circle>
      </g>

      {/* sparkles after goal */}
      <g style={{ animation: "fadeIn 0.4s 1.5s both" }}>
        {[
          { x: 160, y: 60 },
          { x: 170, y: 80 },
          { x: 150, y: 85 },
          { x: 165, y: 90 },
        ].map((p, i) => (
          <circle
            key={i}
            cx={p.x}
            cy={p.y}
            r={1.5}
            fill="#f0b429"
            style={{ animation: `sparkle 0.8s ${1.6 + i * 0.1}s both` }}
          />
        ))}
      </g>

      <style>{`
        @keyframes trailDash { to { stroke-dashoffset: -16; } }
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes sparkle {
          0% { transform: scale(0); opacity: 0; }
          50% { transform: scale(2); opacity: 1; }
          100% { transform: scale(0); opacity: 0; }
        }
      `}</style>
    </svg>
  );
}
