# LLM Application System Design — Interactive Course

An interactive web course built with **React 19**, **TypeScript**, and **Vite 6**, featuring an animated 2:1 isometric SVG architecture engine, bilingual UI (`EN` LTR / `AR` RTL), dark & warm-paper light themes, and KaTeX math rendering.

Adapted from the open engineering field guide **[h9-tec/llm-application-system-design](https://github.com/h9-tec/llm-application-system-design)** (licensed under CC BY 4.0).

## Contents

- **Learn:** 8 modules, 28 lessons, 239 step-by-step interactive diagrams
- **Blueprints:** 6 multi-stage reference architectures (26 stages)
- **Practice:** 24 drills (incidents, weak-point analysis, math drills, quizzes)
- **Cheatsheets:** 13 reference sheets including an interactive 39-item Production Readiness Checklist
- **Search & Progress:** `Ctrl+K` quick search and persistent `localStorage` progress tracking

## Tech Stack

- Vite 6 + React 19 + TypeScript (strict)
- Inline 8-layer 2:1 isometric SVG engine with `requestAnimationFrame` packet simulation
- KaTeX for formulas, JetBrains Mono & IBM Plex Sans Arabic fonts (bundled via Fontsource)

## Getting Started

```bash
npm install
npm run dev
```

## Scripts

```bash
npm run dev        # Start local dev server
npm run typecheck  # TypeScript check (tsc --noEmit)
npm run verify     # Validate course content & references
npm run build      # Typecheck + production build to dist/
npm run preview    # Preview production build locally
```

## Attribution

Course concepts, quantitative figures, case studies, and checklists are adapted from **[h9-tec/llm-application-system-design](https://github.com/h9-tec/llm-application-system-design)** under **CC BY 4.0**.
Interactive UX structure inspired by [designed-to-scale.vercel.app](https://designed-to-scale.vercel.app/).
