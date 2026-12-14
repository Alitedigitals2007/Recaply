# Recaply — Your Year, Decoded

Design prototype built from [`wrapped-platform-specification.md`](./wrapped-platform-specification.md).

## What this is (Step 2)

- Landing page with a picker for all 3 categories: WhatsApp Wrapped, OPay Wrapped, AI Wrapped
- Mobile vertical story per category (5 mock slides: opening → numbers → top → personality → closing)
- Animation: **Motion** (story/UI), **GSAP** (count-up numbers), **React Three Fiber + Drei** (lazy-loaded 3D closing card with CSS/text fallback overlay)
- Mock data only (`src/data/mock.ts`) — no uploads, accounts, database or real parsing yet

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
2. ✅ This visual prototype
3. ⏳ Your design feedback → then Phase 1 foundation (auth, DB, upload, consent) per spec §13
