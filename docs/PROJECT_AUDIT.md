# Project Audit and Migration Plan

## 1. Existing Project State

### Technology Stack
- **Framework:** React 19 single-page application built with Vite.
- **Language:** TypeScript (`.tsx`).
- **Styling:** Tailwind CSS (v4).
- **Routing:** `react-router-dom` and `react-router-hash-link`.
- **Animations & Effects:** `gsap`, `framer-motion`, `motion`, `locomotive-scroll`, and `ogl`.
- **Other utilities:** `@emailjs/browser` for the contact form.

### Project Structure
- `src/components/`: Core UI components (Home, Projects, Contact, Navbar, Footer, SkillsMarque, LoadingScreen, ThemeProvider).
- `src/blocks/`: Reusable, complex animated UI blocks (Squares background, SpotlightCard, ScrollVelocity, ShinyText).
- `src/router/`: Contains `Routing.tsx` for SPA navigation.
- `src/assets/`: Static images (P1.png, P2.png, P3.png, P4.png).

### Existing Content
All content is currently hardcoded within the React components:
- **Profile:** Aditya Raj, FullStack Developer. Student passionate about web dev and databases.
- **Links:** GitHub (`AdityaRaj-DE`), LinkedIn, Email (`adityarajk2002@gmail.com`).
- **Projects (from `Projects.tsx`):**
  1. Air Quality Statistic (SQL Project)
  2. AI Based chatting app (Collaboration chatting application)
  3. Notes App (Create, edit, delete notes)
  4. Numbly Game (Number guessing game)
- **Skills (from `SkillsMarque.tsx`):** React, TypeScript, JavaScript, Tailwind CSS, Vite, GSAP, Framer Motion, Figma.

## 2. Migration Decisions

### What to Preserve
- **Visual Identity:** The dark-themed, premium feel with subtle `gsap` animations, spotlight effects, and shiny text.
- **Animation Blocks:** The components in `src/blocks/` (SpotlightCard, ShinyText, etc.) provide a unique feel and will be ported as Next.js Client Components (`"use client"`).
- **Content & Assets:** All existing project descriptions, images, and social links.

### What to Replace / Remove
- **Framework & Routing:** Replace Vite and `react-router-dom` with Next.js App Router (`app/` directory).
- **Hardcoded Content:** Extract all hardcoded strings into a structured data layer (`src/content/`) with Zod schema validation.
- **Contact Form:** Per requirements, remove the complex `emailjs` form implementation for now and replace it with direct email/social links to avoid backend dependencies.
- **Icons:** Replace bulky inline SVG paths with `lucide-react` for cleaner code and easier maintainability.

### Architecture Plan
1. **Next.js Setup:** Initialize a new Next.js project with App Router, TypeScript, and Tailwind CSS.
2. **Content Layer:** Define Zod schemas and TypeScript interfaces for Profile, Projects, and Experience. Create a local data provider that can be seamlessly swapped with an API provider later.
3. **Component Porting:** Move and adapt existing UI components to the Next.js structure, separating Server Components from Client Components.
4. **New Routes:** 
   - `/` (Home)
   - `/projects` (Listing)
   - `/projects/[slug]` (Detail pages)
   - `/experience`
   - `/contact`

