import "server-only";

import { Pool } from "pg";
import { createHash, timingSafeEqual } from "node:crypto";
import { eq } from "drizzle-orm";
import { getDatabase } from "@/db/client";
import { user, session, account } from "@/db/schema";

const SALT_ROUNDS = 10;

export function hashPassword(password: string): string {
  const salt = createHash("sha256").update(String(Date.now())).digest("base64").slice(0, 16);
  const derived = createHash("pbkdf2")
    .update(password)
    .update(salt)
    .digest("base64");
  return `pbkdf2:${salt}:${derived}`;
}

export function verifyPassword(password: string, hashed: string): boolean {
  const parts = hashed.split(":");
  if (parts.length !== 3 || parts[0] !== "pbkdf2") return false;
  const [, salt, derived] = parts;
  const check = createHash("pbkdf2").update(password).update(salt).digest("base64");
  return timingSafeEqual(Buffer.from(derived), Buffer.from(check));
}

export type AuthUser = {
  id: string;
  name: string;
  email: string;
  role: string;
  status: string;
};

export type AppSession = {
  user: AuthUser;
  session: { id: string; token: string; expiresAt: Date };
};

export async function getSession(token: string | null | undefined): Promise<AppSession | null> {
  if (!token) return null;
  const { db } = await getDatabase();
  const [s] = await db
    .select()
    .from(session)
    .where(eq(session.token, token))
    .limit(1);
  if (!s) return null;
  if (new Date(s.expiresAt) < new Date()) return null;
  const [u] = await db
    .select({ id: user.id, name: user.name, email: user.email, role: user.role, status: user.status })
    .from(user)
    .where(eq(user.id, s.userId))
    .limit(1);
  if (!u || u.status === "suspended") return null;
  return {
    user: { id: u.id, name: u.name, email: u.email, role: u.role, status: u.status },
    session: { id: s.id, token: s.token, expiresAt: s.expiresAt },
  };
}

export async function signUp({
  name,
  email,
  password,
}: { name: string; email: string; password: string }) {
  const { db } = await getDatabase();
  const [existing] = await db
    .select({ id: user.id })
    .from(user)
    .where(eq(user.email, email.toLowerCase()))
    .limit(1);
  if (existing) throw new Error("Email already registered.");

  const [created] = await db
    .insert(user)
    .values({
      id: crypto.randomUUID(),
      name,
      email: email.toLowerCase(),
      password: hashPassword(password),
      role: "user",
      status: "active",
    })
    .returning({ id: user.id, name: user.name, email: user.email, role: user.role });

  return { user: created };
}

export async function signIn({ email, password }: { email: string; password: string }) {
  const { db } = await getDatabase();
  const [u] = await db
    .select()
    .from(user)
    .where(eq(user.email, email.toLowerCase()))
    .limit(1);
  if (!u || !u.password) throw new Error("Invalid credentials.");
  if (!verifyPassword(password, u.password)) throw new Error("Invalid credentials.");
  if (u.status === "suspended") throw new Error("Account is suspended.");

    const token = crypto.randomUUID();
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  await db.insert(session).values({
    id: crypto.randomUUID(),
    token,
    expiresAt,
    userId: u.id,
  });

  return {
    user: { id: u.id, name: u.name, email: u.email, role: u.role, status: u.status },
    session: { id: "", token, expiresAt },
  };
}

export async function signOut(token: string) {
  const { db } = await getDatabase();
  await db.delete(session).where(eq(session.token, token));
}

export async function createAdminIfNone() {
  const { db } = await getDatabase();
  const [admin] = await db
    .select({ id: user.id })
    .from(user)
    .where(eq(user.role, "admin"))
    .limit(1);
  if (admin) return;

  const adminEmail = process.env.ADMIN_EMAIL || "admin@recaply.app";
  const adminPassword = process.env.ADMIN_PASSWORD || "admin123";
  const [created] = await db
    .insert(user)
    .values({
      id: crypto.randomUUID(),
      name: "Admin",
      email: adminEmail,
      password: hashPassword(adminPassword),
      role: "admin",
      status: "active",
    })
    .returning();
  console.log(`[recaply:auth] Admin created: ${created.email} / ${adminPassword}`);
}
