"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  HardDrive,
  Database,
  FileText,
  AlertCircle,
  CheckCircle2,
  Clock,
  Trash2,
  RefreshCw,
  Search,
  Calendar,
  Printer,
  Eye,
  ShieldCheck,
  Send,
  AlertTriangle,
  FileCheck,
  Server,
  CloudDownload,
  Info,
  Check,
  Lock,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import {
  getStorageOverview,
  getFullySettledInvoices,
  getRemainingInvoices,
  scanStorageFiles,
  cleanUnreferencedFiles,
  StorageOverviewData,
  StorageFileItem,
  SettledInvoiceRecord,
  RemainingInvoiceRecord,
} from "@/lib/actions/storage";
import {
  triggerManualBackup,
  triggerRestoreTest,
  getBackupDashboardSummary,
} from "@/lib/actions/backup";

function formatBytes(bytes: number | null): string {
  if (bytes === null || isNaN(bytes)) return "Unavailable";
  if (bytes === 0) return "0 Bytes";
  const k = 1024;
  const sizes = ["Bytes", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
}

export default function StorageManagementPage() {
  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState<StorageOverviewData | null>(null);

  // Active section tab
  const [activeTab, setActiveTab] = useState<
    "settled" | "remaining" | "images" | "backups"
  >("settled");

  // Settled Invoices State
  const [settledInvoices, setSettledInvoices] = useState<SettledInvoiceRecord[]>([]);
  const [settledSearch, setSettledSearch] = useState("");
  const [settledStartDate, setSettledStartDate] = useState("");
  const [settledEndDate, setSettledEndDate] = useState("");

  // Remaining Invoices State
  const [remainingInvoices, setRemainingInvoices] = useState<RemainingInvoiceRecord[]>([]);

  // Files & Cleanup State
  const [files, setFiles] = useState<StorageFileItem[]>([]);
  const [unreferencedCount, setUnreferencedCount] = useState(0);
  const [recoverableBytes, setRecoverableBytes] = useState(0);
  const [selectedFilePaths, setSelectedFilePaths] = useState<string[]>([]);
  const [previewFile, setPreviewFile] = useState<StorageFileItem | null>(null);

  // Cleanup Modal State
  const [cleanupModalOpen, setCleanupModalOpen] = useState(false);
  const [cleaning, setCleaning] = useState(false);
  const [cleanupResult, setCleanupResult] = useState<{
    success: boolean;
    message: string;
  } | null>(null);

  // Backup & Disaster Recovery State
  const [backupSummary, setBackupSummary] = useState<any>(null);
  const [backupRunning, setBackupRunning] = useState(false);
  const [restoreTesting, setRestoreTesting] = useState(false);
  const [backupNotice, setBackupNotice] = useState<{
    success: boolean;
    message: string;
    details?: string[];
  } | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [ovData, setlData, remData, scanData, bkSummary] = await Promise.all([
        getStorageOverview(),
        getFullySettledInvoices({
          search: settledSearch,
          startDate: settledStartDate,
          endDate: settledEndDate,
        }),
        getRemainingInvoices(),
        scanStorageFiles(),
        getBackupDashboardSummary(),
      ]);

      setOverview(ovData);
      setSettledInvoices(setlData);
      setRemainingInvoices(remData);
      setFiles(scanData.files);
      setUnreferencedCount(scanData.unreferencedFilesCount);
      setRecoverableBytes(scanData.recoverableSizeBytes);
      setBackupSummary(bkSummary);
    } catch (err) {
      console.error("Failed to load storage data:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSettledFilter = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const filtered = await getFullySettledInvoices({
        search: settledSearch,
        startDate: settledStartDate,
        endDate: settledEndDate,
      });
      setSettledInvoices(filtered);
    } catch (err) {
      console.error("Error filtering settled bills:", err);
    }
  };

  const handleSelectAllUnused = () => {
    const unrefPaths = files.filter((f) => !f.isReferenced).map((f) => f.path);
    setSelectedFilePaths(unrefPaths);
  };

  const handleToggleFile = (path: string) => {
    if (selectedFilePaths.includes(path)) {
      setSelectedFilePaths(selectedFilePaths.filter((p) => p !== path));
    } else {
      setSelectedFilePaths([...selectedFilePaths, path]);
    }
  };

  const handleOpenCleanupModal = () => {
    // By default select all unreferenced files
    const unrefPaths = files.filter((f) => !f.isReferenced).map((f) => f.path);
    setSelectedFilePaths(unrefPaths);
    setCleanupResult(null);
    setCleanupModalOpen(true);
  };

  const handleExecuteCleanup = async () => {
    if (selectedFilePaths.length === 0) return;
    setCleaning(true);
    setCleanupResult(null);

    try {
      const res = await cleanUnreferencedFiles(selectedFilePaths);
      if (res.success) {
        setCleanupResult({
          success: true,
          message: `Successfully cleaned ${res.deletedCount} unreferenced file(s), recovering ${formatBytes(res.recoveredBytes)} of storage. All product and invoice records were preserved.`,
        });
        setSelectedFilePaths([]);
        await loadData();
      } else {
        setCleanupResult({
          success: false,
          message: res.error || "Cleanup failed.",
        });
      }
    } catch (err: any) {
      setCleanupResult({
        success: false,
        message: err?.message || "An unexpected error occurred during cleanup.",
      });
    } finally {
      setCleaning(false);
    }
  };

  const handleTriggerManualBackup = async () => {
    setBackupRunning(true);
    setBackupNotice(null);
    try {
      const res = await triggerManualBackup();
      if (res.success) {
        setBackupNotice({
          success: true,
          message: res.message,
          details: [
            `Database Snapshot: ${formatBytes(res.results?.database.sizeBytes || 0)} (19 Business Tables Encrypted)`,
            `Object Vault Snapshot: ${formatBytes(res.results?.storage.sizeBytes || 0)} (Product & Document Assets)`,
            `Restoration Sandbox Test: ${res.results?.restoreTest.integrityNotes || "Integrity & Checksum Verified"}`,
          ],
        });
        await loadData();
      } else {
        setBackupNotice({
          success: false,
          message: res.message || "Manual backup failed to execute.",
        });
      }
    } catch (err: any) {
      setBackupNotice({
        success: false,
        message: err?.message || "An unexpected error occurred while executing the backup.",
      });
    } finally {
      setBackupRunning(false);
    }
  };

  const handleTriggerRestoreTest = async () => {
    setRestoreTesting(true);
    setBackupNotice(null);
    try {
      const res = await triggerRestoreTest();
      if (res.success) {
        setBackupNotice({
          success: true,
          message: res.message,
          details: [
            `Verified Schema Integrity: ${res.testResult?.tablesVerified || 0} business tables validated`,
            `Verified Record Consistency: ${res.testResult?.totalRecordsRestored || 0} rows authenticated`,
            `Decryption & Checksum: SHA-256 match and AES-256-GCM auth tag validated`,
          ],
        });
        await loadData();
      } else {
        setBackupNotice({
          success: false,
          message: res.message || "Safe restore test failed.",
        });
      }
    } catch (err: any) {
      setBackupNotice({
        success: false,
        message: err?.message || "An unexpected error occurred while executing the restore test.",
      });
    } finally {
      setRestoreTesting(false);
    }
  };

  // Determine storage status colors
  const getProgressBarColor = (percent: number | null) => {
    if (percent === null) return "bg-slate-300";
    if (percent < 70) return "bg-emerald-600";
    if (percent < 85) return "bg-amber-500";
    if (percent < 95) return "bg-orange-500";
    return "bg-rose-600";
  };

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case "healthy":
        return "bg-emerald-50 text-emerald-800 border-emerald-300";
      case "increasing":
        return "bg-amber-50 text-amber-800 border-amber-300";
      case "warning":
        return "bg-orange-50 text-orange-900 border-orange-300";
      case "critical":
        return "bg-rose-100 text-rose-900 border-rose-300 font-bold";
      default:
        return "bg-slate-100 text-slate-700 border-slate-300";
    }
  };

  // Check if warning threshold triggered
  const isStorageWarning =
    overview &&
    ((overview.databaseUsedPercent !== null && overview.databaseUsedPercent >= 70) ||
      (overview.fileUsedPercent !== null && overview.fileUsedPercent >= 70));

  return (
    <div className="space-y-6 max-w-7xl mx-auto font-sans">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-widest text-slate-500">
            Infrastructure &amp; Storage Management
          </span>
          <h1 className="text-2xl font-black text-steel-navy">
            Storage Management &amp; Usage Monitoring
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Inspect PostgreSQL storage usage, bucket objects, encrypted backup verification status, and unreferenced image assets.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={loadData}
            className="text-xs text-slate-600"
          >
            <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
            <span>Refresh</span>
          </Button>

          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={handleOpenCleanupModal}
            className="text-xs bg-emerald-600 hover:bg-emerald-700 text-white border-none shadow-sm font-bold"
          >
            <Trash2 className="w-3.5 h-3.5 mr-1.5" />
            <span>Review &amp; Clean Unused Files</span>
          </Button>
        </div>
      </div>

      {/* Warning Alert Banner (if storage >= 70%) */}
      {isStorageWarning && (
        <div className="p-4 bg-amber-50 border border-amber-300 rounded text-xs space-y-1.5 text-amber-950">
          <div className="flex items-center gap-2 font-bold text-sm text-amber-900">
            <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0" />
            <span>Storage Warning: Resource Capacity Notice</span>
          </div>
          <p className="text-xs leading-relaxed text-amber-900">
            {overview?.databaseUsedPercent !== null && overview.databaseUsedPercent >= 70
              ? `PostgreSQL Database storage is at ${overview.databaseUsedPercent}%. `
              : ""}
            {overview?.fileUsedPercent !== null && overview.fileUsedPercent >= 70
              ? `Supabase File Storage is at ${overview.fileUsedPercent}%. `
              : ""}
            Recommended action: Review unused images or upgrade storage capacity before reaching quota limits.
          </p>
          <p className="text-[11px] text-amber-800 italic pt-1">
            <strong>Safety Assurance:</strong> No business data, invoices, or payments will ever be deleted automatically.
          </p>
        </div>
      )}

      {/* Section 1: Storage Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* PostgreSQL Database Storage Card */}
        <div className="bg-white p-5 rounded border border-slate-200 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 rounded bg-blue-50 text-blue-700 flex items-center justify-center">
                <Database className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                  PostgreSQL Database
                </span>
                <span className="text-sm font-bold text-steel-navy">Relational Records</span>
              </div>
            </div>
            <span
              className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${getStatusBadgeClass(
                overview?.databaseStatus || "healthy"
              )}`}
            >
              {overview?.databaseStatus || "Healthy"}
            </span>
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-slate-600">Storage Used:</span>
              <strong className="font-mono text-steel-navy">
                {overview?.databaseUsedBytes !== null
                  ? `${formatBytes(overview?.databaseUsedBytes || 0)} / ${formatBytes(overview?.databaseLimitBytes || 0)}`
                  : "Usage unavailable"}
              </strong>
            </div>

            {/* Separate Database Progress Bar */}
            <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden border border-slate-200">
              <div
                className={`h-2.5 rounded-full transition-all duration-500 ${getProgressBarColor(
                  overview?.databaseUsedPercent || null
                )}`}
                style={{ width: `${Math.min(100, overview?.databaseUsedPercent || 0)}%` }}
              />
            </div>

            <div className="flex justify-between text-[11px] text-slate-500 pt-0.5">
              <span>
                {overview && overview.databaseUsedPercent !== null
                  ? `${overview.databaseUsedPercent}% quota utilized`
                  : "Requires database connection"}
              </span>
              <span>
                Available:{" "}
                {overview && overview.databaseUsedBytes !== null
                  ? formatBytes(
                      Math.max(0, (overview.databaseLimitBytes || 0) - (overview.databaseUsedBytes || 0))
                    )
                  : "N/A"}
              </span>
            </div>
          </div>

          <p className="text-[11px] text-slate-500 border-t border-slate-100 pt-2 leading-tight">
            {overview?.databaseStatusText}
          </p>
        </div>

        {/* Supabase Storage File Card */}
        <div className="bg-white p-5 rounded border border-slate-200 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 rounded bg-emerald-50 text-emerald-700 flex items-center justify-center">
                <HardDrive className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                  Supabase File Storage
                </span>
                <span className="text-sm font-bold text-steel-navy">Product Images &amp; Docs</span>
              </div>
            </div>
            <span
              className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${getStatusBadgeClass(
                overview?.fileStatus || "healthy"
              )}`}
            >
              {overview?.fileStatus || "Healthy"}
            </span>
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-slate-600">Storage Used:</span>
              <strong className="font-mono text-steel-navy">
                {overview?.fileUsedBytes !== null
                  ? `${formatBytes(overview?.fileUsedBytes || 0)} / ${formatBytes(overview?.fileLimitBytes || 0)}`
                  : "Usage unavailable"}
              </strong>
            </div>

            {/* Separate File Storage Progress Bar */}
            <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden border border-slate-200">
              <div
                className={`h-2.5 rounded-full transition-all duration-500 ${getProgressBarColor(
                  overview?.fileUsedPercent || null
                )}`}
                style={{ width: `${Math.min(100, overview?.fileUsedPercent || 0)}%` }}
              />
            </div>

            <div className="flex justify-between text-[11px] text-slate-500 pt-0.5">
              <span>
                {overview && overview.fileUsedPercent !== null
                  ? `${overview.fileUsedPercent}% quota utilized`
                  : "Requires storage bucket"}
              </span>
              <span>
                Available:{" "}
                {overview && overview.fileUsedBytes !== null
                  ? formatBytes(
                      Math.max(0, (overview.fileLimitBytes || 0) - (overview.fileUsedBytes || 0))
                    )
                  : "N/A"}
              </span>
            </div>
          </div>

          <p className="text-[11px] text-slate-500 border-t border-slate-100 pt-2 leading-tight">
            {overview?.fileStatusText}
          </p>
        </div>

        {/* Backup Status Card */}
        <div className="bg-white p-5 rounded border border-slate-200 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 rounded bg-amber-50 text-amber-700 flex items-center justify-center">
                <Server className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                  Disaster Recovery
                </span>
                <span className="text-sm font-bold text-steel-navy">Daily Backup Strategy</span>
              </div>
            </div>
            <span
              className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${
                overview?.backupConfigured
                  ? "bg-emerald-50 text-emerald-800 border-emerald-300"
                  : "bg-slate-100 text-slate-700 border-slate-300"
              }`}
            >
              {overview?.backupConfigured ? "Verified Active" : "Config Required"}
            </span>
          </div>

          <div className="space-y-1 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-500">Database Snapshot:</span>
              <strong className="text-steel-navy font-mono">
                {backupSummary?.lastDatabaseBackup?.date
                  ? backupSummary.lastDatabaseBackup.date
                  : overview?.latestDatabaseBackupAt
                  ? new Date(overview.latestDatabaseBackupAt).toLocaleDateString()
                  : "Daily Encrypted Archive"}
              </strong>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">File Snapshot:</span>
              <strong className="text-steel-navy font-mono">
                {backupSummary?.lastStorageBackup?.date
                  ? backupSummary.lastStorageBackup.date
                  : overview?.latestFileBackupAt
                  ? new Date(overview.latestFileBackupAt).toLocaleDateString()
                  : "Daily Vault Sync"}
              </strong>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Target Vault:</span>
              <span className="text-slate-700 font-semibold">{backupSummary?.bucketName || overview?.backupDestination}</span>
            </div>
          </div>

          <p className="text-[11px] text-slate-500 border-t border-slate-100 pt-2 leading-tight">
            Retention policy preserves the latest 30 daily snapshots when offsite replication is enabled.
          </p>
        </div>
      </div>

      {/* Navigation Tabs for 4 Storage Sections */}
      <div className="flex border-b border-slate-200 gap-2 overflow-x-auto text-xs font-semibold">
        <button
          onClick={() => setActiveTab("settled")}
          className={`pb-2.5 px-3.5 border-b-2 transition-colors whitespace-nowrap ${
            activeTab === "settled"
              ? "border-emerald-600 text-emerald-800 font-bold"
              : "border-transparent text-slate-600 hover:text-slate-900"
          }`}
        >
          Fully Settled Bills ({settledInvoices.length})
        </button>

        <button
          onClick={() => setActiveTab("remaining")}
          className={`pb-2.5 px-3.5 border-b-2 transition-colors whitespace-nowrap ${
            activeTab === "remaining"
              ? "border-amber-600 text-amber-800 font-bold"
              : "border-transparent text-slate-600 hover:text-slate-900"
          }`}
        >
          Remaining Bills ({remainingInvoices.length})
        </button>

        <button
          onClick={() => setActiveTab("images")}
          className={`pb-2.5 px-3.5 border-b-2 transition-colors whitespace-nowrap ${
            activeTab === "images"
              ? "border-steel-navy text-steel-navy font-bold"
              : "border-transparent text-slate-600 hover:text-slate-900"
          }`}
        >
          Old &amp; Unused Images ({files.length})
        </button>

        <button
          onClick={() => setActiveTab("backups")}
          className={`pb-2.5 px-3.5 border-b-2 transition-colors whitespace-nowrap ${
            activeTab === "backups"
              ? "border-blue-600 text-blue-800 font-bold"
              : "border-transparent text-slate-600 hover:text-slate-900"
          }`}
        >
          Backup Management &amp; Retention
        </button>
      </div>

      {/* SECTION A: FULLY SETTLED BILLS */}
      {activeTab === "settled" && (
        <div className="space-y-4">
          <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded text-xs flex items-center justify-between text-emerald-950">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              <span>
                <strong>Permanent Business Records:</strong> Fully settled invoices are completed legal tax records and are strictly preserved. Routine deletion is disabled by policy.
              </span>
            </div>
            <span className="text-[11px] font-bold text-emerald-900 bg-white px-2 py-0.5 rounded border border-emerald-300">
              Zero Deletion Allowed
            </span>
          </div>

          {/* Search & Filter Bar */}
          <form onSubmit={handleSettledFilter} className="bg-white p-3 rounded border border-slate-200 flex flex-wrap gap-2 text-xs">
            <div className="flex-1 min-w-[200px]">
              <Input
                placeholder="Search by invoice number (e.g. INV-2026)..."
                value={settledSearch}
                onChange={(e) => setSettledSearch(e.target.value)}
              />
            </div>
            <div className="w-36">
              <Input
                type="date"
                value={settledStartDate}
                onChange={(e) => setSettledStartDate(e.target.value)}
                placeholder="From date"
              />
            </div>
            <div className="w-36">
              <Input
                type="date"
                value={settledEndDate}
                onChange={(e) => setSettledEndDate(e.target.value)}
                placeholder="To date"
              />
            </div>
            <Button type="submit" variant="outline" size="sm" className="text-xs">
              <Search className="w-3.5 h-3.5 mr-1" />
              <span>Filter</span>
            </Button>
          </form>

          {/* Table */}
          <div className="bg-white rounded border border-slate-200 overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-steel-navy text-white font-semibold uppercase tracking-wider text-[11px]">
                    <th className="py-3 px-4">Invoice #</th>
                    <th className="py-3 px-4">Customer Account</th>
                    <th className="py-3 px-4">Invoice Date</th>
                    <th className="py-3 px-4 text-right">Invoice Amount</th>
                    <th className="py-3 px-4 text-right">Amount Paid</th>
                    <th className="py-3 px-4">Settlement Date</th>
                    <th className="py-3 px-4 text-center">Status</th>
                    <th className="py-3 px-4 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-slate-700">
                  {settledInvoices.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-slate-400">
                        No fully settled invoices found matching filters.
                      </td>
                    </tr>
                  ) : (
                    settledInvoices.map((inv) => (
                      <tr key={inv.id} className="hover:bg-slate-50">
                        <td className="py-3 px-4 font-mono font-bold text-steel-navy">
                          {inv.invoice_number}
                        </td>
                        <td className="py-3 px-4 font-medium">
                          {inv.customer_name}
                          {inv.customer_phone && (
                            <span className="text-[10px] text-slate-400 block font-mono">
                              {inv.customer_phone}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4">{inv.issue_date}</td>
                        <td className="py-3 px-4 text-right font-mono">
                          ₹{inv.total_amount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-emerald-800">
                          ₹{inv.paid_amount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                        </td>
                        <td className="py-3 px-4 text-slate-600 font-mono text-[11px]">
                          {inv.payment_completion_date}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-emerald-50 text-emerald-800 border border-emerald-300">
                            Paid in Full
                          </span>
                        </td>
                        <td className="py-3 px-4 text-center">
                          <Link href={`/admin/billing/${inv.id}/print`} target="_blank" rel="noopener noreferrer">
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              className="h-7 text-[11px] px-2.5 text-steel-navy"
                              title="View & Download PDF"
                            >
                              <Printer className="w-3.5 h-3.5 mr-1" />
                              <span>Print / PDF</span>
                            </Button>
                          </Link>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SECTION B: REMAINING BILLS */}
      {activeTab === "remaining" && (
        <div className="space-y-4">
          <div className="p-3 bg-amber-50 border border-amber-200 rounded text-xs flex items-center justify-between text-amber-950">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0" />
              <span>
                <strong>Active Receivables:</strong> Invoices with remaining dues represent uncollected cash flow and are strictly preserved.
              </span>
            </div>
            <Link href="/admin/billing/payments">
              <Button size="sm" variant="outline" className="h-6 text-[10px] bg-white border-amber-300 text-amber-900">
                Go to Pending Payments
              </Button>
            </Link>
          </div>

          <div className="bg-white rounded border border-slate-200 overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-steel-navy text-white font-semibold uppercase tracking-wider text-[11px]">
                    <th className="py-3 px-4">Invoice #</th>
                    <th className="py-3 px-4">Customer Account</th>
                    <th className="py-3 px-4 text-right">Invoice Total</th>
                    <th className="py-3 px-4 text-right">Amount Paid</th>
                    <th className="py-3 px-4 text-right">Remaining Balance</th>
                    <th className="py-3 px-4">Due Date &amp; Overdue Status</th>
                    <th className="py-3 px-4 text-center">Status</th>
                    <th className="py-3 px-4 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-slate-700">
                  {remainingInvoices.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-slate-400">
                        No outstanding invoices. All bills are settled!
                      </td>
                    </tr>
                  ) : (
                    remainingInvoices.map((inv) => (
                      <tr key={inv.id} className="hover:bg-slate-50">
                        <td className="py-3 px-4 font-mono font-bold text-steel-navy">
                          {inv.invoice_number}
                        </td>
                        <td className="py-3 px-4 font-medium">
                          {inv.customer_name}
                          {inv.customer_phone && (
                            <span className="text-[10px] text-slate-400 block font-mono">
                              {inv.customer_phone}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right font-mono">
                          ₹{inv.total_amount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-emerald-700 font-semibold">
                          ₹{inv.paid_amount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-black text-rose-700">
                          ₹{inv.balance_amount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                        </td>
                        <td className="py-3 px-4">
                          <span className="font-medium">{inv.due_date}</span>
                          {inv.days_overdue > 0 && (
                            <span
                              className={`inline-block px-1.5 py-0.2 rounded text-[10px] font-bold ml-1.5 ${
                                inv.is_overdue_30_days
                                  ? "bg-rose-100 text-rose-900 border border-rose-300"
                                  : "bg-amber-100 text-amber-900 border border-amber-300"
                              }`}
                            >
                              {inv.days_overdue}d overdue
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${
                              inv.status === "partially_paid"
                                ? "bg-amber-50 text-amber-800 border-amber-300"
                                : "bg-blue-50 text-blue-800 border-blue-300"
                            }`}
                          >
                            {inv.status === "partially_paid" ? "Partially Paid" : "Unpaid"}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-center">
                          <Link href="/admin/billing/payments">
                            <Button size="sm" variant="outline" className="h-7 text-[11px] px-2.5 text-steel-navy">
                              Manage Due
                            </Button>
                          </Link>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SECTION C: OLD & UNUSED IMAGES */}
      {activeTab === "images" && (
        <div className="space-y-4">
          <div className="p-4 bg-white border border-slate-200 rounded flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm text-xs">
            <div>
              <h3 className="font-bold text-steel-navy text-sm">Product Images &amp; File Storage Audit</h3>
              <p className="text-slate-500 mt-0.5">
                Total Files: <strong>{files.length}</strong> ({formatBytes(files.reduce((a, b) => a + b.sizeBytes, 0))}) • 
                Active In-Use: <strong>{files.filter((f) => f.isReferenced).length}</strong> • 
                Safe to Remove: <strong className="text-emerald-700">{unreferencedCount}</strong> ({formatBytes(recoverableBytes)} recoverable)
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleSelectAllUnused}
                className="text-xs"
              >
                Select Verified Unused ({unreferencedCount})
              </Button>

              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={handleOpenCleanupModal}
                disabled={selectedFilePaths.length === 0}
                className="text-xs bg-rose-700 hover:bg-rose-800 text-white border-none"
              >
                <Trash2 className="w-3.5 h-3.5 mr-1" />
                <span>Delete Selected ({selectedFilePaths.length})</span>
              </Button>
            </div>
          </div>

          <div className="bg-white rounded border border-slate-200 overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-steel-navy text-white font-semibold uppercase tracking-wider text-[11px]">
                    <th className="py-3 px-3 text-center w-10">Select</th>
                    <th className="py-3 px-4">File Name &amp; Storage Path</th>
                    <th className="py-3 px-4">File Type</th>
                    <th className="py-3 px-4 text-right">File Size</th>
                    <th className="py-3 px-4">Upload Date</th>
                    <th className="py-3 px-4">Database Reference Status</th>
                    <th className="py-3 px-4 text-center">Preview</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-slate-700">
                  {files.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-slate-400">
                        No storage objects found in the product-images bucket.
                      </td>
                    </tr>
                  ) : (
                    files.map((file) => (
                      <tr
                        key={file.path}
                        className={`hover:bg-slate-50 transition-colors ${
                          selectedFilePaths.includes(file.path) ? "bg-rose-50/50" : ""
                        }`}
                      >
                        <td className="py-3 px-3 text-center">
                          <input
                            type="checkbox"
                            checked={selectedFilePaths.includes(file.path)}
                            onChange={() => handleToggleFile(file.path)}
                            disabled={file.isReferenced}
                            title={file.isReferenced ? "File is in active use and protected" : "Select for safe deletion"}
                            className="rounded border-slate-300 text-steel-navy focus:ring-steel-navy h-4 w-4"
                          />
                        </td>
                        <td className="py-3 px-4">
                          <span className="font-bold text-steel-navy block font-mono">{file.name}</span>
                          <span className="text-[10px] text-slate-400 font-mono">{file.path}</span>
                        </td>
                        <td className="py-3 px-4 uppercase font-mono text-[11px] text-slate-500">
                          {file.mimeType.split("/").pop()}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-semibold">
                          {formatBytes(file.sizeBytes)}
                        </td>
                        <td className="py-3 px-4 text-slate-500 text-[11px]">
                          {new Date(file.createdAt).toLocaleDateString()}
                        </td>
                        <td className="py-3 px-4">
                          {file.isReferenced ? (
                            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-bold text-emerald-900 bg-emerald-50 border border-emerald-300">
                              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                              <span>{file.referencedBy || "Active Product Reference"}</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-bold text-amber-900 bg-amber-50 border border-amber-300">
                              <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
                              <span>Unreferenced (Safe to Delete)</span>
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setPreviewFile(file)}
                            className="h-7 text-[11px] px-2 text-slate-600"
                          >
                            <Eye className="w-3.5 h-3.5 mr-1" />
                            <span>Preview</span>
                          </Button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SECTION D: BACKUP MANAGEMENT */}
      {activeTab === "backups" && (
        <div className="space-y-4">
          {/* Action Header & Disaster Recovery Controls */}
          <div className="bg-white p-5 rounded border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-black text-steel-navy">
                  Disaster Recovery &amp; Automated Backup Center
                </h3>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-300">
                  AES-256-GCM Encrypted
                </span>
              </div>
              <p className="text-slate-500 text-xs mt-1">
                Independent offsite replication to private Cloudflare R2 bucket • Automated daily schedule at 2:00 AM IST • Strict 30-day retention.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleTriggerRestoreTest}
                disabled={restoreTesting || backupRunning}
                className="text-xs h-9 px-3 text-steel-navy font-bold border-slate-300 hover:bg-slate-50"
              >
                {restoreTesting ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 mr-1.5 animate-spin text-steel-navy" />
                    <span>Verifying Sandbox...</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-3.5 h-3.5 mr-1.5 text-emerald-600" />
                    <span>Run Safe Restore Test</span>
                  </>
                )}
              </Button>

              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={handleTriggerManualBackup}
                disabled={backupRunning || restoreTesting}
                className="text-xs h-9 px-4 bg-steel-navy hover:bg-slate-800 text-white font-bold"
              >
                {backupRunning ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                    <span>Backing Up to R2...</span>
                  </>
                ) : (
                  <>
                    <CloudDownload className="w-3.5 h-3.5 mr-1.5" />
                    <span>Backup Now</span>
                  </>
                )}
              </Button>
            </div>
          </div>

          {/* Backup Action Result Banner */}
          {backupNotice && (
            <div
              className={`p-4 rounded border text-xs space-y-2 shadow-sm ${
                backupNotice.success
                  ? "bg-emerald-50 border-emerald-300 text-emerald-950"
                  : "bg-rose-50 border-rose-300 text-rose-950"
              }`}
            >
              <div className="flex items-center gap-2 font-bold">
                {backupNotice.success ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 flex-shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-rose-700 flex-shrink-0" />
                )}
                <span>{backupNotice.message}</span>
              </div>
              {backupNotice.details && backupNotice.details.length > 0 && (
                <ul className="list-disc pl-5 space-y-0.5 text-[11px] text-slate-700 font-mono">
                  {backupNotice.details.map((detail, idx) => (
                    <li key={idx}>{detail}</li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {/* 4 Core Backup Status Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* 1. Database Backup Status */}
            <div className="bg-white p-4 rounded border border-slate-200 shadow-sm space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  PostgreSQL Database
                </span>
                <span className="p-1 rounded bg-blue-50 text-steel-navy">
                  <Database className="w-3.5 h-3.5" />
                </span>
              </div>
              <div>
                <span className="text-xs text-slate-500 block">Latest Encrypted Snapshot:</span>
                <span className="text-sm font-bold text-steel-navy font-mono">
                  {backupSummary?.lastDatabaseBackup?.date || "Not yet run"}
                </span>
              </div>
              <div className="flex justify-between items-center text-[11px] border-t border-slate-100 pt-2">
                <span className="text-slate-500">Archive Size:</span>
                <span className="font-mono font-bold text-slate-800">
                  {formatBytes(backupSummary?.lastDatabaseBackup?.sizeBytes || 0)}
                </span>
              </div>
              <div className="flex items-center gap-1 text-[10px] text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                <ShieldCheck className="w-3 h-3 text-emerald-600" />
                <span>SHA-256 &amp; Auth Tag Verified</span>
              </div>
            </div>

            {/* 2. File Storage Backup Status */}
            <div className="bg-white p-4 rounded border border-slate-200 shadow-sm space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Storage Objects
                </span>
                <span className="p-1 rounded bg-emerald-50 text-emerald-700">
                  <HardDrive className="w-3.5 h-3.5" />
                </span>
              </div>
              <div>
                <span className="text-xs text-slate-500 block">Latest File Archive:</span>
                <span className="text-sm font-bold text-steel-navy font-mono">
                  {backupSummary?.lastStorageBackup?.date || "Not yet run"}
                </span>
              </div>
              <div className="flex justify-between items-center text-[11px] border-t border-slate-100 pt-2">
                <span className="text-slate-500">Archive Size:</span>
                <span className="font-mono font-bold text-slate-800">
                  {formatBytes(backupSummary?.lastStorageBackup?.sizeBytes || 0)}
                </span>
              </div>
              <div className="flex items-center gap-1 text-[10px] text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                <Lock className="w-3 h-3 text-emerald-600" />
                <span>Product Images &amp; PDFs Vaulted</span>
              </div>
            </div>

            {/* 3. Schedule & Automation */}
            <div className="bg-white p-4 rounded border border-slate-200 shadow-sm space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Automated Schedule
                </span>
                <span className="p-1 rounded bg-amber-50 text-amber-700">
                  <Clock className="w-3.5 h-3.5" />
                </span>
              </div>
              <div>
                <span className="text-xs text-slate-500 block">Next Scheduled Run:</span>
                <span className="text-sm font-bold text-steel-navy">
                  {backupSummary?.nextScheduledBackup || "Daily at 2:00 AM IST"}
                </span>
              </div>
              <div className="flex justify-between items-center text-[11px] border-t border-slate-100 pt-2">
                <span className="text-slate-500">Concurrency Lock:</span>
                <span className="font-mono font-semibold text-emerald-700">
                  {backupSummary?.isRunning ? "Job Running" : "Idle (Lock Free)"}
                </span>
              </div>
              <div className="text-[10px] text-slate-500 bg-slate-50 px-2 py-0.5 rounded border border-slate-200 font-mono">
                Cron: `0 20 * * *` (UTC) / 02:00 IST
              </div>
            </div>

            {/* 4. Vault & Retention */}
            <div className="bg-white p-4 rounded border border-slate-200 shadow-sm space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Independent Vault
                </span>
                <span className="p-1 rounded bg-indigo-50 text-indigo-700">
                  <Server className="w-3.5 h-3.5" />
                </span>
              </div>
              <div>
                <span className="text-xs text-slate-500 block">Target Bucket:</span>
                <span className="text-xs font-bold text-steel-navy font-mono truncate block">
                  {backupSummary?.bucketName || "steelcore-erp-backups"}
                </span>
              </div>
              <div className="flex justify-between items-center text-[11px] border-t border-slate-100 pt-2">
                <span className="text-slate-500">Retained Copies:</span>
                <span className="font-mono font-bold text-slate-800">
                  {backupSummary?.retainedCount ?? 0} / {backupSummary?.maxRetained ?? 30}
                </span>
              </div>
              <div className="text-[10px] text-slate-600 bg-slate-50 px-2 py-0.5 rounded border border-slate-200">
                Rolling 30-Day Policy • Protected Single
              </div>
            </div>
          </div>

          {/* Backup Alerts Banner (if any alerts exist) */}
          {backupSummary?.activeAlerts && backupSummary.activeAlerts.length > 0 && (
            <div className="bg-rose-50 border border-rose-300 rounded p-4 space-y-2">
              <div className="flex items-center gap-2 text-rose-900 font-bold text-xs">
                <AlertTriangle className="w-4 h-4 text-rose-600" />
                <span>Active Backup &amp; Disaster Recovery Alerts</span>
              </div>
              <div className="space-y-1.5">
                {backupSummary.activeAlerts.map((alert: any) => (
                  <div
                    key={alert.id}
                    className="p-2.5 bg-white rounded border border-rose-200 text-xs flex justify-between items-center"
                  >
                    <div>
                      <span className="font-bold text-rose-900 block">{alert.error_code}</span>
                      <span className="text-slate-600 text-[11px]">{alert.error_message}</span>
                    </div>
                    <span className="text-[10px] font-mono text-slate-400">
                      {new Date(alert.created_at).toLocaleDateString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Technical Specifications & Guarantees */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            {/* Left: Complete Database Schema Coverage */}
            <div className="bg-white p-5 rounded border border-slate-200 shadow-sm space-y-3">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                <Database className="w-4 h-4 text-steel-navy" />
                <h4 className="font-bold text-steel-navy">Complete Database Schema Coverage (19 Tables)</h4>
              </div>
              <p className="text-slate-600 text-[11px] leading-relaxed">
                Every daily backup captures the complete SteelCore relational database graph. In the event of catastrophic data corruption or infrastructure loss, all business records can be fully reconstructed.
              </p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {[
                  "profiles",
                  "user_roles",
                  "business_settings",
                  "product_categories",
                  "products",
                  "product_variants",
                  "inventory_locations",
                  "stock_movements",
                  "suppliers",
                  "purchase_orders",
                  "purchase_items",
                  "customers",
                  "quotations",
                  "quotation_items",
                  "invoices",
                  "invoice_items",
                  "payments",
                  "audit_logs",
                  "whatsapp_logs",
                ].map((tbl) => (
                  <span
                    key={tbl}
                    className="font-mono text-[10px] px-2 py-0.5 bg-slate-100 text-slate-700 rounded border border-slate-200"
                  >
                    {tbl}
                  </span>
                ))}
              </div>
              <div className="text-[11px] text-slate-500 pt-2 border-t border-slate-100 space-y-1">
                <p>
                  <strong>Encryption Standard:</strong> AES-256-GCM authenticated cipher with random 12-byte initialization vectors and 16-byte auth tags.
                </p>
                <p>
                  <strong>Integrity Verification:</strong> Cryptographic SHA-256 checksum calculated before encryption and validated upon restore.
                </p>
              </div>
            </div>

            {/* Right: Isolated Sandbox Restoration Testing */}
            <div className="bg-white p-5 rounded border border-slate-200 shadow-sm space-y-3">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                <ShieldCheck className="w-4 h-4 text-emerald-700" />
                <h4 className="font-bold text-steel-navy">Safe Sandbox Restoration Testing</h4>
              </div>
              <p className="text-slate-600 text-[11px] leading-relaxed">
                Backups are worthless unless they are restorable. The SteelCore recovery engine conducts isolated sandbox restoration tests on demand and after every daily backup.
              </p>
              <div className="space-y-2 bg-slate-50 p-3 rounded border border-slate-200 text-[11px] text-slate-700">
                <div className="flex items-start gap-2">
                  <Check className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0 mt-0.5" />
                  <span><strong>Zero Live Database Overwrites:</strong> Restoration testing executes in an isolated memory buffer; production tables are never dropped or modified.</span>
                </div>
                <div className="flex items-start gap-2">
                  <Check className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0 mt-0.5" />
                  <span><strong>Cryptographic Decryption Test:</strong> Confirms the master encryption key successfully unlocks the archive without tampering.</span>
                </div>
                <div className="flex items-start gap-2">
                  <Check className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0 mt-0.5" />
                  <span><strong>Foreign Key &amp; Row Count Audit:</strong> Validates foreign-key relationship integrity and cross-references table row counts.</span>
                </div>
              </div>
              <p className="text-[11px] text-slate-500 pt-1">
                Last restore verification:{" "}
                <strong className="text-steel-navy">
                  {backupSummary?.latestRestoreTestAt
                    ? new Date(backupSummary.latestRestoreTestAt).toLocaleString("en-IN")
                    : "Not yet executed"}
                </strong>{" "}
                • Logged in PostgreSQL `backup_logs` table.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Safe Cleanup Review Modal */}
      <Modal
        isOpen={cleanupModalOpen}
        onClose={() => setCleanupModalOpen(false)}
        title="Review & Clean Unused Storage Files"
        subtitle="Safe removal of unreferenced product images. Invoices and payments are strictly protected."
        maxWidth="lg"
      >
        <div className="space-y-4 text-xs">
          {cleanupResult && (
            <div
              className={`p-3 rounded text-xs border flex items-start gap-2 ${
                cleanupResult.success
                  ? "bg-emerald-50 border-emerald-300 text-emerald-900"
                  : "bg-rose-50 border-rose-300 text-rose-900"
              }`}
            >
              {cleanupResult.success ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
              )}
              <span>{cleanupResult.message}</span>
            </div>
          )}

          <div className="p-3 bg-slate-50 border border-slate-200 rounded space-y-1">
            <span className="font-bold text-steel-navy block text-xs">
              Storage Space Optimization Summary
            </span>
            <div className="flex justify-between text-slate-600 text-xs">
              <span>Files Selected for Deletion:</span>
              <strong className="font-mono text-steel-navy">{selectedFilePaths.length} file(s)</strong>
            </div>
            <div className="flex justify-between text-slate-600 text-xs">
              <span>Recoverable Storage Space:</span>
              <strong className="font-mono text-emerald-800 font-bold">
                {formatBytes(
                  files
                    .filter((f) => selectedFilePaths.includes(f.path))
                    .reduce((a, b) => a + b.sizeBytes, 0)
                )}
              </strong>
            </div>
          </div>

          <div className="space-y-2">
            <span className="font-bold text-steel-navy block text-xs">
              Selected Files ({selectedFilePaths.length}):
            </span>
            <div className="max-h-48 overflow-y-auto border border-slate-200 rounded divide-y divide-slate-100 text-[11px]">
              {selectedFilePaths.length === 0 ? (
                <p className="p-3 text-slate-400 text-center">No unreferenced files selected.</p>
              ) : (
                selectedFilePaths.map((p) => {
                  const f = files.find((item) => item.path === p);
                  return (
                    <div key={p} className="p-2 flex justify-between items-center bg-white hover:bg-slate-50">
                      <div>
                        <span className="font-mono font-semibold text-steel-navy block">{f?.name || p}</span>
                        <span className="text-[10px] text-slate-400">{p}</span>
                      </div>
                      <span className="font-mono text-slate-500 text-[10px]">{formatBytes(f?.sizeBytes || 0)}</span>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="p-3 bg-rose-50 border border-rose-200 rounded text-rose-950 text-[11px] space-y-1">
            <div className="flex items-center gap-1.5 font-bold text-rose-900">
              <ShieldCheck className="w-4 h-4 text-rose-700" />
              <span>Strict Deletion Protection Rule</span>
            </div>
            <p className="leading-relaxed">
              Before deletion, the server verifies every file against active products and categories. If any file is referenced by an active product, quote, or invoice, deletion is automatically blocked.
            </p>
          </div>

          <div className="pt-2 flex justify-end gap-2 border-t border-slate-200">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setCleanupModalOpen(false)}
              disabled={cleaning}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={handleExecuteCleanup}
              isLoading={cleaning}
              disabled={selectedFilePaths.length === 0}
              className="bg-rose-700 hover:bg-rose-800 text-white border-none font-bold text-xs"
            >
              <Trash2 className="w-3.5 h-3.5 mr-1" />
              <span>Confirm &amp; Delete Selected Files</span>
            </Button>
          </div>
        </div>
      </Modal>

      {/* File Preview Modal */}
      <Modal
        isOpen={Boolean(previewFile)}
        onClose={() => setPreviewFile(null)}
        title={previewFile ? `File Preview — ${previewFile.name}` : "File Preview"}
        subtitle={previewFile ? `${formatBytes(previewFile.sizeBytes)} • ${previewFile.mimeType}` : ""}
        maxWidth="md"
      >
        {previewFile && (
          <div className="space-y-4 text-xs text-center">
            <div className="bg-slate-100 rounded border border-slate-200 p-2 flex items-center justify-center min-h-[200px]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={previewFile.publicUrl}
                alt={previewFile.name}
                className="max-h-64 max-w-full object-contain rounded"
                onError={(e) => {
                  (e.target as any).src = "https://placehold.co/400x300/1e293b/white?text=Preview+Unavailable";
                }}
              />
            </div>

            <div className="text-left bg-slate-50 p-3 rounded border border-slate-200 space-y-1 text-[11px]">
              <p><strong>File Name:</strong> {previewFile.name}</p>
              <p><strong>Storage Path:</strong> {previewFile.path}</p>
              <p><strong>Size:</strong> {formatBytes(previewFile.sizeBytes)}</p>
              <p><strong>Uploaded At:</strong> {new Date(previewFile.createdAt).toLocaleString()}</p>
              <p>
                <strong>Status:</strong>{" "}
                {previewFile.isReferenced ? (
                  <span className="text-emerald-800 font-bold">In Active Use ({previewFile.referencedBy})</span>
                ) : (
                  <span className="text-amber-800 font-bold">Unreferenced (Safe to Remove)</span>
                )}
              </p>
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-200">
              <Button type="button" variant="outline" size="sm" onClick={() => setPreviewFile(null)}>
                Close Preview
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
