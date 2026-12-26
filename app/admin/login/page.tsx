"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Lock,
  Mail,
  ArrowRight,
  ShieldCheck,
  ArrowLeft,
  AlertCircle,
  Info,
  Eye,
  EyeOff,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";
import { loginWithPasswordAction, requestPasswordResetAction } from "@/lib/actions/auth";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { normalizeSafeRedirectPath } from "@/lib/validations/schemas";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTarget = normalizeSafeRedirectPath(searchParams.get("redirect"), "/admin");
  const urlError = searchParams.get("error");

  const LOGIN_ERROR_MESSAGES: Record<string, string> = {
    configuration_required:
      "Supabase backend configuration is required before accessing protected administrative modules.",
    auth_failed:
      "Could not authenticate session. Please sign in again.",
    inactive_account:
      "Your staff account is inactive. Contact an administrator.",
    unauthorized:
      "You do not have permission to access the administrative portal.",
  };

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(
    urlError && Object.prototype.hasOwnProperty.call(LOGIN_ERROR_MESSAGES, urlError)
      ? LOGIN_ERROR_MESSAGES[urlError]
      : ""
  );
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [configured, setConfigured] = useState(true);

  useEffect(() => {
    setConfigured(isSupabaseConfigured());
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setNotice("");

    if (!configured) {
      setError(
        "Supabase credentials are not configured. Please provide NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local to authenticate."
      );
      return;
    }

    if (!email || !password) {
      setError("Please provide both your staff email and password.");
      return;
    }

    setLoading(true);

    try {
      const res = await loginWithPasswordAction({
        email: email.trim(),
        password,
        redirectTo: redirectTarget,
      });

      if (!res.success) {
        setError(res.error || "Invalid email or password. Please verify your credentials.");
        setLoading(false);
        return;
      }

      router.refresh();
      router.push(res.redirectTo || "/admin");
    } catch {
      setError("An unexpected authentication error occurred.");
      setLoading(false);
    }
  };

  const handlePasswordReset = async () => {
    setError("");
    setNotice("");
    if (!configured) {
      setError("Password reset requires Supabase configuration.");
      return;
    }
    if (!email.trim()) {
      setError("Enter your staff email address above, then select password reset.");
      return;
    }
    setResetting(true);
    try {
      const res = await requestPasswordResetAction({ email: email.trim() });
      if (res.success) {
        setNotice(res.message);
      } else {
        setError(res.message);
      }
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="relative z-10 w-full max-w-md bg-white rounded-2xl border border-silver shadow-elevation-3 overflow-hidden">
      {/* Header */}
      <div className="px-6 py-8 surface-gunmetal text-[#F8F9FC] border-b border-white/10 text-center space-y-2.5">
        <div className="w-12 h-12 bg-steel text-white font-heading font-semibold text-lg rounded-full border border-white/20 flex items-center justify-center mx-auto shadow-elevation-1">
          SC
        </div>
        <h1 className="font-heading text-3xl font-normal text-[#F8F9FC] leading-tight">
          SteelCore <em className="italic text-copper-light">ERP Portal</em>
        </h1>
        <p className="text-xs text-[#CBD5E1]">
          Internal staff &amp; operations access
        </p>
      </div>

      {/* Content */}
      <div className="p-6 sm:p-8 space-y-5">
        {!configured && (
          <Alert variant="warning" title="Supabase Backend Configuration Required">
            <p className="text-[11px] leading-relaxed">
              Authentication requires valid credentials in{" "}
              <code className="font-mono bg-paper px-1 py-0.5 border border-status-warning-border rounded-xs">
                .env.local
              </code>
              :
            </p>
            <ul className="list-disc list-inside text-[11px] font-mono space-y-0.5 mt-1">
              <li>NEXT_PUBLIC_SUPABASE_URL</li>
              <li>NEXT_PUBLIC_SUPABASE_ANON_KEY</li>
            </ul>
          </Alert>
        )}

        {error && (
          <Alert variant="error">
            {error}
          </Alert>
        )}

        {notice && (
          <Alert variant="success">
            {notice}
          </Alert>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <Input
            label="Staff Email Address"
            type="email"
            placeholder="staff@steelcore-erp.com"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          <div className="space-y-1.5 text-left">
            <label
              htmlFor="workstation-password"
              className="block text-[11px] font-semibold uppercase tracking-wider text-forest"
            >
              Workstation Password <span className="text-oxide-text ml-1">*</span>
            </label>
            <div className="relative">
              <input
                id="workstation-password"
                type={showPassword ? "text" : "password"}
                placeholder="••••••••••••"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full h-10 pl-3 pr-11 bg-paper border border-concrete rounded-sm text-ink placeholder:text-muted/60 focus:outline-none focus:ring-2 focus:ring-oxide/70 focus:border-oxide transition-colors text-sm"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                tabIndex={-1}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted hover:text-ink transition-colors p-1 rounded-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-oxide"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs text-muted">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                defaultChecked
                className="rounded-xs border-concrete text-forest accent-forest focus:ring-oxide"
              />
              <span>Remember this terminal</span>
            </label>
            <button
              type="button"
              disabled={resetting}
              onClick={handlePasswordReset}
              className="font-medium text-forest hover:text-ink cursor-pointer transition-colors disabled:opacity-50"
            >
              {resetting ? "Sending..." : "Reset password"}
            </button>
          </div>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            isLoading={loading}
            className="w-full justify-center"
          >
            <span>{loading ? "Authenticating..." : "Authenticate Staff Login"}</span>
            {!loading && <ArrowRight className="w-4 h-4 ml-2" />}
          </Button>
        </form>

        <Alert variant="neutral">
          Authorized personnel only. Sessions are validated server-side via Supabase Auth with Row Level Security enforced on all transactions.
        </Alert>

        <div className="pt-4 border-t border-silver space-y-3 text-center">
          <Link
            href="/demo/admin"
            className="inline-flex items-center justify-center gap-2 w-full h-10 px-4 rounded-lg bg-mist hover:bg-mist-deep border border-silver text-xs font-medium text-gunmetal transition-colors"
          >
            <span>Explore interactive admin demo (no login)</span>
            <ArrowRight className="w-3.5 h-3.5 text-copper-dark" />
          </Link>
          <Link
            href="/"
            className="text-xs font-medium text-ink-subtle hover:text-gunmetal inline-flex items-center gap-1.5 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Return to public website</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <div className="min-h-screen surface-gunmetal surface-tech-grid-dark flex items-center justify-center p-4 relative">
      <Suspense fallback={<div className="text-[#CBD3D7] text-sm font-mono">Loading authentication portal...</div>}>
        <LoginForm />
      </Suspense>
    </div>
  );
}
