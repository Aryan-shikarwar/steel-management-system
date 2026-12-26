"use client";

import React, { useEffect, useState } from "react";
import { CheckSquare, ShieldCheck, XCircle, AlertCircle } from "lucide-react";
import {
  decideApprovalRequest,
  getApprovalRequests,
  type ApprovalRequestRow,
} from "@/lib/actions/pricing-approvals";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export default function ApprovalsPage() {
  const [rows, setRows] = useState<ApprovalRequestRow[]>([]);
  const [filter, setFilter] = useState<string>("pending");
  const [notesById, setNotesById] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ tone: "ok" | "err"; text: string } | null>(null);

  const load = async (status: string) => {
    setLoading(true);
    try {
      setRows(await getApprovalRequests(status === "all" ? undefined : status));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(filter);
  }, [filter]);

  const handleDecision = async (id: string, decision: "approved" | "rejected") => {
    const decisionNotes = (notesById[id] || "").trim();
    if (!decisionNotes) {
      setFeedback({ tone: "err", text: "Enter decision notes for audit accountability before deciding." });
      return;
    }
    const res = await decideApprovalRequest({ id, decision, decisionNotes });
    if (res.success) {
      setFeedback({ tone: "ok", text: `Request marked ${decision}.` });
      load(filter);
    } else {
      setFeedback({ tone: "err", text: res.error || "Decision failed." });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-copper-dark dark:text-copper-light font-semibold">
            Governance & SoD Controls
          </p>
          <h1 className="font-heading text-2xl font-extrabold text-graphite dark:text-white tracking-tight mt-1">
            Approval Workflows Queue
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
            Separation of Duties enforced server-side & in PostgreSQL: requesters cannot approve their own requests.
          </p>
        </div>
        <div className="flex gap-2">
          {["pending", "approved", "rejected", "all"].map((s) => (
            <Button key={s} size="sm" variant={filter === s ? "primary" : "outline"} onClick={() => setFilter(s)}>
              {s.charAt(0).toUpperCase() + s.slice(1)}
            </Button>
          ))}
        </div>
      </div>

      {feedback && (
        <div
          className={`px-4 py-3 rounded-sm border text-xs flex items-center gap-2 ${
            feedback.tone === "ok"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-red-50 border-red-200 text-red-800"
          }`}
        >
          {feedback.tone === "ok" ? <ShieldCheck className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
          <span>{feedback.text}</span>
        </div>
      )}

      <div className="space-y-3">
        {loading ? (
          <div className="p-8 bg-white dark:bg-graphite-900 border border-mist-border dark:border-graphite-700 rounded-sm text-center text-xs text-slate-500">
            Loading approval queue…
          </div>
        ) : rows.length === 0 ? (
          <div className="p-8 bg-white dark:bg-graphite-900 border border-mist-border dark:border-graphite-700 rounded-sm text-center text-xs text-slate-500">
            No approval requests in “{filter}” state.
          </div>
        ) : (
          rows.map((r) => (
            <div key={r.id} className="bg-white dark:bg-graphite-900 border border-mist-border dark:border-graphite-700 rounded-sm p-5 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <CheckSquare className="w-4 h-4 text-copper" />
                    <span className="font-heading text-sm font-bold text-graphite dark:text-white">{r.title}</span>
                    <Badge variant={r.status === "approved" ? "success" : r.status === "rejected" ? "danger" : "warning"}>
                      {r.status}
                    </Badge>
                  </div>
                  <p className="font-mono text-[10px] text-slate-500 mt-1">
                    {r.request_type} · {r.entity_type}:{r.entity_id}
                  </p>
                </div>
                <span className="font-mono text-[10px] text-slate-400">
                  {new Date(r.created_at).toLocaleString("en-IN")}
                </span>
              </div>
              <p className="text-xs text-slate-700 dark:text-slate-300">{r.reason}</p>
              {r.status === "pending" ? (
                <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-mist-border dark:border-graphite-700">
                  <input
                    type="text"
                    placeholder="Mandatory reviewer decision note..."
                    value={notesById[r.id] || ""}
                    onChange={(e) => setNotesById((p) => ({ ...p, [r.id]: e.target.value }))}
                    className="flex-1 h-9 px-3 text-xs border border-mist-border dark:border-graphite-700 rounded-sm bg-white dark:bg-graphite-950"
                  />
                  <Button size="sm" onClick={() => handleDecision(r.id, "approved")}>
                    <ShieldCheck className="w-3.5 h-3.5 mr-1" /> Approve
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => handleDecision(r.id, "rejected")}>
                    <XCircle className="w-3.5 h-3.5 mr-1" /> Reject
                  </Button>
                </div>
              ) : r.decision_notes ? (
                <p className="text-[11px] font-mono text-slate-500 pt-2 border-t border-mist-border dark:border-graphite-700">
                  Decision note: {r.decision_notes}
                </p>
              ) : null}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
