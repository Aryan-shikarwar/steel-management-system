"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { authorizeStaffAction, requireStaffAccess } from "@/lib/auth/guards";
import { canManageStorage, canViewStorage } from "@/lib/auth/permissions";
import { validateStorageFilePath } from "@/lib/validations/schemas";

export interface StorageOverviewData {
  // Database Storage
  databaseUsedBytes: number | null;
  databaseLimitBytes: number;
  databaseUsedPercent: number | null;
  databaseStatus: "healthy" | "increasing" | "warning" | "critical" | "unavailable";
  databaseStatusText: string;

  // File Storage
  fileUsedBytes: number | null;
  fileLimitBytes: number;
  fileUsedPercent: number | null;
  fileStatus: "healthy" | "increasing" | "warning" | "critical" | "unavailable";
  fileStatusText: string;

  // Backup Status
  latestDatabaseBackupAt: string | null;
  latestFileBackupAt: string | null;
  backupConfigured: boolean;
  backupStatusText: string;
  backupDestination: string;

  // Metadata
  isConfigured: boolean;
  errorMessage?: string;
}

export interface StorageFileItem {
  id: string;
  name: string;
  bucket: string;
  path: string;
  sizeBytes: number;
  mimeType: string;
  createdAt: string;
  publicUrl: string;
  isReferenced: boolean;
  referencedBy?: string;
}

export interface StorageScanResult {
  totalFilesCount: number;
  totalSizeBytes: number;
  referencedFilesCount: number;
  unreferencedFilesCount: number;
  recoverableSizeBytes: number;
  files: StorageFileItem[];
}

export interface SettledInvoiceRecord {
  id: string;
  invoice_number: string;
  customer_name: string;
  customer_phone: string;
  issue_date: string;
  total_amount: number;
  paid_amount: number;
  payment_completion_date: string;
  status: "paid";
}

export interface RemainingInvoiceRecord {
  id: string;
  invoice_number: string;
  customer_name: string;
  customer_phone: string;
  issue_date: string;
  due_date: string;
  total_amount: number;
  paid_amount: number;
  balance_amount: number;
  days_overdue: number;
  is_overdue_30_days: boolean;
  status: "draft" | "issued" | "partially_paid" | "overdue";
}

// Default allocations for Supabase Free/Standard Tier unless configured
const DEFAULT_DB_LIMIT_BYTES = 500 * 1024 * 1024; // 500 MB
const DEFAULT_FILE_LIMIT_BYTES = 1024 * 1024 * 1024; // 1 GB (1,024 MB)

function getHealthLevel(percent: number | null): {
  status: "healthy" | "increasing" | "warning" | "critical" | "unavailable";
  text: string;
} {
  if (percent === null) {
    return {
      status: "unavailable",
      text: "Usage information requires configuration or database connection.",
    };
  }
  if (percent < 70) {
    return { status: "healthy", text: "Healthy — storage utilization within safe limits." };
  }
  if (percent < 85) {
    return {
      status: "increasing",
      text: "Storage usage is increasing (70–84%). Monitor growth or archive old files.",
    };
  }
  if (percent < 95) {
    return {
      status: "warning",
      text: "Storage warning (85–94%). Action recommended: review unused images.",
    };
  }
  return {
    status: "critical",
    text: "Critical storage warning (≥95%). Imminent quota limit! Technical administrator alerted.",
  };
}

