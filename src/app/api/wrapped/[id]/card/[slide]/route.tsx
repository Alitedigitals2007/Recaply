import { ImageResponse } from "@vercel/og";
import { getDatabase } from "@/db/client";
import { getSession } from "@/lib/auth";
import { getGenerationBundle } from "@/lib/generation";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

export const runtime = "nodejs";

type Db = Awaited<ReturnType<typeof getDatabase>>["db"];
type Session = Awaited<ReturnType<typeof getSession>> | null;

async function authorize(db: Db, id: string, session: Session) {
  const bundle = await getGenerationBundle(db, id);
  if (!bundle || bundle.generation.status !== "completed") return null;

  const isOwner = session?.user.id === bundle.generation.userId;
  const isPublic =
    bundle.generation.visibility !== "private" &&
    bundle.code?.active === true;

  if (!isOwner && !isPublic) return null;
  return bundle;
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string; slide: string }> },
) {
  const session = await getSession();
  const { id, slide: rawSlide } = await context.params;
  const position = Number(rawSlide);
  if (!Number.isInteger(position) || position < 1) {
    return new Response("Invalid slide position.", { status: 400 });
  }

  const { db } = await getDatabase();
  const bundle = await authorize(db, id, session);
  if (!bundle) return new Response("Wrapped not found.", { status: 404 });

  const slide = bundle.slides.find((s) => s.position === position);
  if (!slide) return new Response("Slide not found.", { status: 404 });

  const categoryLabel =
    typeof slide.data?.categoryLabel === "string"
      ? slide.data.categoryLabel
      : bundle.generation.category;
  const year =
    typeof slide.data?.year === "number"
      ? slide.data.year
      : bundle.generation.year;
  const accent = slide.accent ?? "#8b5cf6";
  const title = slide.title ?? bundle.generation.title;
  const stat = slide.stat ?? "";
  const statLabel = slide.statLabel ?? "";
  const body = slide.body ?? "";

  return new ImageResponse(
    (
      <div
        style={{
          width: 1200,
          height: 630,
          background: accent,
          color: "#ffffff",
          fontFamily: "sans-serif",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          padding: 60,
          boxSizing: "border-box",
        }}
      >
        <div
          style={{
            fontSize: 20,
            letterSpacing: 4,
            opacity: 0.9,
            marginBottom: 24,
            textTransform: "uppercase",
          }}
        >
          RECAPLY &bull; {categoryLabel} {year}
        </div>
        <h1
          style={{
            fontSize: 64,
            fontWeight: 800,
            lineHeight: 1.1,
            margin: "0 0 16px 0",
            maxWidth: 1000,
            textAlign: "center",
          }}
        >
          {title}
        </h1>
        {stat && (
          <div
            style={{
              fontSize: 48,
              fontWeight: 700,
              margin: "8px 0 4px 0",
            }}
          >
            {stat}
          </div>
        )}
        {statLabel && (
          <div
            style={{
              fontSize: 18,
              opacity: 0.85,
              marginBottom: 24,
            }}
          >
            {statLabel}
          </div>
        )}
        {body && (
          <div
            style={{
              fontSize: 22,
              lineHeight: 1.5,
              opacity: 0.9,
              maxWidth: 900,
              textAlign: "center",
            }}
          >
            {body}
          </div>
        )}
        <div
          style={{
            marginTop: 40,
            fontSize: 14,
            opacity: 0.7,
          }}
        >
          Wrapped code:{bundle.code?.active ? ` ${bundle.code.code}` : " —"}
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
    },
  );
}
