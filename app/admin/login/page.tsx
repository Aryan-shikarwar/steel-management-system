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
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTarget = searchParams.get("redirect") || "/admin";
  const urlError = searchParams.get("error");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(
    urlError === "configuration_required"
      ? "Supabase backend configuration is required before accessing protected administrative modules."
      : urlError || ""
  );
  const [loading, setLoading] = useState(false);
  const [configured, setConfigured] = useState(true);

  useEffect(() => {
    setConfigured(isSupabaseConfigured());
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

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
      const supabase = createClient();
      const { data, error: authError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (authError) {
        if (authError.message.includes("Invalid login credentials")) {
          setError("Invalid staff email or password. Please verify your credentials.");
        } else if (authError.message.includes("Email not confirmed")) {
          setError("Email address has not been verified yet. Check your inbox.");
        } else {
          setError(authError.message || "Authentication failed. Please contact your system administrator.");
        }
        setLoading(false);
        return;
      }

      if (data.session) {
        router.refresh();
        router.push(redirectTarget);
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "An unexpected authentication error occurred.";
      setError(message);
      setLoading(false);
    }
  };

  return (
    <div className="relative z-10 w-full max-w-md bg-white rounded-sm shadow-2xl border border-slate-200 overflow-hidden">
      {/* Header */}
      <div className="p-6 bg-steel-navy-dark text-white border-b border-steel-graphite text-center space-y-2">
        <div className="w-12 h-12 bg-steel-yellow text-steel-navy font-black text-xl rounded flex items-center justify-center mx-auto shadow-md">
          SC
        </div>
        <h1 className="text-xl font-black uppercase tracking-tight text-white">
          SteelCore ERP Portal
        </h1>
        <p className="text-xs text-slate-400">
          Internal Staff &amp; Administrative Access • Steel Operations Hub
        </p>
      </div>

      {/* Content */}
      <div className="p-6 sm:p-8 space-y-6">
        {!configured && (
          <div className="p-4 bg-amber-50 border border-amber-200 rounded-sm text-xs text-amber-900 space-y-2">
            <div className="flex items-center gap-2 font-bold text-amber-950">
              <Info className="w-4 h-4 text-amber-700 flex-shrink-0" />
              <span>Supabase Backend Configuration Required</span>
            </div>
            <p className="text-slate-600 leading-relaxed text-[11px]">
              Authentication requires valid Supabase environment credentials in{" "}
              <code className="font-mono bg-white px-1 py-0.5 border border-amber-200 rounded">
                .env.local
              </code>
              :
            </p>
            <ul className="list-disc list-inside text-[11px] text-slate-600 font-mono space-y-0.5">
              <li>NEXT_PUBLIC_SUPABASE_URL</li>
              <li>NEXT_PUBLIC_SUPABASE_ANON_KEY</li>
            </ul>
            <p className="text-[11px] text-amber-900 font-semibold pt-1 border-t border-amber-200/60">
              Protected administration modules cannot be accessed until credentials are supplied.
            </p>
          </div>
        )}

        {error && (
          <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-sm font-medium flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
            <span>{error}</span>
          </div>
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
              className="block text-xs font-bold uppercase tracking-wider text-steel-navy"
            >
              Workstation Password <span className="text-amber-500">*</span>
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
                className="w-full pl-4 pr-11 py-2.5 bg-white border border-slate-300 rounded-sm text-steel-navy placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-steel-yellow focus:border-steel-navy transition-all text-sm"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                tabIndex={-1}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-steel-navy transition-colors p-1 rounded focus:outline-none focus:ring-1 focus:ring-steel-yellow"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs text-slate-500">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                defaultChecked
                className="rounded text-steel-navy focus:ring-steel-yellow"
              />
              <span>Remember this terminal</span>
            </label>
            <span className="text-slate-400 hover:text-steel-navy cursor-pointer transition-colors">
              Self-service reset
            </span>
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

        <div className="p-3 bg-slate-50 border border-slate-200 rounded-sm text-xs text-slate-500 flex items-start gap-2.5">
          <ShieldCheck className="w-4 h-4 text-slate-400 flex-shrink-0 mt-0.5" />
          <p className="text-[11px] leading-relaxed">
            Authorized personnel only. Sessions are encrypted via Supabase JWT with Row Level Security enforced on all transactions.
          </p>
        </div>

        <div className="pt-4 border-t border-slate-200 text-center">
          <Link
            href="/"
            className="text-xs font-semibold text-slate-600 hover:text-steel-navy inline-flex items-center gap-1.5 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Return to Public Website</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <div className="min-h-screen bg-steel-navy flex items-center justify-center p-4 relative">
      <div className="absolute inset-0 bg-grid-pattern-dark opacity-20 pointer-events-none" />
      <Suspense fallback={<div className="text-white text-sm">Loading authentication portal...</div>}>
        <LoginForm />
      </Suspense>
    </div>
  );
}