export async function getStorageOverview(): Promise<StorageOverviewData> {
  await requireStaffAccess(
    canViewStorage,
    "Unauthorized. Storage overview requires Auditor, Accountant, Manager, Owner, or Super Admin permissions."
  );
  const configured = isSupabaseConfigured();

  if (!configured) {
    return {
      databaseUsedBytes: null,
      databaseLimitBytes: DEFAULT_DB_LIMIT_BYTES,
      databaseUsedPercent: null,
      databaseStatus: "unavailable",
      databaseStatusText: "Usage unavailable — Supabase PostgreSQL connection required.",
      fileUsedBytes: null,
      fileLimitBytes: DEFAULT_FILE_LIMIT_BYTES,
      fileUsedPercent: null,
      fileStatus: "unavailable",
      fileStatusText: "Usage unavailable — Supabase Storage connection required.",
      latestDatabaseBackupAt: null,
      latestFileBackupAt: null,
      backupConfigured: false,
      backupStatusText: "Backup Destination Not Configured",
      backupDestination: "External Backup Target Required",
      isConfigured: false,
    };
  }

  try {
    const adminClient = createAdminClient();

    // 1. Measure PostgreSQL Database Storage Size
    let dbUsedBytes: number | null = null;
    try {
      const { data: dbSize, error: dbErr } = await adminClient.rpc("get_database_size");
      if (!dbErr && typeof dbSize === "number" && dbSize > 0) {
        dbUsedBytes = dbSize;
      } else {
        // Fallback: estimate from table sizes
        const { data: tableSizes } = await adminClient.rpc("get_table_sizes");
        if (tableSizes && Array.isArray(tableSizes)) {
          dbUsedBytes = tableSizes.reduce((sum, t) => sum + Number(t.size_bytes || 0), 0);
        }
      }
    } catch (e) {
      dbUsedBytes = null;
    }

    const dbLimit = process.env.DATABASE_STORAGE_LIMIT_MB
      ? Number(process.env.DATABASE_STORAGE_LIMIT_MB) * 1024 * 1024
      : DEFAULT_DB_LIMIT_BYTES;

    const dbPercent = dbUsedBytes !== null ? Math.round((dbUsedBytes / dbLimit) * 100 * 10) / 10 : null;
    const dbHealth = getHealthLevel(dbPercent);

    // 2. Measure Supabase Storage File Size
    let fileUsedBytes: number | null = null;
    try {
      const { data: files, error: listErr } = await adminClient.storage
        .from("product-images")
        .list("products", { limit: 1000 });

      if (!listErr && files) {
        fileUsedBytes = files.reduce((acc, f) => {
          const size = f.metadata?.size || (f as any).size || 0;
          return acc + Number(size);
        }, 0);
      } else {
        fileUsedBytes = 0;
      }
    } catch (e) {
      fileUsedBytes = null;
    }

    const fileLimit = process.env.FILE_STORAGE_LIMIT_MB
      ? Number(process.env.FILE_STORAGE_LIMIT_MB) * 1024 * 1024
      : DEFAULT_FILE_LIMIT_BYTES;

    const filePercent = fileUsedBytes !== null ? Math.round((fileUsedBytes / fileLimit) * 100 * 10) / 10 : null;
    const fileHealth = getHealthLevel(filePercent);

    // 3. Inspect Backup Status from backup_logs
    let latestDbBackup: string | null = null;
    let latestFileBackup: string | null = null;
    let backupConfigured = false;
    let backupDest = "Supabase Managed WAL-G / PITR";

    try {
      const { data: backupLogs } = await adminClient
        .from("backup_logs")
        .select("*")
        .eq("status", "completed")
        .order("completed_at", { ascending: false })
        .limit(10);

      if (backupLogs && backupLogs.length > 0) {
        const dbLog = backupLogs.find((b) => b.backup_type === "database");
        const fileLog = backupLogs.find((b) => b.backup_type === "storage");
        if (dbLog) latestDbBackup = dbLog.completed_at;
        if (fileLog) latestFileBackup = fileLog.completed_at;
        backupConfigured = true;
        backupDest = dbLog?.destination || backupDest;
      }
    } catch (e) {
      // Non-blocking
    }

    return {
      databaseUsedBytes: dbUsedBytes,
      databaseLimitBytes: dbLimit,
      databaseUsedPercent: dbPercent,
      databaseStatus: dbHealth.status,
      databaseStatusText: dbHealth.text,
      fileUsedBytes: fileUsedBytes,
      fileLimitBytes: fileLimit,
      fileUsedPercent: filePercent,
      fileStatus: fileHealth.status,
      fileStatusText: fileHealth.text,
      latestDatabaseBackupAt: latestDbBackup,
      latestFileBackupAt: latestFileBackup,
      backupConfigured,
      backupStatusText: backupConfigured
        ? "Active Daily Backup Strategy"
        : "Backup Destination Not Configured (Setup Required)",
      backupDestination: backupDest,
      isConfigured: true,
    };
  } catch (err: any) {
    return {
      databaseUsedBytes: null,
      databaseLimitBytes: DEFAULT_DB_LIMIT_BYTES,
      databaseUsedPercent: null,
      databaseStatus: "unavailable",
      databaseStatusText: "Usage unavailable due to error: " + (err?.message || "Unknown error"),
      fileUsedBytes: null,
      fileLimitBytes: DEFAULT_FILE_LIMIT_BYTES,
      fileUsedPercent: null,
      fileStatus: "unavailable",
      fileStatusText: "Usage unavailable",
      latestDatabaseBackupAt: null,
      latestFileBackupAt: null,
      backupConfigured: false,
      backupStatusText: "Backup Destination Not Configured",
      backupDestination: "External Target Required",
      isConfigured: false,
      errorMessage: err?.message,
    };
  }
}

