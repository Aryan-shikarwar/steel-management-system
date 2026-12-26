"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ShieldCheck, Lock, AlertCircle, ArrowLeft } from "lucide-react";
import { customerLoginAction } from "@/lib/actions/customer-portal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function CustomerPortalLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await customerLoginAction({ email, password });
      if (!res.success) {
        setError(res.error || "Invalid email or password.");
        return;
      }
      router.push("/portal");
      router.refresh();
    } catch {
      setError("Sign-in failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-106px)] surface-brushed-steel flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 mx-auto rounded-full surface-gunmetal text-copper-light flex items-center justify-center font-heading font-bold text-lg border border-white/15 shadow-elevation-2">
            SC
          </div>
          <h1 className="font-heading text-3xl font-normal text-gunmetal">
            Customer <em className="italic">self-service</em> portal
          </h1>
          <p className="text-sm text-ink-muted">
            Securely view quotations, orders, dispatches, tax invoices, and outstanding balances.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-white border border-silver rounded-2xl shadow-elevation-2 p-7 space-y-4"
        >
          {error && (
            <div role="alert" className="bg-red-50 border border-red-200 text-red-800 px-3 py-2.5 rounded-sm text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <Input
            label="Account Email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="accounts@yourcompany.com"
          />

          <Input
            label="Password"
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
          />

          <Button type="submit" variant="primary" size="lg" isLoading={loading} className="w-full justify-center">
            <Lock className="w-4 h-4 mr-2" /> Sign In Securely
          </Button>

          <div className="pt-3 border-t border-mist-border flex items-center gap-2 text-[11px] text-ink-subtle">
            <ShieldCheck className="w-4 h-4 text-status-success flex-shrink-0" />
            <span>Tenant-isolated session: you only see records belonging to your account.</span>
          </div>
        </form>

        <div className="text-center">
          <Link href="/" className="inline-flex items-center gap-1.5 text-xs font-semibold text-steel hover:text-ink transition-colors">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Public Website
          </Link>
        </div>
      </div>
    </div>
  );
}
