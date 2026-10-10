# Architecture Overview

This project was migrated from a static React SPA to a Next.js App Router application.

## 1. Directory Structure

- `src/app/`: Next.js file-based routing. The entry point is `page.tsx` and `layout.tsx`.
- `src/components/`: Primary UI components (`Navbar`, `Footer`, `HomeHero`, etc.). Separated into logical sections.
- `src/components/blocks/`: Reusable, animated UI blocks built with `gsap` and `framer-motion`. Marked with `"use client"`.
- `src/content/`: Contains `defaults.ts`, which stores the initial bundled profile and project data.
- `src/lib/content/`: 
  - `types.ts` and `schemas.ts`: Defines the Zod schema and TypeScript interfaces for the content.
  - `provider.ts` and `api-client.ts`: The abstraction layer for content retrieval. Defaults to a local provider but can be swapped to an API provider via environment variables.

## 2. Content Flow

The UI components (like `ProjectsSection`) request data using `getProvider().getProjects()`. 
By default, the `LocalContentProvider` responds synchronously with the bundled data. This abstraction ensures the UI won't need changes once the backend is developed. If the `CONTENT_API_URL` environment variable is defined, the provider uses `ApiContentProvider`, which includes a fallback mechanism if the backend is unreachable.

## 3. Resilience

If the remote API fails (network error, timeout, or malformed data), the `ApiContentProvider` catches the exception and falls back to the data defined in `src/content/defaults.ts`. This guarantees that the homepage and portfolio sections never render blank.

