"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowUpDown,
  Search,
  ChevronLeft,
  ChevronRight,
  Columns3,
  Download,
  AlertTriangle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export interface DataTableColumn<T> {
  key: keyof T | string;
  header: string;
  align?: "left" | "right" | "center";
  mono?: boolean;
  sortable?: boolean;
  defaultHidden?: boolean;
  sortValue?: (row: T) => string | number;
  exportValue?: (row: T) => string | number;
  render: (row: T) => React.ReactNode;
}

export interface DataTableBulkAction<T> {
  label: string;
  confirmMessage: string;
  onConfirm: (rows: T[]) => void | Promise<void>;
}

interface DataTableProps<T extends { id: string }> {
  data: T[];
  columns: DataTableColumn<T>[];
  searchPlaceholder?: string;
  searchFilter?: (row: T, query: string) => boolean;
  emptyTitle?: string;
  emptyMessage?: string;
  emptyAction?: React.ReactNode;
  pageSize?: number;
  loading?: boolean;
  /** RBAC export permission gate */
  canExport?: boolean;
  exportFilename?: string;
  /** Optional bulk action bar with explicit confirmation step */
  bulkActions?: DataTableBulkAction<T>[];
  /** Optional toolbar filter slot */
  filterSlot?: React.ReactNode;
}

