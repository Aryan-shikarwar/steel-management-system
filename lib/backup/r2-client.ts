// lib/backup/r2-client.ts
import crypto from "crypto";
import fs from "fs";
import path from "path";

export interface R2Config {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucketName: string;
  isConfigured: boolean;
}

export function getR2Config(): R2Config {
  const accountId = process.env.R2_ACCOUNT_ID || "";
  const accessKeyId = process.env.R2_ACCESS_KEY_ID || "";
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY || "";
  const bucketName = process.env.R2_BUCKET_NAME || "steelcore-erp-backups";

  const isConfigured = Boolean(accountId && accessKeyId && secretAccessKey);

  return {
    accountId,
    accessKeyId,
    secretAccessKey,
    bucketName,
    isConfigured,
  };
}

export interface R2ObjectItem {
  key: string;
  size: number;
  lastModified: string;
}

// Local secure vault directory when R2 credentials are in test mode or unconfigured
const LOCAL_VAULT_DIR = path.resolve(process.cwd(), ".backup-vault");

function ensureLocalVault(): string {
  if (!fs.existsSync(LOCAL_VAULT_DIR)) {
    fs.mkdirSync(LOCAL_VAULT_DIR, { recursive: true });
  }
  return LOCAL_VAULT_DIR;
}

/**
 * Creates AWS Signature Version 4 headers for Cloudflare R2 S3-compatible REST API.
 */
function createSigV4Headers(
  method: string,
  pathname: string,
  queryParams: Record<string, string>,
  body: Buffer,
  config: R2Config,
  contentType: string = "application/octet-stream"
): Record<string, string> {
  const host = `${config.accountId}.r2.cloudflarestorage.com`;
  const region = "auto";
  const service = "s3";

  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, "");
  const dateStamp = amzDate.slice(0, 8);

  const payloadHash = crypto.createHash("sha256").update(body).digest("hex");

  const canonicalUri = pathname.startsWith("/") ? pathname : `/${pathname}`;
  const canonicalQueryString = Object.keys(queryParams)
    .sort()
    .map((k) => `${encodeURIComponent(k)}=${encodeURIComponent(queryParams[k])}`)
    .join("&");

  const canonicalHeaders =
    `content-type:${contentType}\n` +
    `host:${host}\n` +
    `x-amz-content-sha256:${payloadHash}\n` +
    `x-amz-date:${amzDate}\n`;

  const signedHeaders = "content-type;host;x-amz-content-sha256;x-amz-date";

  const canonicalRequest =
    `${method}\n` +
    `${canonicalUri}\n` +
    `${canonicalQueryString}\n` +
    `${canonicalHeaders}\n` +
    `${signedHeaders}\n` +
    `${payloadHash}`;

  const credentialScope = `${dateStamp}/${region}/${service}/aws4_request`;
  const stringToSign =
    `AWS4-HMAC-SHA256\n` +
    `${amzDate}\n` +
    `${credentialScope}\n` +
    `${crypto.createHash("sha256").update(canonicalRequest).digest("hex")}`;

  function getSignatureKey(key: string, date: string, reg: string, serv: string) {
    const kDate = crypto.createHmac("sha256", `AWS4${key}`).update(date).digest();
    const kRegion = crypto.createHmac("sha256", kDate).update(reg).digest();
    const kService = crypto.createHmac("sha256", kRegion).update(serv).digest();
    return crypto.createHmac("sha256", kService).update("aws4_request").digest();
  }

  const signingKey = getSignatureKey(config.secretAccessKey, dateStamp, region, service);
  const signature = crypto.createHmac("sha256", signingKey).update(stringToSign).digest("hex");

  const authHeader =
    `AWS4-HMAC-SHA256 Credential=${config.accessKeyId}/${credentialScope}, ` +
    `SignedHeaders=${signedHeaders}, Signature=${signature}`;

  return {
    Host: host,
    "Content-Type": contentType,
    "x-amz-date": amzDate,
    "x-amz-content-sha256": payloadHash,
    Authorization: authHeader,
  };
}

/**
 * Uploads an encrypted backup archive to Cloudflare R2 bucket.
 */
function resolveVaultPath(vaultDir: string, key: string): string {
  const encodedName = Buffer.from(key, "utf-8").toString("base64url");
  const resolvedVault = path.resolve(vaultDir);
  const targetPath = path.resolve(resolvedVault, encodedName);
  if (!targetPath.startsWith(`${resolvedVault}${path.sep}`)) {
    throw new Error("Invalid backup key path.");
  }
  return targetPath;
}

function decodeXmlEntities(value: string): string {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");
}

/**
 * Uploads an encrypted backup buffer to Cloudflare R2 (or local secure vault fallback if unconfigured).
 */
