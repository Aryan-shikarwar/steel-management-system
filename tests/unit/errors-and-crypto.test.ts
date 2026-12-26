import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { AppError, isPostgresError, toUserMessage } from "../../lib/errors.ts";
import {
  canCreateStockMovement,
  canManageBilling,
  canManageSettings,
  isOwnerOrAdmin,
} from "../../lib/auth/permissions.ts";
import {
  decryptBackupData,
  encryptBackupData,
  getDerivedEncryptionKey,
} from "../../lib/backup/crypto.ts";

describe("errors and role permissions", () => {
  it("maps AppError and Postgres error codes cleanly", () => {
    const appErr = new AppError("FORBIDDEN", "Nope");
    assert.equal(appErr.statusCode, 403);
    assert.equal(toUserMessage(appErr, "fallback"), "Nope");
    assert.equal(isPostgresError({ code: "23505" }, "23505"), true);
    assert.equal(toUserMessage({ code: "23505" }, "fallback"), "A record with the same unique identifier already exists.");
    assert.equal(toUserMessage({ code: "42501" }, "fallback"), "Permission denied for this operation.");
  });

  it("enforces hardened role matrix strictly", () => {
    assert.equal(isOwnerOrAdmin("super_admin"), true);
    assert.equal(isOwnerOrAdmin("owner"), true);
    assert.equal(isOwnerOrAdmin("admin"), false); // legacy admin maps to manager (least privilege)
    assert.equal(isOwnerOrAdmin("sales_staff"), false);
    assert.equal(canManageSettings("owner"), true);
    assert.equal(canManageSettings("manager"), false);
    assert.equal(canManageSettings("sales_staff"), false);
    assert.equal(canManageBilling("sales_staff"), true);
    assert.equal(canManageBilling("inventory_staff"), false);
    assert.equal(canCreateStockMovement("inventory_staff"), true);
    assert.equal(canCreateStockMovement("sales_staff"), false);
  });
});

describe("backup cryptography", () => {
  it("fails closed when BACKUP_ENCRYPTION_KEY is missing or too short", () => {
    const prev = process.env.BACKUP_ENCRYPTION_KEY;
    delete process.env.BACKUP_ENCRYPTION_KEY;
    try {
      assert.throws(() => getDerivedEncryptionKey(), /at least 32 characters/);
      assert.throws(() => getDerivedEncryptionKey("short-key"), /at least 32 characters/);
    } finally {
      if (prev !== undefined) process.env.BACKUP_ENCRYPTION_KEY = prev;
    }
  });

  it("round-trips AES-256-GCM encryption and rejects tampering", () => {
    const key = getDerivedEncryptionKey("0123456789abcdef0123456789abcdef-strong");
    const payload = Buffer.from(JSON.stringify({ table: "invoices", count: 42 }), "utf-8");
    const enc = encryptBackupData(payload, key);
    const dec = decryptBackupData(enc.cipherBuffer, enc.checksumSha256, key);
    assert.deepEqual(dec, payload);

    // Checksum mismatch rejected
    assert.throws(() => decryptBackupData(enc.cipherBuffer, "0".repeat(64), key), /integrity verification failed/);

    // Ciphertext tamper rejected by GCM auth tag
    const tampered = Buffer.from(enc.cipherBuffer);
    tampered[tampered.length - 1] ^= 0xff;
    assert.throws(() => decryptBackupData(tampered, enc.checksumSha256, key));
  });
});
