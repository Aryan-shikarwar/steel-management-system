// app/api/cron/backup/route.ts
import { NextRequest, NextResponse } from "next/server";
import { runAutomatedDailyBackup } from "@/lib/backup/engine";

export const dynamic = "force-dynamic";
export const maxDuration = 300; // 5 minutes execution window for backups

export async function GET(req: NextRequest) {
  return handleBackupExecution(req);
}

export async function POST(req: NextRequest) {
  return handleBackupExecution(req);
}

async function handleBackupExecution(req: NextRequest) {
  // Authorization check for cron scheduler
  const authHeader = req.headers.get("authorization");
  const cronSecret = process.env.CRON_SECRET;

  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json(
      { error: "Unauthorized. Valid CRON_SECRET bearer token required." },
      { status: 401 }
    );
  }

  try {
    const results = await runAutomatedDailyBackup({
      triggeredBy: "cron_scheduler_2am",
    });

    const isSuccess = results.databaseBackup.success && results.storageBackup.success;

    return NextResponse.json(
      {
        success: isSuccess,
        timestamp: new Date().toISOString(),
        database: {
          success: results.databaseBackup.success,
          sizeBytes: results.databaseBackup.sizeBytes,
          archive: results.databaseBackup.archiveKey,
          checksum: results.databaseBackup.checksumSha256,
        },
        storage: {
          success: results.storageBackup.success,
          sizeBytes: results.storageBackup.sizeBytes,
          archive: results.storageBackup.archiveKey,
        },
        restoreTest: {
          success: results.restoreTest.success,
          tablesVerified: results.restoreTest.tablesVerified,
          recordsVerified: results.restoreTest.totalRecordsRestored,
        },
      },
      { status: isSuccess ? 200 : 500 }
    );
  } catch (err: any) {
    return NextResponse.json(
      {
        success: false,
        error: err.message || "Automated daily backup job failed.",
      },
      { status: 500 }
    );
  }
}

