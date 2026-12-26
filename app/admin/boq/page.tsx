"use client";

import React, { useEffect, useState } from "react";
import { FileSpreadsheet, ShieldCheck, AlertTriangle, ArrowRight, CheckCircle2 } from "lucide-react";
import {
  convertVerifiedBoqToQuotation,
  createBoqUploadFromContent,
  getBoqDetail,
  getBoqUploads,
  verifyBoqLines,
  type BoqExtractedLineRow,
  type BoqUploadSummary,
} from "@/lib/actions/boq-intelligence";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";

export default function BoqAdminPage() {
  const [uploads, setUploads] = useState<BoqUploadSummary[]>([]);
  const [selected, setSelected] = useState<BoqUploadSummary | null>(null);
  const [lines, setLines] = useState<BoqExtractedLineRow[]>([]);
  const [checkedIds, setCheckedIds] = useState<Set<string>>(new Set());
  const [projectName, setProjectName] = useState("");
  const [fileName, setFileName] = useState("boq-upload.csv");
  const [format, setFormat] = useState<"csv" | "tsv" | "text">("csv");
  const [content, setContent] = useState("Section,Grade,Dimensions,Quantity,Unit\nISMB 200x100,IS 2062 E250,200x100mm,12.5,MT\nSHS 50x50x2.5,IS 4923,50x50x2.5mm,40,piece");
  const [feedback, setFeedback] = useState<{ tone: "ok" | "err"; text: string } | null>(null);

  const loadList = async () => {
    setUploads(await getBoqUploads());
  };

  useEffect(() => {
    loadList();
  }, []);

  const openDetail = async (id: string) => {
    const res = await getBoqDetail(id);
    setSelected(res.upload);
    setLines(res.lines);
    setCheckedIds(new Set(res.lines.filter((l) => l.human_verified).map((l) => l.id)));
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const res = await createBoqUploadFromContent({ projectName, fileName, format, content });
    if (!res.success) {
      setFeedback({ tone: "err", text: res.error || "Upload failed." });
      return;
    }
    setFeedback({
      tone: "ok",
      text: `BOQ extracted and placed in awaiting_verification.${res.warnings?.length ? ` Warnings: ${res.warnings.join(" ")}` : ""}`,
    });
    setProjectName("");
    await loadList();
    if (res.id) await openDetail(res.id);
  };

  const handleVerifyAll = async () => {
    if (!selected) return;
    const res = await verifyBoqLines({
      boqUploadId: selected.id,
      verifiedLineIds: Array.from(checkedIds),
      notes: "Human reviewer verified dimensions, grades, and quantities.",
    });
    if (res.success) {
      setFeedback({ tone: "ok", text: "BOQ marked human-verified. Draft quotation conversion is now enabled." });
      await loadList();
      await openDetail(selected.id);
    } else {
      setFeedback({ tone: "err", text: res.error || "Verification failed." });
    }
  };

  const handleConvert = async () => {
    if (!selected) return;
    const res = await convertVerifiedBoqToQuotation({
      boqUploadId: selected.id,
      prospectName: selected.project_name,
      prospectPhone: "0000000000",
    });
    if (res.success) {
      setFeedback({ tone: "ok", text: `Created draft quotation ${res.quotationNumber}.` });
      await loadList();
      await openDetail(selected.id);
    } else {
      setFeedback({ tone: "err", text: res.error || "Conversion blocked." });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-copper-dark dark:text-copper-light font-semibold">
          Human-in-the-Loop Intake
        </p>
        <h1 className="font-heading text-2xl font-extrabold text-graphite dark:text-white tracking-tight mt-1">
          BOQ Upload, Parsing &amp; Verification
        </h1>
        <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
          Uploaded BOQ files land in <code className="font-mono">awaiting_verification</code>. A reviewer must confirm Material Grade, dimensions, and quantities for each line before converting to a draft quotation.
        </p>
      </div>

      {feedback && (
        <div
          className={`px-4 py-3 rounded-sm border text-xs flex items-center gap-2 ${
            feedback.tone === "ok"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-red-50 border-red-200 text-red-800"
          }`}
        >
          {feedback.tone === "ok" ? <ShieldCheck className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
          <span>{feedback.text}</span>
        </div>
      )}

      <form onSubmit={handleUpload} className="bg-white dark:bg-graphite-900 border border-mist-border dark:border-graphite-700 rounded-sm p-5 space-y-4">
        <div className="flex items-center gap-2">
          <FileSpreadsheet className="w-4 h-4 text-copper" />
          <h2 className="font-heading text-sm font-bold text-graphite dark:text-white">Parse New BOQ Document (CSV / TSV / Text)</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Input label="Project Name" required value={projectName} onChange={(e) => setProjectName(e.target.value)} placeholder="e.g., Peenya Warehouse Truss" />
          <Input label="Source File Name" value={fileName} onChange={(e) => setFileName(e.target.value)} />
          <Select
            label="Format"
            value={format}
            onChange={(e) => setFormat(e.target.value as "csv" | "tsv" | "text")}
            options={[
              { label: "CSV", value: "csv" },
              { label: "TSV", value: "tsv" },
              { label: "Free-Form Text", value: "text" },
            ]}
          />
        </div>
        <Textarea label="BOQ Content" rows={5} value={content} onChange={(e) => setContent(e.target.value)} />
        <div className="flex justify-end">
          <Button type="submit">Extract BOQ (Hold for Human Review)</Button>
        </div>
      </form>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-graphite-900 border border-mist-border dark:border-graphite-700 rounded-sm overflow-hidden">
          <div className="px-4 py-3 border-b border-mist-border dark:border-graphite-700 font-heading text-xs font-bold uppercase tracking-wider">
            Recent BOQ Uploads
          </div>
          <div className="divide-y divide-mist-border dark:divide-graphite-700">
            {uploads.length === 0 ? (
              <p className="p-6 text-xs text-slate-500 text-center">No BOQ uploads stored yet.</p>
            ) : (
              uploads.map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => openDetail(u.id)}
                  className="w-full px-4 py-3 text-left hover:bg-mist-soft dark:hover:bg-graphite-800 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold">{u.reference_number}</span>
                    <Badge variant={u.status === "verified" || u.status === "converted" ? "success" : "warning"}>{u.status}</Badge>
                  </div>
                  <p className="text-xs font-medium text-graphite dark:text-mist truncate">{u.project_name}</p>
                  <p className="font-mono text-[10px] text-slate-500">{u.parsed_line_count} lines · {u.total_estimated_weight_kg} kg est.</p>
                </button>
              ))
            )}
          </div>
        </div>

        <div className="lg:col-span-2 bg-white dark:bg-graphite-900 border border-mist-border dark:border-graphite-700 rounded-sm p-5 space-y-4">
          {!selected ? (
            <p className="text-xs text-slate-500 py-10 text-center">Select a BOQ upload to inspect extracted lines and verify them.</p>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-heading text-sm font-bold">{selected.project_name} ({selected.reference_number})</h3>
                  <p className="font-mono text-[11px] text-slate-500">Status: {selected.status}</p>
                </div>
                <div className="flex gap-2">
                  {selected.status === "awaiting_verification" && (
                    <Button size="sm" onClick={handleVerifyAll}>
                      <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Confirm Human Verification
                    </Button>
                  )}
                  {selected.status === "verified" && (
                    <Button size="sm" onClick={handleConvert}>
                      Convert to Draft Quote <ArrowRight className="w-3.5 h-3.5 ml-1" />
                    </Button>
                  )}
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-mist-soft dark:bg-graphite-800 font-mono text-[10px] uppercase text-slate-500 text-left">
                    <tr>
                      <th className="px-3 py-2">OK</th>
                      <th className="px-3 py-2">Section / Grade</th>
                      <th className="px-3 py-2">Qty</th>
                      <th className="px-3 py-2">Confidence</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-mist-border dark:divide-graphite-700">
                    {lines.map((l) => (
                      <tr key={l.id}>
                        <td className="px-3 py-2">
                          <input
                            type="checkbox"
                            checked={checkedIds.has(l.id)}
                            disabled={selected.status !== "awaiting_verification"}
                            onChange={(e) => {
                              setCheckedIds((prev) => {
                                const next = new Set(prev);
                                if (e.target.checked) next.add(l.id);
                                else next.delete(l.id);
                                return next;
                              });
                            }}
                          />
                        </td>
                        <td className="px-3 py-2">
                          <div className="font-semibold">{l.section_type}</div>
                          <div className="font-mono text-[10px] text-slate-500">{l.material_grade || "—"} · {l.dimensions_text || "—"}</div>
                        </td>
                        <td className="px-3 py-2 font-mono">{l.quantity} {l.unit}</td>
                        <td className="px-3 py-2 font-mono">{Math.round(l.confidence_score * 100)}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
