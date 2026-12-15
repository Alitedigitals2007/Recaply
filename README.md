# Recaply — Your Year, Decoded

Design prototype built from [`wrapped-platform-specification.md`](./wrapped-platform-specification.md).

## What this is

- Landing page with a picker for all 3 categories: WhatsApp Wrapped, OPay Wrapped, AI Wrapped
- Mobile vertical story per category — Full WhatsApp / Chat / Group / OPay have ~17 cards each, AI has its full expanded set (20+). Flow: **Select type → Instructions (simple) → Upload → Story page**. Funny/Achievement cards only appear when the real data earns them (no empty cards)
- **PNG download on every card** (⭳ button) and **generative music** per category (♪ button, original WebAudio loops — no copyrighted audio; starts only on tap)
- Animation: **Motion** (story/UI), **GSAP** (count-up numbers), **React Three Fiber + Drei** (lazy-loaded 3D closing card)
- **Step R1 — real local parsers:** in-app “Get your data” instructions for each category, plus
  upload + parse in the browser (nothing leaves the device, no account yet):
  - WhatsApp: exported `.txt` chats or ZIPs (`src/lib/parsers/whatsapp.ts`) — one file makes a Chat or Group Wrapped; several files/ZIP also make a combined Whole WhatsApp Wrapped, each with its own story/cards
  - AI: ChatGPT export ZIP / `conversations.json` (`src/lib/parsers/chatgpt.ts`)
  - OPay: CSV/XLSX statements (`src/lib/parsers/opay.ts` + `builders.ts`) — PDF parsing is a follow-up step
  - Every number is calculated in code; personality/achievement/moment rules are deterministic and documented in the story footnotes
- Mock stories remain as previews until a real file is uploaded; fictional sample files can be downloaded in the panel to test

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
