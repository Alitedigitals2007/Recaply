import "server-only";

import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { getDatabase, DatabaseNotConfiguredError, type Database } from "@/db/client";
import { account, session, user, verification } from "@/db/schema";
import { getAppSecret } from "@/lib/crypto";

export type AuthInstance = ReturnType<typeof buildAuth>;

function ensureUrlProtocol(value: string): string {
  try {
    new URL(value);
    return value;
  } catch {
    if (value.includes("://")) return value;
    return `https://${value}`;
  }
}

function authBaseUrl(): string {
  return (
    ensureUrlProtocol(
      process.env.BETTER_AUTH_URL ??
        process.env.NEXT_PUBLIC_APP_URL ??
        (process.env.VERCEL_URL
          ? `https://${process.env.VERCEL_URL}`
          : "http://localhost:3000"),
    )
  );
}

function buildAuth(db: Database) {
  const baseURL = authBaseUrl();
  return betterAuth({
    appName: "Recaply",
    baseURL,
    secret: getAppSecret(),
    trustedOrigins: [baseURL, "http://localhost:3000"],
    database: drizzleAdapter(db, {
      provider: "pg",
      schema: { user, session, account, verification },
    }),
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: false,
      minPasswordLength: 8,
      autoSignIn: true,
    },
    session: {
      expiresIn: 60 * 60 * 24 * 30,
      updateAge: 60 * 60 * 24,
    },
    user: {
      additionalFields: {
        role: {
          type: "string",
          required: false,
          defaultValue: "user",
          input: false,
        },
        status: {
          type: "string",
          required: false,
          defaultValue: "active",
          input: false,
        },
      },
    },
    plugins: [nextCookies()],
  });
}

const globalForAuth = globalThis as typeof globalThis & {
  __recaplyAuth?: { url: string; auth: AuthInstance };
};

export async function getAuth(): Promise<AuthInstance> {
  const { db, url } = await getDatabase();
  const cached = globalForAuth.__recaplyAuth;
  if (cached && cached.url === url) return cached.auth;
  const auth = buildAuth(db);
  globalForAuth.__recaplyAuth = { url, auth };
  return auth;
}

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  image?: string | null;
  role: "user" | "owner" | "admin" | "support" | "analyst";
  status: "active" | "suspended" | "pending";
};

export type AppSession = {
  session: {
    id: string;
    userId: string;
    expiresAt: Date;
  };
  user: SessionUser;
};

async function loadSession(): Promise<AppSession | null> {
  try {
    const auth = await getAuth();
    const result = await auth.api.getSession({ headers: await headers() });
    if (!result) return null;
    const sessionUser = result.user as unknown as SessionUser;
    if (sessionUser.status === "suspended") return null;
    return {
      session: {
        id: result.session.id,
        userId: result.session.userId,
        expiresAt: result.session.expiresAt,
      },
      user: sessionUser,
    };
  } catch (error) {
    if (error instanceof DatabaseNotConfiguredError) return null;
    console.error("[recaply:auth] session lookup failed", error);
    return null;
  }
}

export const getSession = cache(loadSession);

export async function requireUser(): Promise<AppSession> {
  const session = await getSession();
  if (!session) redirect("/sign-in");
  return session;
}

export function isAdminRole(role: string): boolean {
  return role === "owner" || role === "admin";
}

export async function requireAdmin(): Promise<AppSession> {
  const session = await requireUser();
  if (!isAdminRole(session.user.role)) redirect("/dashboard");
  return session;
}
