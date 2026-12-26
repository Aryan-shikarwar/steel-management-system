"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Plus,
  Trash2,
  Download,
  MessageCircle,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  Send,
  Calculator,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Alert } from "@/components/ui/alert";
import { siteConfig } from "@/lib/config/site";
import { isValidEmail, isValidPhone } from "@/lib/validations/schemas";
import { submitPublicLeadAction } from "@/lib/actions/leads";

interface BoqLine {
  id: string;
  section: string;
  grade: string;
  dimensions: string;
  quantity: string;
  unit: string;
  estimatedWeightKg: string;
}

const UNIT_OPTIONS = [
  { label: "Pieces (pc)", value: "piece" },
  { label: "Bundles (bdl)", value: "bundle" },
  { label: "Running Metres (m)", value: "meter" },
  { label: "Kilograms (kg)", value: "kg" },
  { label: "Metric Tonnes (MT)", value: "tonne" },
];

/** Neutralize spreadsheet formula injection (=, +, -, @, tab, CR) on CSV export. */
function safeCsvCell(value: string): string {
  const s = String(value ?? "");
  const escaped = s.replace(/"/g, '""');
  const guarded = /^[=+\-@\t\r]/.test(escaped) ? `'${escaped}` : escaped;
  return `"${guarded}"`;
}

export function BoqEnquiryForm({ defaultItem }: { defaultItem?: string }) {
  const [step, setStep] = useState<"edit" | "review" | "submitted">("edit");
  const [contactName, setContactName] = useState("");
  const [company, setCompany] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [location, setLocation] = useState("");
  const [notes, setNotes] = useState("");
  const [website, setWebsite] = useState(""); // Anti-spam honeypot
  const [startedAtMs, setStartedAtMs] = useState<number>(0);

  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submissionResult, setSubmissionResult] = useState<{
    referenceNumber: string;
    duplicate?: boolean;
  } | null>(null);

  const [lines, setLines] = useState<BoqLine[]>([
    {
      id: "line-1",
      section: defaultItem || "",
      grade: "IS 2062 E250",
      dimensions: "",
      quantity: "1",
      unit: "tonne",
      estimatedWeightKg: "",
    },
  ]);

  useEffect(() => {
    setStartedAtMs(Date.now());
  }, []);

  const addLine = () => {
    setLines((prev) => [
      ...prev,
      {
        id: `line-${Date.now()}-${prev.length}`,
        section: "",
        grade: "IS 2062 E250",
        dimensions: "",
        quantity: "1",
        unit: "piece",
        estimatedWeightKg: "",
      },
    ]);
  };

  const removeLine = (id: string) => {
    if (lines.length <= 1) return;
    setLines((prev) => prev.filter((l) => l.id !== id));
  };

  const updateLine = (id: string, field: keyof BoqLine, value: string) => {
    setLines((prev) => prev.map((l) => (l.id === id ? { ...l, [field]: value } : l)));
  };

  const weightSummary = useMemo(() => {
    let totalKg = 0;
    let linesWithWeight = 0;
    for (const l of lines) {
      const explicit = parseFloat(l.estimatedWeightKg);
      if (Number.isFinite(explicit) && explicit > 0) {
        totalKg += explicit;
        linesWithWeight += 1;
        continue;
      }
      const q = parseFloat(l.quantity);
      if (Number.isFinite(q) && q > 0) {
        if (l.unit === "kg") {
          totalKg += q;
          linesWithWeight += 1;
        } else if (l.unit === "tonne") {
          totalKg += q * 1000;
          linesWithWeight += 1;
        }
      }
    }
    return { totalKg, linesWithWeight, totalLines: lines.length };
  }, [lines]);

  const validate = () => {
    if (!contactName.trim()) return "Contact name is required.";
    if (!isValidPhone(phone)) return "Please enter a valid 10-digit phone number.";
    if (email.trim() && !isValidEmail(email)) return "Please enter a valid email address.";
    if (lines.some((l) => !l.section.trim() || !(Number(l.quantity) > 0))) {
      return "Every BOQ line item must include a section name and positive quantity.";
    }
    if (lines.some((l) => l.estimatedWeightKg.trim() !== "" && !(Number(l.estimatedWeightKg) > 0))) {
      return "Estimated weight must be empty or a positive value in kilograms.";
    }
    return "";
  };

  const handleProceedToReview = () => {
    const err = validate();
    if (err) {
      setError(err);
      return;
    }
    setError("");
    setStep("review");
  };

  const handleExportCsv = () => {
    const err = validate();
    if (err) {
      setError(err);
      return;
    }
    setError("");
    const header = ["Line", "Section", "Material Grade", "Dimensions", "Quantity", "Unit", "Est. Weight (kg)"];
    const rows = lines.map((l, idx) =>
      [
        String(idx + 1),
        l.section,
        l.grade,
        l.dimensions,
        l.quantity,
        l.unit,
        l.estimatedWeightKg || (l.unit === "kg" ? l.quantity : l.unit === "tonne" ? String(Number(l.quantity) * 1000) : "Unavailable"),
      ]
        .map(safeCsvCell)
        .join(",")
    );
    const csv = [header.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `steelcore-boq-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDraftWhatsApp = () => {
    const err = validate();
    if (err) {
      setError(err);
      return;
    }
    setError("");
    const summary = lines
      .map(
        (l, i) =>
          `${i + 1}. ${l.section} (${l.grade}) ${l.dimensions || "dims TBD"} — ${l.quantity} ${l.unit}${l.estimatedWeightKg ? ` (~${l.estimatedWeightKg} kg est.)` : ""}`
      )
      .join("\n");
    const text = encodeURIComponent(
      `BOQ Enquiry — ${siteConfig.name}\nContact: ${contactName} (${company || "Individual"})\nPhone: ${phone}\nDelivery: ${location || "TBD"}\n\n${summary}\n\nNotes: ${notes || "None"}`
    );
    window.open(
      `https://wa.me/${siteConfig.contact.whatsapp.number}?text=${text}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  const handleSubmitQuotationRequest = async () => {
    const err = validate();
    if (err) {
      setError(err);
      setStep("edit");
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      const boqLinesSummary = lines
        .map(
          (l, i) =>
            `${i + 1}. ${l.section} | Grade: ${l.grade} | Dims: ${l.dimensions || "TBD"} | Qty: ${l.quantity} ${l.unit}${l.estimatedWeightKg ? ` | Est: ${l.estimatedWeightKg} kg` : ""}`
        )
        .join("\n");
      const message = [
        `BOQ Request (${lines.length} line${lines.length === 1 ? "" : "s"})`,
        location ? `Delivery Location: ${location}` : null,
        weightSummary.linesWithWeight > 0
          ? `Estimated Weight Basis: ${weightSummary.totalKg.toFixed(2)} kg across ${weightSummary.linesWithWeight}/${weightSummary.totalLines} lines`
          : "Estimated Weight Basis: Unavailable",
        "",
        boqLinesSummary,
        notes ? `\nNotes: ${notes}` : null,
      ]
        .filter((x) => x !== null)
        .join("\n");

      const res = await submitPublicLeadAction({
        name: contactName.trim(),
        phone: phone.trim(),
        email: email.trim() || undefined,
        companyName: company.trim() || undefined,
        subject: `BOQ Quotation Request (${lines.length} items)`,
        message,
        website,
        startedAtMs,
      });

      if (!res.success || !res.referenceNumber) {
        setError(res.error || "Unable to submit quotation request. You can still export the BOQ as CSV.");
        return;
      }

      setSubmissionResult({ referenceNumber: res.referenceNumber, duplicate: res.duplicate });
      setStep("submitted");
    } catch {
      setError("Network error while submitting BOQ request. Export the CSV so you do not lose your schedule.");
    } finally {
      setSubmitting(false);
    }
  };

  if (step === "submitted" && submissionResult) {
    return (
      <div className="bg-paper border border-concrete rounded-sm p-6 sm:p-8 space-y-5">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="w-6 h-6 text-forest flex-shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h2 className="font-heading text-2xl font-bold text-ink">
              {submissionResult.duplicate
                ? "BOQ Request Already Recorded"
                : "BOQ Quotation Request Recorded"}
            </h2>
            <p className="font-mono text-xs text-forest">
              Reference: <strong>{submissionResult.referenceNumber}</strong>
            </p>
          </div>
        </div>
        <p className="text-sm text-ink-muted leading-relaxed">
          Your {lines.length}-line schedule has been recorded in the enquiry queue for authorized staff review. Actual stock availability, Heat Numbers, and GST pricing are confirmed only after backend inventory verification.
        </p>
        <div className="flex flex-wrap gap-3 pt-2">
          <Button type="button" variant="outline" size="sm" onClick={handleExportCsv}>
            <Download className="w-4 h-4" />
            <span>Download CSV Copy</span>
          </Button>
          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={() => {
              setSubmissionResult(null);
              setStartedAtMs(Date.now());
              setStep("edit");
            }}
          >
            Edit or Start New BOQ
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Stepper */}
      <div className="flex items-center gap-4 border-b border-concrete pb-3 font-mono text-[11px] uppercase tracking-[0.08em]">
        <span className={step === "edit" ? "text-ink font-semibold" : "text-ink-subtle"}>
          01 · Build Schedule
        </span>
        <span className="text-concrete-strong">/</span>
        <span className={step === "review" ? "text-oxide-dark font-semibold" : "text-ink-subtle"}>
          02 · Review &amp; Submit
        </span>
      </div>

      <Alert variant="warning" title="Stock Availability Notice">
        This builder does <strong>not</strong> reserve inventory or promise live stock availability. Stock balances, Actual Weighbridge Weight, and GST pricing are verified only after authorized staff review the BOQ against the warehouse ledger.
      </Alert>

      {error && <Alert variant="error">{error}</Alert>}

      {step === "review" ? (
        <div className="bg-paper border border-ink rounded-sm overflow-hidden">
          <div className="px-6 py-4 bg-ink text-paper flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-heading text-base font-bold uppercase tracking-wider">
              Review BOQ Before Submission
            </h2>
            <span className="font-mono text-[11px] text-oxide-light">
              {lines.length} line{lines.length === 1 ? "" : "s"}
            </span>
          </div>

          <div className="p-6 space-y-6">
            <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 p-4 bg-mineral border border-concrete text-xs">
              <div><dt className="font-mono text-[10px] uppercase text-ink-subtle">Contact</dt><dd className="font-medium text-ink mt-0.5">{contactName}</dd></div>
              <div><dt className="font-mono text-[10px] uppercase text-ink-subtle">Company / Project</dt><dd className="font-medium text-ink mt-0.5">{company || "Not specified"}</dd></div>
              <div><dt className="font-mono text-[10px] uppercase text-ink-subtle">Phone</dt><dd className="font-mono text-ink mt-0.5">{phone}</dd></div>
              <div><dt className="font-mono text-[10px] uppercase text-ink-subtle">Email</dt><dd className="font-mono text-ink mt-0.5">{email || "Not specified"}</dd></div>
              <div className="sm:col-span-2"><dt className="font-mono text-[10px] uppercase text-ink-subtle">Delivery Site</dt><dd className="text-ink mt-0.5">{location || "Not specified"}</dd></div>
            </dl>

            <div className="overflow-x-auto border border-concrete">
              <table className="w-full text-xs">
                <thead className="bg-mineral-deep border-b border-concrete text-left font-mono text-[10px] uppercase tracking-[0.06em] text-ink-muted">
                  <tr>
                    <th className="px-3 py-2.5">#</th>
                    <th className="px-3 py-2.5">Section / Product</th>
                    <th className="px-3 py-2.5">Grade</th>
                    <th className="px-3 py-2.5">Size / Length</th>
                    <th className="px-3 py-2.5 text-right">Qty</th>
                    <th className="px-3 py-2.5">Unit</th>
                    <th className="px-3 py-2.5 text-right">Est. Weight</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-concrete font-mono">
                  {lines.map((l, i) => {
                    const fallbackKg =
                      l.unit === "kg"
                        ? `${Number(l.quantity).toFixed(1)} kg`
                        : l.unit === "tonne"
                        ? `${(Number(l.quantity) * 1000).toFixed(1)} kg`
                        : "Unavailable";
                    return (
                      <tr key={l.id}>
                        <td className="px-3 py-2.5 text-ink-subtle">{i + 1}</td>
                        <td className="px-3 py-2.5 font-sans font-medium text-ink">{l.section}</td>
                        <td className="px-3 py-2.5 text-ink-muted">{l.grade}</td>
                        <td className="px-3 py-2.5 text-ink-muted">{l.dimensions || "TBD"}</td>
                        <td className="px-3 py-2.5 text-right">{l.quantity}</td>
                        <td className="px-3 py-2.5 text-ink-muted">{l.unit}</td>
                        <td className="px-3 py-2.5 text-right text-ink">
                          {l.estimatedWeightKg ? `${l.estimatedWeightKg} kg` : fallbackKg}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="p-4 bg-mineral-deep border border-concrete flex flex-wrap items-center justify-between gap-3 text-xs">
              <span className="text-ink-muted">
                Estimated weight subtotal ({weightSummary.linesWithWeight}/{weightSummary.totalLines} lines quantified):
              </span>
              <span className="font-mono font-semibold text-ink text-sm">
                {weightSummary.linesWithWeight > 0
                  ? `${weightSummary.totalKg.toLocaleString("en-IN", { maximumFractionDigits: 2 })} kg (est.)`
                  : "Unavailable — confirm via calculator"}
              </span>
            </div>

            {notes && (
              <div className="text-xs text-ink-muted border-t border-concrete pt-3">
                <strong className="font-mono text-[10px] uppercase tracking-wider text-ink block mb-1">
                  Dispatch Notes / MTC Requirements
                </strong>
                <p>{notes}</p>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-concrete">
              <Button type="button" variant="outline" onClick={() => setStep("edit")}>
                <ArrowLeft className="w-4 h-4" />
                <span>Back to Edit</span>
              </Button>
              <div className="flex flex-wrap gap-2.5">
                <Button type="button" variant="outline" onClick={handleExportCsv}>
                  <Download className="w-4 h-4" />
                  <span>Export CSV</span>
                </Button>
                <Button type="button" variant="outline" onClick={handleDraftWhatsApp}>
                  <MessageCircle className="w-4 h-4" />
                  <span>Draft WhatsApp</span>
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  isLoading={submitting}
                  onClick={handleSubmitQuotationRequest}
                >
                  <Send className="w-4 h-4" />
                  <span>{submitting ? "Submitting..." : "Submit Quotation Request"}</span>
                </Button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* Hidden anti-spam honeypot */}
          <div className="hidden" aria-hidden="true">
            <label htmlFor="boq-website">Leave empty</label>
            <input
              id="boq-website"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
            />
          </div>

          <div className="bg-paper border border-concrete rounded-sm overflow-hidden">
            <div className="px-6 py-3.5 bg-ink text-paper border-b border-concrete/20">
              <h2 className="font-heading text-sm font-bold uppercase tracking-wider">
                1. Project &amp; Contact Details
              </h2>
            </div>
            <div className="p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <Input label="Contact Name" required value={contactName} onChange={(e) => setContactName(e.target.value)} placeholder="e.g. Rajesh Kumar" />
              <Input label="Company / Project" value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Optional" />
              <Input label="Phone Number" required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 98765 43210" />
              <Input label="Email Address" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Optional" />
              <div className="sm:col-span-2">
                <Input label="Delivery Location / Pin Code" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="City, industrial zone, or pin code" />
              </div>
            </div>
          </div>

          <div className="bg-paper border border-concrete rounded-sm overflow-hidden">
            <div className="px-6 py-3.5 bg-ink text-paper border-b border-concrete/20 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-heading text-sm font-bold uppercase tracking-wider">
                2. Bill of Quantities (BOQ) Line Items
              </h2>
              <div className="flex items-center gap-3">
                <Link
                  href="/calculator"
                  className="font-mono text-[10px] uppercase tracking-wider text-oxide-light hover:text-paper inline-flex items-center gap-1"
                >
                  <Calculator className="w-3 h-3" />
                  <span>Check Weights</span>
                </Link>
                <Button type="button" size="sm" variant="primary" onClick={addLine}>
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Line</span>
                </Button>
              </div>
            </div>

            <div className="p-6 space-y-4">
              {lines.map((line, idx) => (
                <div
                  key={line.id}
                  className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end p-4 bg-mineral border border-concrete rounded-sm"
                >
                  <div className="sm:col-span-12 flex items-center justify-between font-mono text-[10px] uppercase text-ink-subtle">
                    <span>Line {String(idx + 1).padStart(2, "0")}</span>
                    <button
                      type="button"
                      disabled={lines.length <= 1}
                      onClick={() => removeLine(line.id)}
                      aria-label={`Remove line item ${idx + 1}`}
                      className="inline-flex items-center gap-1 text-ink-muted hover:text-status-error disabled:opacity-40 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove</span>
                    </button>
                  </div>
                  <div className="sm:col-span-3">
                    <Input
                      label="Section / Product"
                      required
                      value={line.section}
                      onChange={(e) => updateLine(line.id, "section", e.target.value)}
                      placeholder="e.g. MS Angle 50×50×6"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <Input
                      label="Material Grade"
                      value={line.grade}
                      onChange={(e) => updateLine(line.id, "grade", e.target.value)}
                      placeholder="IS 2062"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <Input
                      label="Size / Length"
                      value={line.dimensions}
                      onChange={(e) => updateLine(line.id, "dimensions", e.target.value)}
                      placeholder="6 m lengths"
                    />
                  </div>
                  <div className="sm:col-span-1">
                    <Input
                      label="Qty"
                      type="number"
                      min="0.001"
                      step="any"
                      value={line.quantity}
                      onChange={(e) => updateLine(line.id, "quantity", e.target.value)}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <Select
                      label="Unit"
                      value={line.unit}
                      onChange={(e) => updateLine(line.id, "unit", e.target.value)}
                      options={UNIT_OPTIONS}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <Input
                      label="Est. Weight (kg)"
                      type="number"
                      min="0.001"
                      step="any"
                      value={line.estimatedWeightKg}
                      onChange={(e) => updateLine(line.id, "estimatedWeightKg", e.target.value)}
                      placeholder="Optional"
                    />
                  </div>
                </div>
              ))}

              <Textarea
                label="Dispatch Notes / Cut-Length & MTC Requirements"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Specify cut lengths, unloading needs, Mill Test Certificate (MTC) requirement, or target Dispatch window..."
              />

              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-concrete">
                <p className="font-mono text-[11px] text-ink-muted">
                  {lines.length} line{lines.length === 1 ? "" : "s"} ·{" "}
                  {weightSummary.linesWithWeight > 0
                    ? `~${weightSummary.totalKg.toLocaleString("en-IN", { maximumFractionDigits: 2 })} kg estimated`
                    : "Weights optional"}
                </p>
                <div className="flex flex-wrap gap-2.5">
                  <Button type="button" variant="outline" onClick={handleExportCsv}>
                    <Download className="w-4 h-4" />
                    <span>Export BOQ CSV</span>
                  </Button>
                  <Button type="button" variant="primary" onClick={handleProceedToReview}>
                    <span>Review BOQ</span>
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
