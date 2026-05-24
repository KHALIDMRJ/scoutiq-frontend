"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import axios from "axios";

import { api, extractErrorMessage } from "@/lib/api";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";

const schema = z
  .object({
    fullName: z
      .string()
      .min(2, "Name must be at least 2 characters")
      .max(80, "Too long"),
    email: z.string().min(1, "Email is required").email("Enter a valid email"),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .regex(/[A-Z]/, "Include one uppercase letter")
      .regex(/[0-9]/, "Include one number"),
    confirmPassword: z.string().min(1, "Confirm your password"),
  })
  .refine((v) => v.password === v.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords don't match",
  });

type RegisterValues = z.infer<typeof schema>;

export default function RegisterPage() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      fullName: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
  });

  function handleGoogleClick() {
    toast.info("Google sign-in coming soon — use email for now");
  }

  async function onSubmit(values: RegisterValues) {
    try {
      await api.post("/api/v1/auth/register", {
        full_name: values.fullName,
        email: values.email,
        password: values.password,
      });

      const form = new URLSearchParams();
      form.append("username", values.email);
      form.append("password", values.password);
      const login = await api.post("/api/v1/auth/login", form, {
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
      });
      const loginToken = login.data?.access_token ?? login.data?.token;
      if (!loginToken) throw new Error("No token returned");
      window.localStorage.setItem("scoutiq_token", loginToken);
      toast.success("Welcome to ScoutIQ!");
      router.push("/dashboard");
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 409) {
        toast.error("An account with this email already exists. Sign in instead?", {
          action: { label: "Sign in", onClick: () => router.push("/login") },
        });
        return;
      }
      toast.error(extractErrorMessage(err) || "Couldn't create your account");
    }
  }

  return (
    <div className="space-y-7">
      <div className="space-y-2">
        <span className="inline-flex items-center gap-2 text-xs font-medium text-gold uppercase tracking-[0.18em]">
          <span className="h-1 w-1 rounded-full bg-gold" />
          Start free
        </span>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-balance">
          Create your account
        </h1>
        <p className="text-text-sub text-sm">
          Build scouting reports, decode tactics, and turn footage into intel.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <Input
          label="Full name"
          type="text"
          autoComplete="name"
          placeholder="Jane Doe"
          {...register("fullName")}
          error={errors.fullName?.message}
        />

        <Input
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="you@club.com"
          {...register("email")}
          error={errors.email?.message}
        />

        <Input
          label="Password"
          type={showPassword ? "text" : "password"}
          autoComplete="new-password"
          placeholder="At least 8 characters"
          {...register("password")}
          error={errors.password?.message}
          hint={!errors.password ? "8+ chars, 1 uppercase, 1 number" : undefined}
          endSlot={
            <button
              type="button"
              onClick={() => setShowPassword((s) => !s)}
              className="h-8 w-8 grid place-items-center rounded-md text-text-sub hover:text-text transition-colors"
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
            >
              {showPassword ? (
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24" />
                  <line x1="1" y1="1" x2="23" y2="23" />
                </svg>
              ) : (
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
              )}
            </button>
          }
        />

        <Input
          label="Confirm password"
          type={showPassword ? "text" : "password"}
          autoComplete="new-password"
          placeholder="Repeat your password"
          {...register("confirmPassword")}
          error={errors.confirmPassword?.message}
        />

        <p className="text-xs text-text-sub leading-relaxed">
          By creating an account you agree to ScoutIQ&apos;s{" "}
          <Link href="/terms" className="text-text underline decoration-border underline-offset-2 hover:text-gold hover:decoration-gold transition-colors">
            Terms
          </Link>{" "}
          and{" "}
          <Link href="/privacy" className="text-text underline decoration-border underline-offset-2 hover:text-gold hover:decoration-gold transition-colors">
            Privacy Policy
          </Link>
          .
        </p>

        <Button type="submit" loading={isSubmitting} fullWidth>
          {isSubmitting ? "Creating account" : "Create account"}
        </Button>
      </form>

      <div className="flex items-center gap-3">
        <div className="h-px flex-1 bg-border" />
        <span className="text-[11px] font-medium uppercase tracking-[0.18em] text-text-sub">
          Or
        </span>
        <div className="h-px flex-1 bg-border" />
      </div>

      <Button variant="secondary" fullWidth onClick={handleGoogleClick}>
        <svg className="h-5 w-5" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <path
            fill="#4285F4"
            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
          />
          <path
            fill="#34A853"
            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
          />
          <path
            fill="#FBBC05"
            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
          />
          <path
            fill="#EA4335"
            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
          />
        </svg>
        Continue with Google
      </Button>

      <p className="text-center text-sm text-text-sub">
        Already have an account?{" "}
        <Link
          href="/login"
          className="font-medium text-text hover:text-gold transition-colors"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}
