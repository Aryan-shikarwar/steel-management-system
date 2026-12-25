// lib/backup/crypto.ts
import crypto from "crypto";

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 12; // 96 bits for GCM
const AUTH_TAG_LENGTH = 16; // 128 bits
const DEFAULT_KEY_SALT = "steelcore-erp-backup-salt-v1";

/**
 * Derives a standard 256-bit cryptographic key from BACKUP_ENCRYPTION_KEY or a secure fallback.
 */
export function getDerivedEncryptionKey(userKey?: string): Buffer {
  const secret = userKey || process.env.BACKUP_ENCRYPTION_KEY;
  if (!secret || secret.trim().length < 32) {
    throw new Error(
      "BACKUP_ENCRYPTION_KEY must be configured and contain at least 32 characters."
    );
  }
  return crypto.scryptSync(secret.trim(), DEFAULT_KEY_SALT, 32);
}

export interface EncryptedPayload {
  cipherBuffer: Buffer;
  checksumSha256: string;
  ivHex: string;
  authTagHex: string;
  algorithm: string;
}

/**
 * Encrypts a Buffer or string using AES-256-GCM and computes its SHA-256 checksum.
 */
export function encryptBackupData(
  plainData: Buffer | string,
  key?: Buffer
): EncryptedPayload {
  const encryptionKey = key || getDerivedEncryptionKey();
  const dataBuffer = Buffer.isBuffer(plainData) ? plainData : Buffer.from(plainData, "utf-8");

  // Calculate SHA-256 checksum of original unencrypted payload
  const checksumSha256 = crypto.createHash("sha256").update(dataBuffer).digest("hex");

  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, encryptionKey, iv, {
    authTagLength: AUTH_TAG_LENGTH,
  });

  const encrypted = Buffer.concat([cipher.update(dataBuffer), cipher.final()]);
  const authTag = cipher.getAuthTag();

  // Package as [IV (12B)][AuthTag (16B)][Encrypted Data]
  const finalBuffer = Buffer.concat([iv, authTag, encrypted]);

  return {
    cipherBuffer: finalBuffer,
    checksumSha256,
    ivHex: iv.toString("hex"),
    authTagHex: authTag.toString("hex"),
    algorithm: "AES-256-GCM",
  };
}

/**
 * Decrypts an AES-256-GCM encrypted backup archive and verifies authentication tag and checksum.
 */
export function decryptBackupData(
  cipherBuffer: Buffer,
  expectedChecksum?: string,
  key?: Buffer
): Buffer {
  const encryptionKey = key || getDerivedEncryptionKey();

  if (cipherBuffer.length < IV_LENGTH + AUTH_TAG_LENGTH) {
    throw new Error("Invalid backup archive: data is too short to contain IV and authentication tag.");
  }

  const iv = cipherBuffer.subarray(0, IV_LENGTH);
  const authTag = cipherBuffer.subarray(IV_LENGTH, IV_LENGTH + AUTH_TAG_LENGTH);
  const encryptedData = cipherBuffer.subarray(IV_LENGTH + AUTH_TAG_LENGTH);

  const decipher = crypto.createDecipheriv(ALGORITHM, encryptionKey, iv, {
    authTagLength: AUTH_TAG_LENGTH,
  });
  decipher.setAuthTag(authTag);

  const decrypted = Buffer.concat([decipher.update(encryptedData), decipher.final()]);

  if (expectedChecksum) {
    const actualChecksum = crypto.createHash("sha256").update(decrypted).digest("hex");
    const actualBuf = Buffer.from(actualChecksum, "utf-8");
    const expectedBuf = Buffer.from(expectedChecksum.toLowerCase(), "utf-8");
    if (
      actualBuf.length !== expectedBuf.length ||
      !crypto.timingSafeEqual(actualBuf, expectedBuf)
    ) {
      throw new Error(
        `Backup archive integrity verification failed! Expected SHA-256: ${expectedChecksum}, Actual: ${actualChecksum}`
      );
    }
  }

  return decrypted;
}

/**
 * Calculates SHA-256 checksum of any buffer.
 */
export function calculateSha256(data: Buffer | string): string {
  const buf = Buffer.isBuffer(data) ? data : Buffer.from(data, "utf-8");
  return crypto.createHash("sha256").update(buf).digest("hex");
}