export async function getFullySettledInvoices(options?: {
  search?: string;
  startDate?: string;
  endDate?: string;
}): Promise<SettledInvoiceRecord[]> {
  await requireStaffAccess(
    canViewStorage,
    "Unauthorized. Settled invoice archives require storage read permissions."
  );
  const configured = isSupabaseConfigured();

  if (!configured) {
    return [
      {
        id: "inv-2026-002",
        invoice_number: "INV-2026-002",
        customer_name: "Rajesh Mehta (Metro Infra)",
        customer_phone: "+91 90000 67890",
        issue_date: "2026-10-28",
        total_amount: 141600.0,
        paid_amount: 141600.0,
        payment_completion_date: "2026-10-31",
        status: "paid",
      },
    ];
  }

  try {
    const adminClient = createAdminClient();
    let query = adminClient
      .from("invoices")
      .select(`
        id,
        invoice_number,
        issue_date,
        total_amount,
        paid_amount,
        balance_amount,
        status,
        created_at,
        customers (name, phone, company_name)
      `)
      .lte("balance_amount", 0.01)
      .neq("status", "cancelled")
      .order("issue_date", { ascending: false });

    if (options?.search?.trim()) {
      query = query.ilike("invoice_number", `%${options.search.trim()}%`);
    }

    if (options?.startDate) {
      query = query.gte("issue_date", options.startDate);
    }

    if (options?.endDate) {
      query = query.lte("issue_date", options.endDate);
    }

    const { data: invData, error } = await query;
    if (error || !invData) return [];

    // Fetch payments to identify payment completion dates
    const invoiceIds = invData.map((i) => i.id);
    const { data: payments } = await adminClient
      .from("payments")
      .select("invoice_id, payment_date")
      .in("invoice_id", invoiceIds)
      .order("payment_date", { ascending: false });

    const completionDateMap = new Map<string, string>();
    if (payments) {
      for (const p of payments) {
        if (!completionDateMap.has(p.invoice_id)) {
          completionDateMap.set(p.invoice_id, p.payment_date);
        }
      }
    }

    return invData.map((inv: any) => {
      const cust = inv.customers as any;
      const customerName = cust?.company_name
        ? `${cust.name} (${cust.company_name})`
        : cust?.name || "Customer Account";

      return {
        id: inv.id,
        invoice_number: inv.invoice_number,
        customer_name: customerName,
        customer_phone: cust?.phone || "",
        issue_date: inv.issue_date,
        total_amount: Number(inv.total_amount || 0),
        paid_amount: Number(inv.paid_amount || 0),
        payment_completion_date: completionDateMap.get(inv.id) || inv.issue_date,
        status: "paid",
      };
    });
  } catch (err) {
    return [];
  }
}

