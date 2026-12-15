import { createHash, createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export const ADMIN_COOKIE = "recaply_admin";
const SESSION_MS = 8 * 60 * 60 * 1000;

export interface AdminConfig {
  email: string;
  password: string;
  secret: string;
}

export function getAdminConfig(): AdminConfig | null {
  // Identifier may be a username (ADMIN_USERNAME) or an email (ADMIN_EMAIL) — env only, never in code.
  const email = (process.env.ADMIN_USERNAME?.trim() || process.env.ADMIN_EMAIL?.trim() || "").toLowerCase();
  const password = process.env.ADMIN_PASSWORD ?? "";
  if (!email || !password) return null;
  const secret =
    process.env.ADMIN_SESSION_SECRET?.trim() ||
    createHash("sha256").update(`recaply-admin:${email}:${password}`).digest("hex");
  return { email, password, secret };
}

export function isAdminConfigured(): boolean {
  return getAdminConfig() !== null;
}

function digest(value: string): Buffer {
  return createHash("sha256").update(value).digest();
}

export function verifyAdminCredentials(emailInput: string, passwordInput: string): boolean {
  const cfg = getAdminConfig();
  if (!cfg) return false;
  const emailOk = timingSafeEqual(digest(emailInput.trim().toLowerCase()), digest(cfg.email));
  const passOk = timingSafeEqual(digest(passwordInput), digest(cfg.password));
  return emailOk && passOk;
}

function sign(payloadB64: string, secret: string): string {
  return createHmac("sha256", secret).update(payloadB64).digest("hex");
}

export function createAdminToken(email: string): string | null {
  const cfg = getAdminConfig();
  if (!cfg) return null;
  const payload = Buffer.from(JSON.stringify({ sub: email.toLowerCase(), exp: Date.now() + SESSION_MS })).toString("base64url");
  return `${payload}.${sign(payload, cfg.secret)}`;
}

export function verifyAdminToken(token: string | undefined): string | null {
  const cfg = getAdminConfig();
  if (!cfg || !token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payload, signature] = parts;
  const expected = sign(payload, cfg.secret);
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { sub?: string; exp?: number };
    if (!data.sub || !data.exp || data.exp < Date.now()) return null;
    return data.sub;
  } catch {
    return null;
  }
}

export async function getAdminEmail(): Promise<string | null> {
  const store = await cookies();
  return verifyAdminToken(store.get(ADMIN_COOKIE)?.value);
}

/** For server components: redirect to login when unauthenticated. */
export async function requireAdmin(nextPath = "/admin"): Promise<string> {
  const email = await getAdminEmail();
  if (!email) redirect(`/admin/login?next=${encodeURIComponent(nextPath)}`);
  return email;
}
