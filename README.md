# Aditya Raj — Portfolio

Software engineer portfolio built with Next.js (App Router), TypeScript, Tailwind CSS v4, Framer Motion, and GSAP (`ScrollTrigger`).

## Running Locally

```bash
npm install
npm run dev
```

Or with Docker:

```bash
./start_local.sh
```

## Updating Content, Email, and Links

All copy, domain mappings, project data, social links, and the contact email live in a single typed file:

- `src/content/portfolio.ts`
  - Update `PORTFOLIO_PROFILE.email` to change the contact email everywhere.
  - Update `PORTFOLIO_PROFILE.github` / `PORTFOLIO_PROFILE.linkedin` to change profile links.
  - Replace `public/og.png` (`1200x630`) with your final Open Graph preview image.

## Design & Architecture Rules

- **Continuous canvas:** Four sections (`Intro`, `What I Work On`, `Projects`, `Contact`) connected by a single emerald seam line (`src/components/ui/SeamLine.tsx`).
- **Palette:** Near-black background (`#080a09`) with a subtle blueprint grid and one emerald accent (`#10b981`).
- **Server-first:** Copy is rendered into the DOM by Server Components; `"use client"` is isolated to interactive diagrams, simulations (`src/components/simulations/`), GSAP ScrollTrigger stages, and the `Cmd/Ctrl+K` command palette.
- **Reduced motion:** All animations and simulations respect `prefers-reduced-motion: reduce` with calm static states.
