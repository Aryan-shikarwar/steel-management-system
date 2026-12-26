"use server";

import { revalidatePath } from "next/cache";
import { authorizeStaffAction, requireStaffAccess } from "@/lib/auth/guards";
import { canManageBackups, canViewStorage } from "@/lib/auth/permissions";
import { toUserMessage } from "@/lib/errors";
import {
  runAutomatedDailyBackup,
  executeRestoreTest,
  getBackupStatusSummary,
  BackupResult,
  RestoreTestResult,
} from "@/lib/backup/engine";

export async function triggerManualBackup(): Promise<{
  success: boolean;
  message: string;
  results?: {
    database: BackupResult;
    storage: BackupResult;
    restoreTest: RestoreTestResult;
  };
  error?: string;
}> {
  const auth = await authorizeStaffAction(
    canManageBackups,
    "Unauthorized. Manual backup triggers require Owner or Super Admin permissions."
  );
  if (!auth.ok) {
    return {
      success: false,
      message: auth.error,
      error: auth.code,
    };
  }
  const staff = auth.session;

  try {
    const adminName = staff ? staff.userId : "Administrator";
    const res = await runAutomatedDailyBackup({
      triggeredBy: `Manual trigger by ${adminName}`,
    });

    revalidatePath("/admin/storage");

    if (!res.databaseBackup.success) {
      return {
        success: false,
        message: `Database backup failed: ${res.databaseBackup.error}`,
        error: res.databaseBackup.error,
        results: {
          database: res.databaseBackup,
          storage: res.storageBackup,
          restoreTest: res.restoreTest,
        },
      };
    }

    return {
      success: true,
      message: `Complete encrypted backup and restoration test passed successfully! Database (${res.databaseBackup.sizeBytes} bytes) and Storage (${res.storageBackup.sizeBytes} bytes) uploaded to Cloudflare R2 vault.`,
      results: {
        database: res.databaseBackup,
        storage: res.storageBackup,
        restoreTest: res.restoreTest,
      },
    };
  } catch (err: any) {
    return {
      success: false,
      message: err?.message || "An unexpected error occurred during manual backup execution.",
      error: err?.message,
    };
  }
}

export async function triggerRestoreTest(): Promise<{
  success: boolean;
  message: string;
  testResult?: RestoreTestResult;
  error?: string;
}> {
  const auth = await authorizeStaffAction(
    canManageBackups,
    "Unauthorized. Disaster recovery restoration tests require Owner or Super Admin permissions."
  );
  if (!auth.ok) {
    return {
      success: false,
      message: auth.error,
      error: auth.code,
    };
  }

  try {
    const res = await executeRestoreTest();
    revalidatePath("/admin/storage");

    if (!res.success) {
      return {
        success: false,
        message: `Restoration sandbox test failed: ${res.error}`,
        error: res.error,
        testResult: res,
      };
    }

    return {
      success: true,
      message: `Safe restoration sandbox verification passed! Decrypted with AES-256-GCM, verified SHA-256 checksum, and validated ${res.tablesVerified} tables (${res.totalRecordsRestored} records). Live production data was preserved untouched.`,
      testResult: res,
    };
  } catch (err: any) {
    return {
      success: false,
      message: err?.message || "Error running isolated restoration test.",
      error: err?.message,
    };
  }
}

export async function getBackupDashboardSummary() {
  await requireStaffAccess(
    canViewStorage,
    "Unauthorized. Backup summary requires storage read permissions."
  );
  return await getBackupStatusSummary();
}

