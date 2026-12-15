import { createCipheriv, createDecipheriv, createHash, randomBytes } from "crypto";

/** AES-256-GCM secret storage for the admin-managed AI provider key. */

function getKey(): Buffer | null {
  const raw = process.env.APP_ENCRYPTION_KEY?.trim();
  if (raw) {
    const hex = /^[0-9a-fA-F]{64}$/.test(raw) ? Buffer.from(raw, "hex") : null;
    if (hex && hex.length === 32) return hex;
    try {
      const b64 = Buffer.from(raw, "base64");
      if (b64.length === 32) return b64;
    } catch {
      // fall through
    }
    return null;
  }
  const secret = process.env.ADMIN_SESSION_SECRET?.trim();
  if (secret) return createHash("sha256").update(`recaply-encryption:${secret}`).digest();
  const password = process.env.ADMIN_PASSWORD?.trim();
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (password && email) return createHash("sha256").update(`recaply-encryption:${email}:${password}`).digest();
  return null;
}

export function isEncryptionReady(): boolean {
  return getKey() !== null;
}

export function encryptSecret(plain: string): { ciphertext: string; iv: string; tag: string } {
  const key = getKey();
  if (!key) throw new Error("Encryption is not configured. Set APP_ENCRYPTION_KEY (or ADMIN_SESSION_SECRET) on the server.");
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const enc = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return {
    ciphertext: enc.toString("base64"),
    iv: iv.toString("base64"),
    tag: cipher.getAuthTag().toString("base64"),
  };
}

export function decryptSecret(enc: { ciphertext: string; iv: string; tag: string } | null | undefined): string | null {
  if (!enc?.ciphertext || !enc.iv || !enc.tag) return null;
  const key = getKey();
  if (!key) return null;
  try {
    const decipher = createDecipheriv("aes-256-gcm", key, Buffer.from(enc.iv, "base64"));
    decipher.setAuthTag(Buffer.from(enc.tag, "base64"));
    return Buffer.concat([decipher.update(Buffer.from(enc.ciphertext, "base64")), decipher.final()]).toString("utf8");
  } catch {
    return null;
  }
}

export function maskSecret(plain: string | null): string | null {
  if (!plain) return null;
  const tail = plain.slice(-4);
  return `••••••••${tail}`;
}