export async function getRemainingInvoices(): Promise<RemainingInvoiceRecord[]> {
  await requireStaffAccess(
    canViewStorage,
    "Unauthorized. Remaining invoice archives require storage read permissions."
  );
  const configured = isSupabaseConfigured();

  if (!configured) {
    return [
      {
        id: "inv-2026-001",
        invoice_number: "INV-2026-001",
        customer_name: "Vikram Sharma (Alpha Fabricators)",
        customer_phone: "+91 90000 12345",
        issue_date: "2026-10-01",
        due_date: "2026-10-15",
        total_amount: 55460.0,
        paid_amount: 0,
        balance_amount: 55460.0,
        days_overdue: 18,
        is_overdue_30_days: false,
        status: "issued",
      },
      {
        id: "inv-2026-004",
        invoice_number: "INV-2026-004",
        customer_name: "Kiran Verma (Precision Engineering)",
        customer_phone: "+91 90000 98765",
        issue_date: "2026-09-10",
        due_date: "2026-09-25",
        total_amount: 88500.0,
        paid_amount: 30000.0,
        balance_amount: 58500.0,
        days_overdue: 38,
        is_overdue_30_days: true,
        status: "partially_paid",
      },
    ];
  }

  try {
    const adminClient = createAdminClient();
    const { data: invData, error } = await adminClient
      .from("invoices")
      .select(`
        id,
        invoice_number,
        issue_date,
        due_date,
        total_amount,
        paid_amount,
        balance_amount,
        status,
        customers (name, phone, company_name)
      `)
      .gt("balance_amount", 0.01)
      .neq("status", "cancelled")
      .order("due_date", { ascending: true });

    if (error || !invData) return [];

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return invData.map((inv: any) => {
      const cust = inv.customers as any;
      const customerName = cust?.company_name
        ? `${cust.name} (${cust.company_name})`
        : cust?.name || "Customer Account";

      const due = new Date(inv.due_date);
      due.setHours(0, 0, 0, 0);
      const diffTime = today.getTime() - due.getTime();
      const daysOverdue = Math.max(0, Math.floor(diffTime / (1000 * 60 * 60 * 24)));
      const isOverdue30Days = daysOverdue >= 30;

      return {
        id: inv.id,
        invoice_number: inv.invoice_number,
        customer_name: customerName,
        customer_phone: cust?.phone || "",
        issue_date: inv.issue_date,
        due_date: inv.due_date,
        total_amount: Number(inv.total_amount || 0),
        paid_amount: Number(inv.paid_amount || 0),
        balance_amount: Number(inv.balance_amount || 0),
        days_overdue: daysOverdue,
        is_overdue_30_days: isOverdue30Days,
        status: inv.status,
      };
    });
  } catch (err) {
    return [];
  }
}

