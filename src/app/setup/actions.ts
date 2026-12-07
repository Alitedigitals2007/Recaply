"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDatabase, testDatabaseConnection } from "@/db/client";
import { runMigrations } from "@/db/migrate";
import { seedPlatformDefaults } from "@/db/seed";
import { user, userPrivacySettings } from "@/db/schema";
import { getAuth } from "@/lib/auth";
import { writeAuditLog } from "@/lib/audit";
import { markSetupComplete, saveDatabaseUrl } from "@/lib/control-plane";
import { ownerCount, getSetupStatus } from "@/lib/setup-status";
import { getRequestIp } from "@/lib/utils";

export type SetupFormState = {
  error?: string;
  success?: string;
} | null;

const databaseSchema = z.object({
  databaseUrl: z
    .string()
    .trim()
    .min(12, "Paste the full PostgreSQL connection string.")
    .refine((value) => {
      try {
        const parsed = new URL(value);
        return parsed.protocol === "postgres:" || parsed.protocol === "postgresql:";
      } catch {
        return false;
      }
    }, "Enter a valid postgresql:// connection string."),
});

export async function configureDatabaseAction(
  _prev: SetupFormState,
  formData: FormData,
): Promise<SetupFormState> {
  const status = await getSetupStatus(true);
  if (status.ownerExists) {
    return { error: "This installation is already set up." };
  }

  const parsed = databaseSchema.safeParse({
    databaseUrl: formData.get("databaseUrl"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid database URL." };
  }

  const url = parsed.data.databaseUrl;
  const test = await testDatabaseConnection(url);
  if (!test.ok) {
    return { error: test.error ?? "Could not connect to that database." };
  }

  try {
    await saveDatabaseUrl(url);
    const { db } = await getDatabase();
    await runMigrations(db);
    await seedPlatformDefaults(db);

    const requestHeaders = await headers();
    await writeAuditLog(
      {
        action: "setup.database_configured",
        metadata: {
          host: new URL(url).hostname,
          database: test.database,
          version: test.version,
          ip: getRequestIp(requestHeaders),
        },
      },
      db,
    );

    revalidatePath("/setup");
    return {
      success: `Connected to ${test.database}. ${test.tables?.length ? `${test.tables.length} public tables found.` : ""} Migrations applied.`,
    };
  } catch (error) {
    console.error("[recaply:setup] configure database failed", error);
    return {
      error:
        error instanceof Error
          ? `Database saved, but setup could not finish: ${error.message}`
          : "Database saved, but setup could not finish.",
    };
  }
}

export async function runMigrationsAction(): Promise<void> {
  const status = await getSetupStatus(true);
  if (!status.configured || status.ownerExists) return;
  const { db } = await getDatabase();
  await runMigrations(db);
  await seedPlatformDefaults(db);
  await writeAuditLog(
    { action: "setup.migrations_applied" },
    db,
  );
  revalidatePath("/setup");
}

const ownerSchema = z.object({
  name: z.string().trim().min(2, "Enter your name.").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email address."),
  password: z.string().min(8, "Use at least 8 characters.").max(128),
});

export async function createOwnerAction(
  _prev: SetupFormState,
  formData: FormData,
): Promise<SetupFormState> {
  const parsed = ownerSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check your details." };
  }

  const status = await getSetupStatus(true);
  if (!status.configured) {
    return { error: "Configure the database first." };
  }
  if (status.ownerExists) {
    return { error: "An owner account already exists." };
  }

  try {
    const { db } = await getDatabase();
    await runMigrations(db);
    await seedPlatformDefaults(db);

    if ((await ownerCount()) > 0) {
      return { error: "An owner account already exists." };
    }

    const [existing] = await db
      .select({ id: user.id })
      .from(user)
      .where(eq(user.email, parsed.data.email))
      .limit(1);
    if (existing) {
      return { error: "That email is already registered. Sign in instead." };
    }

    const auth = await getAuth();
    await auth.api.signUpEmail({
      body: {
        name: parsed.data.name,
        email: parsed.data.email,
        password: parsed.data.password,
      },
    });

    await db
      .update(user)
      .set({ role: "owner", status: "active" })
      .where(eq(user.email, parsed.data.email));

    const [owner] = await db
      .select({ id: user.id })
      .from(user)
      .where(eq(user.email, parsed.data.email))
      .limit(1);
    if (owner) {
      await db
        .insert(userPrivacySettings)
        .values({ userId: owner.id })
        .onConflictDoNothing({ target: userPrivacySettings.userId });
    }

    await markSetupComplete(parsed.data.email);
    await writeAuditLog(
      {
        actorId: owner?.id,
        actorEmail: parsed.data.email,
        action: "setup.owner_created",
        targetType: "user",
        targetId: owner?.id,
      },
      db,
    );
  } catch (error) {
    console.error("[recaply:setup] create owner failed", error);
    return {
      error:
        error instanceof Error
          ? error.message
          : "Could not create the owner account.",
    };
  }

  redirect("/sign-in?setup=complete");
}
