"use client";

import * as React from "react";

type InputProps = React.InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  error?: string;
  hint?: string;
  endSlot?: React.ReactNode;
};

const baseClasses =
  "w-full h-12 px-3.5 text-base sm:text-sm bg-surface-2 border border-border rounded-lg text-text " +
  "placeholder:text-text-sub/60 transition-colors " +
  "focus:outline-none focus:border-gold focus:ring-2 focus:ring-gold/20 " +
  "disabled:opacity-50 disabled:cursor-not-allowed " +
  "autofill:shadow-[inset_0_0_0_1000px_var(--surface-2)]";

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  function Input({ label, error, hint, endSlot, id, className, type, ...rest }, ref) {
    const reactId = React.useId();
    const inputId = id ?? reactId;
    const describedBy = error
      ? `${inputId}-error`
      : hint
      ? `${inputId}-hint`
      : undefined;

    return (
      <div className="space-y-1.5">
        <label
          htmlFor={inputId}
          className="block text-xs font-medium text-text-sub tracking-wide uppercase"
        >
          {label}
        </label>
        <div className="relative">
          <input
            ref={ref}
            id={inputId}
            type={type}
            aria-invalid={!!error || undefined}
            aria-describedby={describedBy}
            className={`${baseClasses} ${
              error ? "border-danger focus:border-danger focus:ring-danger/20" : ""
            } ${endSlot ? "pr-11" : ""} ${className ?? ""}`}
            {...rest}
          />
          {endSlot && (
            <div className="absolute inset-y-0 right-0 flex items-center pr-2">
              {endSlot}
            </div>
          )}
        </div>
        {error ? (
          <p
            id={`${inputId}-error`}
            role="alert"
            className="text-xs text-danger flex items-start gap-1"
          >
            <svg
              viewBox="0 0 20 20"
              fill="currentColor"
              className="h-3.5 w-3.5 mt-0.5 shrink-0"
              aria-hidden="true"
            >
              <path
                fillRule="evenodd"
                d="M10 18a8 8 0 100-16 8 8 0 000 16zM10 6a1 1 0 011 1v4a1 1 0 11-2 0V7a1 1 0 011-1zm0 8a1 1 0 100-2 1 1 0 000 2z"
                clipRule="evenodd"
              />
            </svg>
            {error}
          </p>
        ) : hint ? (
          <p id={`${inputId}-hint`} className="text-xs text-text-sub">
            {hint}
          </p>
        ) : null}
      </div>
    );
  }
);

export default Input;
