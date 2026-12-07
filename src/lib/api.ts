import "server-only";

import { NextResponse } from "next/server";
import { getSession, type AppSession } from "@/lib/auth";

export function apiError(
  status: number,
  message: string,
  extra?: Record<string, unknown>,
) {
  return NextResponse.json({ ok: false, error: message, ...extra }, { status });
}

export async function getApiSession(): Promise<AppSession | null> {
  return getSession();
}

export function apiUnauthorized() {
  return apiError(401, "Sign in to continue.");
}

export async function readJson<T>(
  request: Request,
): Promise<{ data: T | null; error: string | null }> {
  try {
    const data = (await request.json()) as T;
    return { data, error: null };
  } catch {
    return { data: null, error: "Send a valid JSON body." };
  }
}