export async function scanStorageFiles(): Promise<StorageScanResult> {
  await requireStaffAccess(
    canViewStorage,
    "Unauthorized. Storage scanning requires storage read permissions."
  );
  const configured = isSupabaseConfigured();

  if (!configured) {
    return {
      totalFilesCount: 4,
      totalSizeBytes: 3450000,
      referencedFilesCount: 2,
      unreferencedFilesCount: 2,
      recoverableSizeBytes: 1850000,
      files: [
        {
          id: "f-1",
          name: "ms-equal-angle-profile.jpg",
          bucket: "product-images",
          path: "products/ms-equal-angle-profile.jpg",
          sizeBytes: 850000,
          mimeType: "image/jpeg",
          createdAt: "2026-10-25T10:00:00Z",
          publicUrl: "/products/angle.jpg",
          isReferenced: true,
          referencedBy: "Product: MS Equal Angle 50x50x6",
        },
        {
          id: "f-2",
          name: "cr-pipe-bundle.png",
          bucket: "product-images",
          path: "products/cr-pipe-bundle.png",
          sizeBytes: 750000,
          mimeType: "image/png",
          createdAt: "2026-10-26T14:30:00Z",
          publicUrl: "/products/pipe.png",
          isReferenced: true,
          referencedBy: "Product: CR Square Hollow Pipe",
        },
        {
          id: "f-3",
          name: "temp-upload-draft-test-1.jpg",
          bucket: "product-images",
          path: "products/temp-upload-draft-test-1.jpg",
          sizeBytes: 950000,
          mimeType: "image/jpeg",
          createdAt: "2026-10-15T09:15:00Z",
          publicUrl: "/products/temp1.jpg",
          isReferenced: false,
        },
        {
          id: "f-4",
          name: "duplicate-coil-scan-obsolete.jpg",
          bucket: "product-images",
          path: "products/duplicate-coil-scan-obsolete.jpg",
          sizeBytes: 900000,
          mimeType: "image/jpeg",
          createdAt: "2026-10-18T16:45:00Z",
          publicUrl: "/products/temp2.jpg",
          isReferenced: false,
        },
      ],
    };
  }

  try {
    const adminClient = createAdminClient();

    // 1. Fetch all files from product-images bucket
    const { data: rawFiles, error: listErr } = await adminClient.storage
      .from("product-images")
      .list("products", { limit: 1000, sortBy: { column: "created_at", order: "desc" } });

    if (listErr || !rawFiles) {
      return {
        totalFilesCount: 0,
        totalSizeBytes: 0,
        referencedFilesCount: 0,
        unreferencedFilesCount: 0,
        recoverableSizeBytes: 0,
        files: [],
      };
    }

    // 2. Query all referenced image URLs from products and categories
    const [{ data: products }, { data: categories }] = await Promise.all([
      adminClient.from("products").select("id, name, image_url"),
      adminClient.from("product_categories").select("id, name, image_url"),
    ]);

    const referenceMap = new Map<string, string>();

    (products || []).forEach((p) => {
      if (p.image_url) {
        // extract filename from URL or path
        const filename = p.image_url.split("/").pop();
        if (filename) referenceMap.set(filename, `Product: ${p.name}`);
        referenceMap.set(p.image_url, `Product: ${p.name}`);
      }
    });

    (categories || []).forEach((c) => {
      if (c.image_url) {
        const filename = c.image_url.split("/").pop();
        if (filename) referenceMap.set(filename, `Category: ${c.name}`);
        referenceMap.set(c.image_url, `Category: ${c.name}`);
      }
    });

    // 3. Process each storage object
    const fileItems: StorageFileItem[] = rawFiles
      .filter((f) => f.name && !f.name.startsWith("."))
      .map((f) => {
        const fullPath = `products/${f.name}`;
        const refName = referenceMap.get(f.name) || referenceMap.get(fullPath);
        const { data: pubData } = adminClient.storage.from("product-images").getPublicUrl(fullPath);
        const size = Number(f.metadata?.size || (f as any).size || 0);

        return {
          id: f.id || f.name,
          name: f.name,
          bucket: "product-images",
          path: fullPath,
          sizeBytes: size,
          mimeType: f.metadata?.mimetype || "image/jpeg",
          createdAt: f.created_at || new Date().toISOString(),
          publicUrl: pubData.publicUrl,
          isReferenced: Boolean(refName),
          referencedBy: refName || undefined,
        };
      });

    const unreferenced = fileItems.filter((f) => !f.isReferenced);
    const recoverableBytes = unreferenced.reduce((acc, f) => acc + f.sizeBytes, 0);
    const totalBytes = fileItems.reduce((acc, f) => acc + f.sizeBytes, 0);

    return {
      totalFilesCount: fileItems.length,
      totalSizeBytes: totalBytes,
      referencedFilesCount: fileItems.length - unreferenced.length,
      unreferencedFilesCount: unreferenced.length,
      recoverableSizeBytes: recoverableBytes,
      files: fileItems,
    };
  } catch (err) {
    return {
      totalFilesCount: 0,
      totalSizeBytes: 0,
      referencedFilesCount: 0,
      unreferencedFilesCount: 0,
      recoverableSizeBytes: 0,
      files: [],
    };
  }
}

