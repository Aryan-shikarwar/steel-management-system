// app/api/cron/backup/route.ts
import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { runAutomatedDailyBackup } from "@/lib/backup/engine";
import {
  RATE_LIMIT_POLICIES,
  checkRateLimit,
  extractClientIp,
} from "@/lib/security/rate-limit";
import { verifyReplayWindow } from "@/lib/security/http";

export const dynamic = "force-dynamic";
export const maxDuration = 300; // 5 minutes execution window for backups

function isValidBearerToken(authHeader: string | null, expectedSecret: string): boolean {
  if (!authHeader) return false;
  const expected = `Bearer ${expectedSecret}`;
  const providedBuf = Buffer.from(authHeader, "utf-8");
  const expectedBuf = Buffer.from(expected, "utf-8");
  if (providedBuf.length !== expectedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(providedBuf, expectedBuf);
}

export async function GET(req: NextRequest) {
  return handleBackupExecution(req);
}

export async function POST(req: NextRequest) {
  return handleBackupExecution(req);
}

async function handleBackupExecution(req: NextRequest) {
  const clientIp = extractClientIp((name) => req.headers.get(name));
  const limit = checkRateLimit(`cron:backup:${clientIp}`, RATE_LIMIT_POLICIES.CRON_BACKUP);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many backup requests." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } }
    );
  }

  // Fail closed when CRON_SECRET is missing or bearer token does not match
  const authHeader = req.headers.get("authorization");
  const cronSecret = process.env.CRON_SECRET?.trim();

  if (!cronSecret || !isValidBearerToken(authHeader, cronSecret)) {
    return NextResponse.json(
      { error: "Unauthorized. Valid CRON_SECRET bearer token required." },
      { status: 401 }
    );
  }

  // Optional replay-window enforcement when caller supplies x-backup-timestamp
  const tsHeader = req.headers.get("x-backup-timestamp");
  if (tsHeader && !verifyReplayWindow(tsHeader)) {
    return NextResponse.json(
      { error: "Request timestamp outside acceptable replay window." },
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
  } catch (err) {
    console.error("Automated backup execution failed:", err);
    return NextResponse.json(
      {
        success: false,
        error: "Automated daily backup job failed.",
      },
      { status: 500 }
    );
  }
}

