"use client";

import React, { useState } from "react";
import { Truck, Search, MapPin, AlertCircle } from "lucide-react";
import { trackDeliveryByCode } from "@/lib/actions/logistics";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

export default function PublicTrackPage() {
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<Awaited<ReturnType<typeof trackDeliveryByCode>> | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      setResult(await trackDeliveryByCode(code));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-mist py-16 px-4">
      <div className="max-w-xl mx-auto space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 mx-auto rounded-sm bg-graphite text-copper-light flex items-center justify-center">
            <Truck className="w-6 h-6" />
          </div>
          <h1 className="font-heading text-3xl font-bold text-ink tracking-tight">
            Track a Dispatch
          </h1>
          <p className="text-sm text-muted">
            Enter an opaque Dispatch tracking code (format <code className="font-mono text-xs">TRK-XXXXXXXXXX</code>) to inspect recorded delivery milestones without exposing customer pricing.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="bg-white border border-mist-border rounded-sm p-5 flex flex-col sm:flex-row gap-3">
          <div className="flex-1">
            <Input
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="TRK-XXXXXXXXXX"
              aria-label="Tracking code"
            />
          </div>
          <Button type="submit" disabled={loading}>
            <Search className="w-4 h-4 mr-1.5" /> {loading ? "Checking…" : "Track"}
          </Button>
        </form>

        {result && !result.found && (
          <div className="bg-red-50 border border-red-200 text-red-800 rounded-sm p-4 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{result.error || "Dispatch not found."}</span>
          </div>
        )}

        {result && result.found && (
          <div className="bg-white border border-mist-border rounded-sm p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-mist-border pb-4">
              <div>
                <p className="font-mono text-xs text-slate-500">Dispatch Manifest</p>
                <p className="font-heading text-lg font-extrabold text-graphite">{result.dispatchNumber}</p>
              </div>
              <Badge variant={result.status === "delivered" ? "success" : "default"}>{result.status}</Badge>
            </div>
            <p className="font-mono text-xs text-slate-600">
              Total Dispatched Weight: <strong>{result.totalWeightKg?.toLocaleString("en-IN")} kg</strong>
            </p>
            <ol className="space-y-3 border-l-2 border-mist-border pl-4">
              {(result.events || []).map((ev, i) => (
                <li key={i} className="relative">
                  <MapPin className="w-3.5 h-3.5 text-copper absolute -left-[23px] top-0.5 bg-white" />
                  <p className="text-xs font-bold uppercase tracking-wider text-graphite">{ev.event_type.replace(/_/g, " ")}</p>
                  <p className="text-[11px] text-slate-600">{ev.location_note || "—"} {ev.details ? `· ${ev.details}` : ""}</p>
                  <p className="font-mono text-[10px] text-slate-400">{new Date(ev.occurred_at).toLocaleString("en-IN")}</p>
                </li>
              ))}
            </ol>
          </div>
        )}
      </div>
    </div>
  );
}
