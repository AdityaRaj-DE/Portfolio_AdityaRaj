"use client";

import { useState } from "react";
import { Menu, Search, X } from "lucide-react";
import { NAV_ITEMS, PORTFOLIO_PROFILE } from "@/content/portfolio";
import { useScrollState } from "@/lib/use-active-section";
import { cn } from "@/lib/cn";

export function Navbar() {
  const { activeSection, progress } = useScrollState();
  const [mobileOpen, setMobileOpen] = useState(false);

  const openPalette = () => {
    window.dispatchEvent(new CustomEvent("portfolio:open-palette"));
  };

  return (
    <header className="fixed top-0 inset-x-0 z-40 bg-[var(--bg)]/90 backdrop-blur-sm border-b border-[var(--border)]">
      <div className="mx-auto max-w-6xl px-6 sm:px-10 h-14 flex items-center justify-between">
        <a
          href="#intro"
          className="font-mono text-sm tracking-tight text-[var(--text-primary)] hover:text-[var(--emerald)] transition-colors"
        >
          {PORTFOLIO_PROFILE.name}
        </a>

        {/* Desktop nav */}
        <nav aria-label="Primary" className="hidden md:flex items-center gap-7">
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <a
                key={item.id}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "font-mono text-xs tracking-wider uppercase transition-colors py-1",
                  isActive
                    ? "text-[var(--emerald)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                )}
              >
                {item.label}
              </a>
            );
          })}

          <button
            type="button"
            onClick={openPalette}
            aria-label="Open command palette (Ctrl+K or Cmd+K)"
            className="inline-flex items-center gap-2 rounded border border-[var(--border)] bg-[var(--bg-surface)] px-2.5 py-1 font-mono text-[11px] text-[var(--text-muted)] hover:border-[var(--emerald-border)] hover:text-[var(--text-primary)] transition-colors"
          >
            <Search className="h-3 w-3" />
            <span>⌘K</span>
          </button>
        </nav>

        {/* Mobile controls */}
        <div className="flex md:hidden items-center gap-2">
          <button
            type="button"
            onClick={openPalette}
            aria-label="Open command palette"
            className="p-2 rounded border border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <Search className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            className="p-2 rounded border border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <nav
          aria-label="Mobile"
          className="md:hidden border-t border-[var(--border)] bg-[var(--bg)] px-6 py-4 flex flex-col gap-3"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <a
                key={item.id}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "font-mono text-xs tracking-wider uppercase py-1.5",
                  isActive ? "text-[var(--emerald)]" : "text-[var(--text-secondary)]"
                )}
              >
                {item.label}
              </a>
            );
          })}
        </nav>
      )}

      {/* Thin scroll-progress line */}
      <progress
        aria-hidden="true"
        value={progress}
        max={1}
        className="scroll-progress block w-full h-[2px]"
      />
    </header>
  );
}
