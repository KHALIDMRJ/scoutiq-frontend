"use client";

import { useRouter } from "next/navigation";
import { useCallback, useRef, useState } from "react";
import { useDropzone } from "react-dropzone";
import { toast } from "sonner";
import axios from "axios";
import { api, extractErrorMessage } from "@/lib/api";

export function QuickUploadCard() {
  const router = useRouter();
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const abortRef = useRef<AbortController | null>(null);

  const upload = useCallback(
    async (file: File) => {
      const form = new FormData();
      form.append("file", file);
      const controller = new AbortController();
      abortRef.current = controller;
      setUploading(true);
      setProgress(0);
      try {
        const { data } = await api.post("/api/v1/matches/upload", form, {
          headers: { "Content-Type": "multipart/form-data" },
          signal: controller.signal,
          onUploadProgress: (e) => {
            if (e.total) setProgress(Math.round((e.loaded / e.total) * 100));
          },
        });
        toast.success("Match uploaded — analysis queued");
        const matchId = data?.id ?? data?.match_id;
        if (matchId) router.push(`/analysis/${matchId}`);
        else router.refresh();
      } catch (err) {
        if (axios.isCancel(err) || (err as Error)?.name === "CanceledError") return;
        toast.error(extractErrorMessage(err) || "Upload failed");
      } finally {
        setUploading(false);
        setProgress(0);
        abortRef.current = null;
      }
    },
    [router]
  );

  const { getRootProps, getInputProps, isDragActive, isDragReject, open } =
    useDropzone({
      multiple: false,
      noClick: true,
      noKeyboard: true,
      disabled: uploading,
      accept: {
        "text/csv": [".csv"],
        "application/vnd.ms-excel": [".csv"],
      },
      validator: (f) => {
        if (f.size > 5 * 1024 * 1024) {
          return { code: "file-too-large", message: "Max 5 MB" };
        }
        return null;
      },
      onDrop: (accepted, rejected) => {
        if (rejected.length > 0) {
          toast.error(rejected[0].errors[0]?.message ?? "Only .csv files are supported");
          return;
        }
        if (accepted[0]) upload(accepted[0]);
      },
    });

  return (
    <section
      {...getRootProps({
        className: [
          "relative rounded-xl border-2 border-dashed p-8 transition-all",
          "focus:outline-none",
          isDragReject
            ? "border-danger bg-danger/5"
            : isDragActive
            ? "border-gold bg-gold/[0.04]"
            : "border-border bg-surface-2 hover:border-gold/40 hover:bg-surface-2",
          uploading ? "cursor-progress" : "cursor-default",
        ].join(" "),
      })}
      aria-label="Quick upload area"
    >
      <input {...getInputProps()} aria-label="Match CSV file" />

      <div className="flex flex-col items-center text-center">
        <span
          aria-hidden="true"
          className={[
            "mb-4 grid h-14 w-14 place-items-center rounded-2xl transition-colors",
            isDragActive
              ? "bg-gold/15 text-gold ring-1 ring-gold/30"
              : "bg-surface-3 text-text-sub",
          ].join(" ")}
        >
          {uploading ? (
            <svg
              viewBox="0 0 24 24"
              className="h-6 w-6 animate-spin text-gold"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M21 12a9 9 0 11-6.219-8.56" />
            </svg>
          ) : (
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-6 w-6"
              aria-hidden="true"
            >
              <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" />
              <polyline points="17 8 12 3 7 8" />
              <line x1="12" y1="3" x2="12" y2="15" />
            </svg>
          )}
        </span>

        <h2 className="font-display text-xl font-semibold text-text">
          {uploading
            ? "Uploading match…"
            : isDragActive
            ? "Drop to start analysis"
            : "Drop your CSV match file here"}
        </h2>
        <p className="mt-1.5 max-w-md text-sm text-text-sub">
          We&apos;ll parse events, compute xG/xT/VAEP, and queue an AI scouting
          report. CSV files only, up to 5 MB.
        </p>

        {uploading ? (
          <div className="mt-5 w-full max-w-sm">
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
            <div className="mt-2 flex items-center justify-between text-xs text-text-sub tabular-nums">
              <span>{progress}%</span>
              <button
                type="button"
                onClick={() => abortRef.current?.abort()}
                className="hover:text-danger transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-5 flex items-center gap-2">
            <button
              type="button"
              onClick={open}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-gold px-4 text-sm font-medium text-surface shadow-[0_8px_24px_-8px_rgba(240,180,41,0.5)] transition-all hover:bg-gold/90 active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/40 focus-visible:ring-offset-2 focus-visible:ring-offset-surface-2"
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
                <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" />
                <polyline points="17 8 12 3 7 8" />
                <line x1="12" y1="3" x2="12" y2="15" />
              </svg>
              Browse Files
            </button>
            <span className="text-xs text-text-sub">or drag & drop</span>
          </div>
        )}
      </div>

      {/* glow when dragging */}
      {isDragActive && !isDragReject && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-xl ring-2 ring-gold/40"
        />
      )}
    </section>
  );
}

export default QuickUploadCard;