function escapeCsv(val: string | number): string {
  const s = String(val ?? "");
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function DataTable<T extends { id: string }>({
  data,
  columns,
  searchPlaceholder = "Filter records...",
  searchFilter,
  emptyTitle = "No records to display",
  emptyMessage = "No entries match the current filter or no records have been created yet.",
  emptyAction,
  pageSize = 10,
  loading = false,
  canExport = false,
  exportFilename = "steelcore-export.csv",
  bulkActions,
  filterSlot,
}: DataTableProps<T>) {
  const [query, setQuery] = useState("");
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [page, setPage] = useState(1);
  const [colMenuOpen, setColMenuOpen] = useState(false);
  const [hiddenKeys, setHiddenKeys] = useState<Set<string>>(
    () => new Set(columns.filter((c) => c.defaultHidden).map((c) => String(c.key)))
  );
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [pendingBulk, setPendingBulk] = useState<DataTableBulkAction<T> | null>(null);

  const visibleColumns = useMemo(
    () => columns.filter((c) => !hiddenKeys.has(String(c.key))),
    [columns, hiddenKeys]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q || !searchFilter) return data;
    return data.filter((row) => searchFilter(row, q));
  }, [data, query, searchFilter]);

  const sorted = useMemo(() => {
    if (!sortKey) return filtered;
    const col = columns.find((c) => String(c.key) === sortKey);
    if (!col) return filtered;
    return [...filtered].sort((a, b) => {
      const av = col.sortValue ? col.sortValue(a) : (a as Record<string, unknown>)[sortKey];
      const bv = col.sortValue ? col.sortValue(b) : (b as Record<string, unknown>)[sortKey];
      const cmp =
        typeof av === "number" && typeof bv === "number"
          ? av - bv
          : String(av ?? "").localeCompare(String(bv ?? ""));
      return sortDir === "asc" ? cmp : -cmp;
    });
  }, [filtered, sortKey, sortDir, columns]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageRows = sorted.slice((safePage - 1) * pageSize, safePage * pageSize);

  const toggleSort = (key: string) => {
    if (sortKey === key) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setSortKey(key);
      setSortDir("asc");
    }
    setPage(1);
  };

  const toggleCol = (key: string) => {
    setHiddenKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else if (visibleColumns.length > 1) next.add(key);
      return next;
    });
  };

  const handleExport = () => {
    if (!canExport || sorted.length === 0) return;
    const header = visibleColumns.map((c) => escapeCsv(c.header)).join(",");
    const body = sorted.map((row) =>
      visibleColumns
        .map((c) => {
          const val = c.exportValue
            ? c.exportValue(row)
            : (row as Record<string, unknown>)[String(c.key)];
          return escapeCsv(typeof val === "number" ? val : String(val ?? ""));
        })
        .join(",")
    );
    const csv = [header, ...body].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = exportFilename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const hasBulk = Boolean(bulkActions && bulkActions.length > 0);
  const allPageSelected =
    pageRows.length > 0 && pageRows.every((r) => selectedIds.has(r.id));

  const toggleSelectAllPage = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allPageSelected) pageRows.forEach((r) => next.delete(r.id));
      else pageRows.forEach((r) => next.add(r.id));
      return next;
    });
  };

  const selectedRows = sorted.filter((r) => selectedIds.has(r.id));

  return (
    <div className="bg-mineral-surface dark:bg-basalt-900 border border-mineral-border dark:border-basalt-700 overflow-hidden">
      {/* Toolbar */}
      <div className="px-4 py-3 border-b border-mineral-border dark:border-basalt-700 flex flex-wrap items-center justify-between gap-3 bg-mineral-deep/60 dark:bg-basalt-950">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-0">
          {searchFilter && (
            <div className="relative flex-1 min-w-[180px] max-w-xs">
              <Search className="w-3.5 h-3.5 text-slag absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
                aria-label={searchPlaceholder}
                placeholder={searchPlaceholder}
                className="w-full h-8 pl-8 pr-3 bg-mineral-surface dark:bg-basalt-900 border border-mineral-border-strong dark:border-basalt-700 rounded-sm text-xs text-basalt dark:text-mineral placeholder:text-slag-light focus:outline-none focus:border-basalt"
              />
            </div>
          )}
          {filterSlot}
        </div>

        <div className="flex items-center gap-2 relative">
          <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-slag">
            {sorted.length} row{sorted.length === 1 ? "" : "s"}
          </span>

          <button
            type="button"
            onClick={() => setColMenuOpen((v) => !v)}
            aria-label="Toggle table columns"
            className="h-8 px-2.5 border border-mineral-border-strong dark:border-basalt-700 bg-mineral-surface dark:bg-basalt-900 text-basalt dark:text-mineral rounded-sm text-[11px] font-medium inline-flex items-center gap-1 hover:border-basalt"
          >
            <Columns3 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Columns</span>
          </button>

          {colMenuOpen && (
            <div className="absolute right-0 top-9 z-20 w-48 bg-mineral-surface dark:bg-basalt-900 border border-basalt dark:border-basalt-600 p-2 space-y-1">
              {columns.map((c) => {
                const k = String(c.key);
                const checked = !hiddenKeys.has(k);
                return (
                  <label key={k} className="flex items-center gap-2 px-2 py-1 text-xs cursor-pointer hover:bg-mineral dark:hover:bg-basalt-800">
                    <input type="checkbox" checked={checked} onChange={() => toggleCol(k)} />
                    <span>{c.header}</span>
                  </label>
                );
              })}
            </div>
          )}

          {canExport && (
            <button
              type="button"
              disabled={sorted.length === 0}
              onClick={handleExport}
              className="h-8 px-2.5 border border-mineral-border-strong dark:border-basalt-700 bg-mineral-surface dark:bg-basalt-900 text-pine dark:text-[#CBE0D5] rounded-sm text-[11px] font-semibold inline-flex items-center gap-1 hover:border-pine disabled:opacity-40"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">CSV</span>
            </button>
          )}
        </div>
      </div>

      {/* Bulk Action Selection Bar */}
      {hasBulk && selectedRows.length > 0 && (
        <div className="px-4 py-2 bg-pine-soft dark:bg-pine/30 border-b border-pine/30 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-mono text-[11px] font-semibold text-pine-dark dark:text-[#CBE0D5]">
            {selectedRows.length} selected
          </span>
          <div className="flex items-center gap-2">
            {bulkActions!.map((act) => (
              <Button key={act.label} size="sm" variant="outline" onClick={() => setPendingBulk(act)}>
                {act.label}
              </Button>
            ))}
            <button
              type="button"
              onClick={() => setSelectedIds(new Set())}
              className="font-mono text-[10px] uppercase text-slag hover:text-basalt px-2"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {/* Explicit Bulk Confirmation Bar */}
      {pendingBulk && (
        <div className="px-4 py-3 bg-[#F6EFE1] dark:bg-[#3A2D15] border-b border-[#C9A86A] flex flex-wrap items-center justify-between gap-3 text-xs text-[#6B4A14] dark:text-[#EED3A1]">
          <span className="inline-flex items-center gap-2 font-medium">
            <AlertTriangle className="w-4 h-4 flex-shrink-0" />
            <span>{pendingBulk.confirmMessage} ({selectedRows.length} rows)</span>
          </span>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="danger"
              onClick={async () => {
                await pendingBulk.onConfirm(selectedRows);
                setSelectedIds(new Set());
                setPendingBulk(null);
              }}
            >
              Confirm
            </Button>
            <Button size="sm" variant="outline" onClick={() => setPendingBulk(null)}>
              Cancel
            </Button>
          </div>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-mineral dark:bg-basalt-950 border-b border-mineral-border-strong dark:border-basalt-700">
              {hasBulk && (
                <th className="w-10 px-4 py-2.5">
                  <input
                    type="checkbox"
                    checked={allPageSelected}
                    onChange={toggleSelectAllPage}
                    aria-label="Select all rows on page"
                  />
                </th>
              )}
              {visibleColumns.map((col) => {
                const colKey = String(col.key);
                return (
                  <th
                    key={colKey}
                    className={cn(
                      "px-4 py-2.5 font-mono text-[10px] font-semibold uppercase tracking-[0.09em] text-slag dark:text-mineral/65 whitespace-nowrap",
                      col.align === "right" && "text-right",
                      col.align === "center" && "text-center"
                    )}
                  >
                    {col.sortable ? (
                      <button
                        type="button"
                        onClick={() => toggleSort(colKey)}
                        className="inline-flex items-center gap-1 hover:text-basalt dark:hover:text-mineral-surface"
                      >
                        <span>{col.header}</span>
                        <ArrowUpDown className="w-3 h-3" />
                      </button>
                    ) : (
                      col.header
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-mineral-border dark:divide-basalt-700 text-xs">
            {loading ? (
              <tr>
                <td colSpan={visibleColumns.length + (hasBulk ? 1 : 0)} className="px-4 py-10 text-center font-mono text-slag">
                  Loading records…
                </td>
              </tr>
            ) : pageRows.length === 0 ? (
              <tr>
                <td colSpan={visibleColumns.length + (hasBulk ? 1 : 0)} className="px-6 py-10 text-center">
                  <p className="font-heading text-base font-bold uppercase text-basalt dark:text-mineral">
                    {emptyTitle}
                  </p>
                  <p className="text-xs text-slag dark:text-mineral/65 mt-1 max-w-md mx-auto">
                    {emptyMessage}
                  </p>
                  {emptyAction && <div className="mt-3">{emptyAction}</div>}
                </td>
              </tr>
            ) : (
              pageRows.map((row) => (
                <tr
                  key={row.id}
                  className="hover:bg-mineral dark:hover:bg-basalt-800/70 transition-colors"
                >
                  {hasBulk && (
                    <td className="px-4 py-2.5">
                      <input
                        type="checkbox"
                        checked={selectedIds.has(row.id)}
                        onChange={() =>
                          setSelectedIds((prev) => {
                            const next = new Set(prev);
                            if (next.has(row.id)) next.delete(row.id);
                            else next.add(row.id);
                            return next;
                          })
                        }
                        aria-label={`Select row ${row.id}`}
                      />
                    </td>
                  )}
                  {visibleColumns.map((col) => (
                    <td
                      key={String(col.key)}
                      className={cn(
                        "px-4 py-2.5 text-basalt dark:text-mineral/90",
                        col.mono && "font-mono tabular-nums",
                        col.align === "right" && "text-right",
                        col.align === "center" && "text-center"
                      )}
                    >
                      {col.render(row)}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="px-4 py-2.5 border-t border-mineral-border dark:border-basalt-700 bg-mineral-deep/40 dark:bg-basalt-950 flex items-center justify-between font-mono text-[11px] text-slag">
          <span>
            Page {safePage} / {totalPages}
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              aria-label="Previous page"
              className="h-7 w-7 inline-flex items-center justify-center rounded-sm border border-mineral-border-strong dark:border-basalt-700 disabled:opacity-40 hover:border-basalt"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              aria-label="Next page"
              className="h-7 w-7 inline-flex items-center justify-center rounded-sm border border-mineral-border-strong dark:border-basalt-700 disabled:opacity-40 hover:border-basalt"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