export async function cleanUnreferencedFiles(filePaths: string[]): Promise<{
  success: boolean;
  deletedCount: number;
  recoveredBytes: number;
  error?: string;
}> {
  const auth = await authorizeStaffAction(
    canManageStorage,
    "Unauthorized. Safe storage cleanup requires Owner or Super Admin permissions."
  );
  if (!auth.ok) {
    return {
      success: false,
      deletedCount: 0,
      recoveredBytes: 0,
      error: auth.error,
    };
  }
  const staff = auth.session;

  if (!Array.isArray(filePaths) || filePaths.length === 0) {
    return { success: false, deletedCount: 0, recoveredBytes: 0, error: "No files specified for cleanup." };
  }

  const sanitizedPaths: string[] = [];
  for (const rawPath of filePaths) {
    const valid = validateStorageFilePath(rawPath);
    if (!valid) {
      return {
        success: false,
        deletedCount: 0,
        recoveredBytes: 0,
        error: `Invalid storage object path rejected: ${String(rawPath).slice(0, 80)}`,
      };
    }
    sanitizedPaths.push(valid);
  }

  const configured = auth.isConfigured;

  if (!configured) {
    return {
      success: true,
      deletedCount: sanitizedPaths.length,
      recoveredBytes: sanitizedPaths.length * 900000,
    };
  }

  try {
    const adminClient = createAdminClient();

    // STRICT SERVER-SIDE DOUBLE CHECK:
    // Query database immediately before deletion to guarantee zero files are currently in use
    const [{ data: products }, { data: categories }] = await Promise.all([
      adminClient.from("products").select("name, image_url"),
      adminClient.from("product_categories").select("name, image_url"),
    ]);

    const activeRefs = new Set<string>();
    const collectRef = (url: string | null) => {
      if (!url) return;
      activeRefs.add(url);
      const marker = "/product-images/";
      const idx = url.indexOf(marker);
      if (idx !== -1) {
        activeRefs.add(url.slice(idx + marker.length).split("?")[0]);
      }
    };
    (products || []).forEach((p) => collectRef(p.image_url));
    (categories || []).forEach((c) => collectRef(c.image_url));

    const verifiedPathsToDelete: string[] = [];
    for (const p of sanitizedPaths) {
      if (activeRefs.has(p)) {
        console.warn(`[STORAGE SAFETY] Prevented deletion of referenced active image: ${p}`);
        continue;
      }
      verifiedPathsToDelete.push(p);
    }

    if (verifiedPathsToDelete.length === 0) {
      return {
        success: false,
        deletedCount: 0,
        recoveredBytes: 0,
        error: "All selected files are currently referenced by active product or category records. Deletion cancelled for safety.",
      };
    }

    // Measure size of files being deleted for audit log
    const { data: bucketFiles } = await adminClient.storage.from("product-images").list("products", { limit: 1000 });
    let recoveredBytes = 0;
    if (bucketFiles) {
      for (const p of verifiedPathsToDelete) {
        const fname = p.split("/").pop();
        const found = bucketFiles.find((f) => f.name === fname);
        if (found) {
          recoveredBytes += Number(found.metadata?.size || (found as any).size || 0);
        }
      }
    }

    // Execute deletion via Supabase Storage API
    const { error: delErr } = await adminClient.storage
      .from("product-images")
      .remove(verifiedPathsToDelete);

    if (delErr) {
      return {
        success: false,
        deletedCount: 0,
        recoveredBytes: 0,
        error: `Supabase Storage deletion failed: ${delErr.message}`,
      };
    }

    // Record audit log for every deletion
    try {
      await adminClient.from("audit_logs").insert({
        user_id: staff?.userId || null,
        action: "SAFE_STORAGE_CLEANUP",
        entity_type: "storage.objects",
        details: {
          bucket: "product-images",
          files_deleted: verifiedPathsToDelete,
          deleted_count: verifiedPathsToDelete.length,
          recovered_bytes: recoveredBytes,
          reason: "SAFE_FILE_CLEANUP_UNREFERENCED",
          cleaned_at: new Date().toISOString(),
        },
      });
    } catch (e) {
      // Non-blocking audit log
    }

    revalidatePath("/admin/storage");
    return {
      success: true,
      deletedCount: verifiedPathsToDelete.length,
      recoveredBytes,
    };
  } catch (err: any) {
    return {
      success: false,
      deletedCount: 0,
      recoveredBytes: 0,
      error: err?.message || "An unexpected error occurred during storage cleanup.",
    };
  }
}

