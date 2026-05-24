"use client";

import * as React from "react";

type Variant = "primary" | "secondary" | "ghost";

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  loading?: boolean;
  fullWidth?: boolean;
};

const variants: Record<Variant, string> = {
  primary:
    "bg-gold text-surface hover:bg-gold/90 active:bg-gold/80 " +
    "shadow-[0_0_0_1px_rgba(240,180,41,0.3),0_8px_24px_-8px_rgba(240,180,41,0.5)] " +
    "hover:shadow-[0_0_0_1px_rgba(240,180,41,0.4),0_10px_28px_-8px_rgba(240,180,41,0.7)]",
  secondary:
    "bg-surface-2 text-text border border-border hover:bg-surface-3 hover:border-text-sub/40",
  ghost: "text-text-sub hover:text-text",
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  function Button(
    {
      children,
      variant = "primary",
      loading,
      fullWidth,
      disabled,
      className,
      type = "button",
      ...rest
    },
    ref
  ) {
    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled || loading}
        aria-busy={loading || undefined}
        className={[
          "relative inline-flex items-center justify-center gap-2",
          "h-12 min-h-[44px] px-5 rounded-lg",
          "font-medium text-sm tracking-tight",
          "transition-all duration-150 ease-out",
          "focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/40 focus-visible:ring-offset-2 focus-visible:ring-offset-surface",
          "disabled:opacity-60 disabled:cursor-not-allowed",
          "active:scale-[0.99]",
          variants[variant],
          fullWidth ? "w-full" : "",
          className ?? "",
        ].join(" ")}
        {...rest}
      >
        {loading ? (
          <span
            aria-hidden="true"
            className="h-4 w-4 rounded-full border-2 border-current border-r-transparent animate-spin"
          />
        ) : null}
        <span className={loading ? "opacity-90" : ""}>{children}</span>
      </button>
    );
  }
);

export default Button;