export async function uploadToR2(
  key: string,
  buffer: Buffer,
  contentType: string = "application/octet-stream"
): Promise<{ success: boolean; key: string; size: number; error?: string }> {
  const config = getR2Config();

  if (!config.isConfigured) {
    // Write to local secure vault in development / test mode
    try {
      const vaultDir = ensureLocalVault();
      const targetPath = resolveVaultPath(vaultDir, key);
      fs.writeFileSync(targetPath, buffer);
      return { success: true, key, size: buffer.length };
    } catch (err: unknown) {
      return {
        success: false,
        key,
        size: 0,
        error: err instanceof Error ? err.message : "Failed to write local backup archive.",
      };
    }
  }

  try {
    const pathname = `/${config.bucketName}/${key}`;
    const headers = createSigV4Headers("PUT", pathname, {}, buffer, config, contentType);
    const url = `https://${config.accountId}.r2.cloudflarestorage.com${pathname}`;

    const res = await fetch(url, {
      method: "PUT",
      headers,
      body: buffer as unknown as BodyInit,
    });

    if (!res.ok) {
      const errText = await res.text();
      return {
        success: false,
        key,
        size: 0,
        error: `Cloudflare R2 returned HTTP ${res.status}: ${errText || res.statusText}`,
      };
    }

    return { success: true, key, size: buffer.length };
  } catch (err: any) {
    return { success: false, key, size: 0, error: err.message };
  }
}

/**
 * Retrieves a backup archive from Cloudflare R2 (or local vault fallback).
 */
export async function downloadFromR2(key: string): Promise<Buffer> {
  const config = getR2Config();

  if (!config.isConfigured) {
    const vaultDir = ensureLocalVault();
    const targetPath = resolveVaultPath(vaultDir, key);
    if (!fs.existsSync(targetPath)) {
      throw new Error(`Backup object "${key}" not found in local vault.`);
    }
    return fs.readFileSync(targetPath);
  }

  const pathname = `/${config.bucketName}/${key}`;
  const headers = createSigV4Headers("GET", pathname, {}, Buffer.alloc(0), config);
  const url = `https://${config.accountId}.r2.cloudflarestorage.com${pathname}`;

  const res = await fetch(url, { method: "GET", headers });
  if (!res.ok) {
    throw new Error(`Failed to download from R2 (HTTP ${res.status}): ${res.statusText}`);
  }

  const arrayBuffer = await res.arrayBuffer();
  return Buffer.from(arrayBuffer);
}

/**
 * Lists backup archives stored in Cloudflare R2 (or local vault).
 */
export async function listR2Backups(prefix?: string): Promise<R2ObjectItem[]> {
  const config = getR2Config();

  if (!config.isConfigured) {
    const vaultDir = ensureLocalVault();
    const files = fs.readdirSync(vaultDir);
    return files
      .map((f) => {
        const stat = fs.statSync(path.join(vaultDir, f));
        let decodedKey = f;
        try {
          decodedKey = Buffer.from(f, "base64url").toString("utf-8");
        } catch {
          decodedKey = f;
        }
        return {
          key: decodedKey,
          size: stat.size,
          lastModified: stat.mtime.toISOString(),
        };
      })
      .filter((item) => (!prefix ? true : item.key.startsWith(prefix)));
  }

  try {
    const queryParams: Record<string, string> = { "list-type": "2" };
    if (prefix) queryParams["prefix"] = prefix;

    const pathname = `/${config.bucketName}`;
    const headers = createSigV4Headers("GET", pathname, queryParams, Buffer.alloc(0), config);
    const queryString = new URLSearchParams(queryParams).toString();
    const url = `https://${config.accountId}.r2.cloudflarestorage.com${pathname}?${queryString}`;

    const res = await fetch(url, { method: "GET", headers });
    if (!res.ok) return [];

    const xml = await res.text();
    // Parse Key and Size from XML
    const items: R2ObjectItem[] = [];
    const contentsRegex = /<Contents>([\s\S]*?)<\/Contents>/g;
    let match: RegExpExecArray | null;

    while ((match = contentsRegex.exec(xml)) !== null) {
      const block = match[1];
      const keyMatch = /<Key>(.*?)<\/Key>/.exec(block);
      const sizeMatch = /<Size>(.*?)<\/Size>/.exec(block);
      const modMatch = /<LastModified>(.*?)<\/LastModified>/.exec(block);

      if (keyMatch && sizeMatch) {
        items.push({
          key: decodeXmlEntities(keyMatch[1]),
          size: parseInt(sizeMatch[1], 10),
          lastModified: modMatch ? modMatch[1] : new Date().toISOString(),
        });
      }
    }

    return items;
  } catch (err) {
    return [];
  }
}

/**
 * Deletes an obsolete backup object from Cloudflare R2.
 */
export async function deleteFromR2(key: string): Promise<boolean> {
  const config = getR2Config();

  if (!config.isConfigured) {
    const vaultDir = ensureLocalVault();
    const targetPath = resolveVaultPath(vaultDir, key);
    if (fs.existsSync(targetPath)) {
      fs.unlinkSync(targetPath);
      return true;
    }
    return false;
  }

  try {
    const pathname = `/${config.bucketName}/${key}`;
    const headers = createSigV4Headers("DELETE", pathname, {}, Buffer.alloc(0), config);
    const url = `https://${config.accountId}.r2.cloudflarestorage.com${pathname}`;

    const res = await fetch(url, { method: "DELETE", headers });
    return res.ok || res.status === 204;
  } catch (err) {
    return false;
  }
}
