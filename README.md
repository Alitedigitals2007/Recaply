# Recaply — AI Wrapped

A Spotify Wrapped-style platform that turns your AI conversations into a shareable, downloadable story. Upload or paste your ChatGPT/Gemini/Claude export, get a generated profile back, and Recaply turns it into animated story slides you can download card-by-card.

Built on the [wrapped platform product blueprint](./wrapped_platform_product_blueprint%20(1).md) — the source of truth for product vision, categories, visual identity, and acceptance criteria.

## How it works

1. **Choose AI Wrapped** — pick your year (AI Wrapped is live; TikTok/Instagram/WhatsApp/My Year/Financial are coming soon).
2. **Paste your export** — paste your ChatGPT/Gemini/Claude conversation text (or upload a file). Reads locally, never shared.
3. **Build** — Recaply calculates metrics (total words, meaningful words, unique words, sentences, top words, activity) and renders animated story slides.
4. **Download & share** — download each slide as a high-res PNG individually, copy your share link, or start over.

## Project structure

```
Recaply/
├── wrapped_platform_product_blueprint (1).md   # Product blueprint (source of truth)
├── src/
│   ├── app/
│   │   ├── page.tsx                    # Landing
│   │   ├── generate/
│   │   │   ├── page.tsx                # Generate page (server, metadata)
│   │   │   └── shell.tsx               # Client shell with WizardProvider
│   │   ├── api/analyze/route.ts        # POST text → metrics analysis
│   │   └── wrapped/[id]/page.tsx       # Wrapped viewer (story slides)
│   ├── components/
│   │   ├── generate/
│   │   │   └── wizard.tsx              # 3-step wizard (Choose → Data → Build)
│   │   ├── ui/                         # Button, Input, Label, Textarea, Dialog
│   │   └── wrapped/
│   │       └── viewer.tsx              # Story viewer with per-card download
│   ├── lib/
│   │   ├── analysis/types.ts           # Analysis types, defaults, merge logic
│   │   ├── analysis/prompt.ts          # System prompt + engineered prompt
│   │   ├── brand.ts                    # Theme, steps, card titles
│   │   └── utils.ts                    # cn() tailwind-merge helper
│   └── store/
│       └── wizard.tsx                  # React context wizard state
├── next.config.ts
├── tsconfig.json
└── package.json
```

## The blueprint

The product direction lives in `wrapped_platform_product_blueprint (1).md`. Key sections:

- **Section 4 (AI Wrapped analysis library):** 58 metrics across usage, language, personality, interests, and year-in-review
- **Section 6 (Wrapped stories and cards):** Full-screen mobile-first slides, one key insight per slide, 3D card aesthetic, reduced-motion support
- **Section 16 (Performance & accessibility):** Mobile-first, lazy-load, respects `prefers-reduced-motion`
- **Section 20 (Acceptance criteria):** What "done" means for first release

## Getting started

```bash
# Install
pnpm install

# Dev server (port 3001)
pnpm dev

# Typecheck
pnpm exec tsc --noEmit

# Production build
pnpm build

# Start production
pnpm start
```

## The method (AI Wrapped)

```
User paste/export → calculate metrics → render story slides → download/share
```

**Never invent statistics.** All metrics come from the pasted text. Missing data is labeled, not fabricated. AI interpretations (if added later) are clearly distinguished from calculated facts.

## Cards & downloads

Every story slide is its own downloadable card:
- Cover — Your 2026 AI Wrapped title
- Overview — category, year, profile
- Word stats — total, meaningful, unique words
- Top words — ranked bar list
- Activity — sentences, lines, avg length
- Summary — one-sentence year in review
- Share — download this card + copy link

Click **Save** on any card to download it as PNG. Each card renders independently via `html-to-image`.

## Theme

Deep indigo / electric violet / cool blue gradient (`#1b1040` → `#312e81` → `#0b0618`) with fuchsia and orange accents, glass-morphism cards, and blur backgrounds. Matches the blueprint's AI Wrapped visual identity (Section 6.3).

## Coming soon (from blueprint)

- TikTok Wrapped, Instagram Wrapped, WhatsApp Wrapped, My Year Wrapped, Financial Wrapped
- AI narrative interpretations (LLM-generated archetype, award, year summary)
- Unique `WRP-…` public codes and friend comparison
- Admin dashboard: AI provider config, database diagnostics, music catalogue
- PDF report export

## License

MIT
