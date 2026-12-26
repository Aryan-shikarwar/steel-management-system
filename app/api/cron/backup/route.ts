// app/api/cron/backup/route.ts
import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { runAutomatedDailyBackup } from "@/lib/backup/engine";
import {
  RATE_LIMIT_POLICIES,
  checkDistributedRateLimit,
  extractClientIp,
} from "@/lib/security/rate-limit";
import { verifyReplayWindow } from "@/lib/security/http";

export const dynamic = "force-dynamic";
export const maxDuration = 300; // 5 minutes execution window for backups

function isValidBearerToken(authHeader: string | null, expectedSecret: string): boolean {
  if (!authHeader || !authHeader.startsWith("Bearer ")) return false;
  const providedDigest = crypto.createHash("sha256").update(authHeader, "utf-8").digest();
  const expectedDigest = crypto
    .createHash("sha256")
    .update(`Bearer ${expectedSecret}`, "utf-8")
    .digest();
  return crypto.timingSafeEqual(providedDigest, expectedDigest);
}

const NO_STORE_HEADERS = {
  "Cache-Control": "private, no-store, max-age=0, must-revalidate",
  "X-Content-Type-Options": "nosniff",
};

export async function GET(req: NextRequest) {
  return handleBackupExecution(req);
}

export async function POST(req: NextRequest) {
  return handleBackupExecution(req);
}

async function handleBackupExecution(req: NextRequest) {
  const clientIp = extractClientIp((name) => req.headers.get(name));
  const limit = await checkDistributedRateLimit(
    `cron:backup:${clientIp}`,
    RATE_LIMIT_POLICIES.CRON_BACKUP
  );
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many backup requests." },
      { status: 429, headers: { ...NO_STORE_HEADERS, "Retry-After": String(limit.retryAfterSeconds) } }
    );
  }

  // Fail closed when CRON_SECRET is missing, too weak in production, or bearer token does not match
  const authHeader = req.headers.get("authorization");
  const cronSecret = process.env.CRON_SECRET?.trim();
  const minLen = process.env.NODE_ENV === "production" ? 32 : 1;

  if (!cronSecret || cronSecret.length < minLen || !isValidBearerToken(authHeader, cronSecret)) {
    return NextResponse.json(
      { error: "Unauthorized. Valid CRON_SECRET bearer token required." },
      { status: 401, headers: NO_STORE_HEADERS }
    );
  }

  // Optional replay-window enforcement when caller supplies x-backup-timestamp
  const tsHeader = req.headers.get("x-backup-timestamp");
  if (tsHeader && !verifyReplayWindow(tsHeader)) {
    return NextResponse.json(
      { error: "Request timestamp outside acceptable replay window." },
      { status: 401, headers: NO_STORE_HEADERS }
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
      { status: isSuccess ? 200 : 500, headers: NO_STORE_HEADERS }
    );
  } catch (err) {
    console.error("Automated backup execution failed:", err);
    return NextResponse.json(
      {
        success: false,
        error: "Automated daily backup job failed.",
      },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}

