# Recaply — Your Year, Decoded

Design prototype built from [`wrapped-platform-specification.md`](./wrapped-platform-specification.md).

## What this is

- Landing page: **name first** (Step 1 — type your name, no account) → picker for all 3 categories: WhatsApp Wrapped, OPay Wrapped, AI Wrapped
- Mobile vertical story per category — Full WhatsApp / Chat / Group / OPay have ~17 cards each, AI has its full expanded set (20+). Flow: **Your name → Select type → Instructions (simple) → Upload → report auto-opens on the story page**. Funny/Achievement cards only appear when the real data earns them (no empty cards)
- **PNG download on every card** (⭳ button) and **generative music** per category (labelled ♪ Music pill; original WebAudio band — pads + bass + drums + lead melody, no copyrighted audio; starts only on the big ▶ Play tap)
- **Story controls:** a big ▶ Play button up top (not buried at the bottom) starts music + story; a big labelled ❚❚ Pause/▶ Play pill at the bottom, tap-the-card, and Space all pause/resume easily
- **End-of-Wrapped review (optional):** after the closing card, visitors can leave a star rating and/or a short review — each optional, “Skip” sends nothing — sent to the admin at `/admin/reviews`
- Animation: **Motion** (story/UI), **GSAP** (count-up numbers), **React Three Fiber + Drei** (lazy-loaded 3D closing card)
- **Step R1 — real local parsers:** in-app “Get your data” instructions for each category, plus
  upload + parse in the browser (nothing leaves the device, no account yet):
  - WhatsApp: exported `.txt` chats or ZIPs (`src/lib/parsers/whatsapp.ts`) — one file makes a Chat or Group Wrapped; several files/ZIP also make a combined Whole WhatsApp Wrapped, each with its own story/cards
  - AI: ChatGPT export ZIP / `conversations.json` (`src/lib/parsers/chatgpt.ts`)
  - OPay: CSV/XLSX statements (`src/lib/parsers/opay.ts` + `builders.ts`) — PDF parsing is a follow-up step
  - Every number is calculated in code; personality/achievement/moment rules are deterministic and documented in the story footnotes
- Mock stories remain as previews until a real file is uploaded; fictional sample files can be downloaded in the panel to test

## Admin side (`/admin`) — backend visibility

- **Users never log in** — generation/upload/story works without an account, and the original export file is never uploaded.
- Generated reports are **auto-saved** (calculated report + job metadata only) to Neon Postgres when `DATABASE_URL` is set, with a privacy
  line on the upload page. Admin views of full reports are **audit-logged**.
- **Admin login is env-only:** set `ADMIN_USERNAME` (or `ADMIN_EMAIL`), `ADMIN_PASSWORD`, and `ADMIN_SESSION_SECRET` in Vercel env vars
  (locally: your own `.env.local`) — **never in code/git/chat**. See `.env.example`.
- Pages: Overview · Wrapped Reports (full report + soft-delete) · Jobs & Processing (incl. the visitor’s typed name) · Analytics · **Reviews & ratings** (optional end-of-Wrapped reviews) · Users & Consents · Settings (**add/test the AI provider API key here** — encrypted at rest, masked in UI) · Audit Logs.
- Tables are created idempotently on first DB use; versioned SQL is in `db/migrations/0000_init.sql` (Drizzle schema in `src/db/schema.ts`).

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000

## Rules (per spec)

Accurate before entertaining. Numbers must be calculated in code, never invented by AI.
Missing metrics are labelled “Not available in this export.” Raw uploads stay private and
are deleted after processing; admins must not browse private user content.

## Build phases (small steps, approved one at a time)

1. ✅ Spec committed
2. ✅ Visual prototype (mock stories, all 3 themes)
3. ✅ R1: “Get your data” instructions + real local parsers for WhatsApp / ChatGPT / OPay (CSV/XLSX)
4. ✅ R1.5: all-10-cards stories, PNG download per card, generative per-category music, WhatsApp Whole/Chat/Group stories
5. ⏳ R2: accounts + Neon database storage with consent (secrets via Vercel env / `.env.local`, never in chat or code)
6. ⏳ R3: metadata-only admin side (overview, records, users, job logs, aggregates, settings, audit logs)
7. ⏳ R4: AI narration via admin-configured provider · PDF report · share codes/links · OPay PDF parser