export async function getWarehousesAndBins() {
  await requireStaffAccess(canViewStorage, "Unauthorized. Storage read permission required.");
  if (!isSupabaseConfigured()) {
    return { warehouses: [], bins: [], isConfigured: false };
  }
  try {
    const adminClient = createAdminClient();
    const [{ data: warehouses, error: wErr }, { data: bins }] = await Promise.all([
      adminClient.from("stock_locations").select("*").order("code", { ascending: true }),
      (adminClient as any).from("stock_storage_bins").select("*").order("bin_code", { ascending: true }),
    ]);
    if (wErr) throw wErr;
    return { warehouses: warehouses || [], bins: bins || [], isConfigured: true };
  } catch (err) {
    return {
      warehouses: [],
      bins: [],
      isConfigured: true,
      error: err instanceof Error ? err.message : "Failed to load warehouses.",
    };
  }
}

export async function createWarehouse(input: {
  code: string;
  name: string;
  locationType: string;
  description?: string;
}) {
  const auth = await authorizeStaffAction(
    canManageStorage,
    "Unauthorized. Owner or Super Admin permission is required to create warehouses."
  );
  if (!auth.ok) return { success: false, error: auth.error };
  if (!auth.isConfigured) return { success: false, error: "Supabase is not configured." };
  if (!input.code?.trim() || !input.name?.trim()) {
    return { success: false, error: "Warehouse code and name are required." };
  }
  try {
    const adminClient = createAdminClient();
    const { data, error } = await adminClient
      .from("stock_locations")
      .insert({
        code: input.code.trim().toUpperCase(),
        name: input.name.trim(),
        location_type: input.locationType || "indoor_warehouse",
        description: input.description?.trim() || null,
        is_active: true,
      })
      .select("id")
      .single();
    if (error) throw error;
    revalidatePath("/admin/storage");
    revalidatePath("/admin/inventory");
    return { success: true, warehouseId: data.id };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : "Failed to create warehouse." };
  }
}

export async function createStorageBin(input: {
  locationId: string;
  binCode: string;
  zoneName: string;
  binType: string;
  capacityTonnes?: number | null;
}) {
  const auth = await authorizeStaffAction(
    canManageStorage,
    "Unauthorized. Owner or Super Admin permission is required to create storage bins."
  );
  if (!auth.ok) return { success: false, error: auth.error };
  if (!auth.isConfigured) return { success: false, error: "Supabase is not configured." };
  if (!input.locationId || !input.binCode?.trim() || !input.zoneName?.trim()) {
    return { success: false, error: "Warehouse, bin code, and zone name are required." };
  }
  try {
    const adminClient = createAdminClient();
    const { data, error } = await (adminClient as any)
      .from("stock_storage_bins")
      .insert({
        location_id: input.locationId,
        bin_code: input.binCode.trim().toUpperCase(),
        zone_name: input.zoneName.trim(),
        bin_type: input.binType || "rack",
        capacity_tonnes: input.capacityTonnes ?? null,
        is_active: true,
      })
      .select("id")
      .single();
    if (error) throw error;
    revalidatePath("/admin/storage");
    return { success: true, binId: data.id };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : "Failed to create storage bin." };
  }
}

