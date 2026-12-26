"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { INTRO_FOCUSES, PORTFOLIO_PROFILE } from "@/content/portfolio";
import type { FocusKey } from "@/types/portfolio";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { pondStore } from "@/components/pond/pondStore";
import { EASE_CALM } from "@/lib/motion";
import { cn } from "@/lib/cn";

export function Intro() {
  const [activeFocus, setActiveFocus] = useState<FocusKey>("backend");
  const [manualInteracted, setManualInteracted] = useState(false);
  const proofRef = useRef<HTMLDivElement>(null);

  const pondSnapshot = useSyncExternalStore(
    pondStore.subscribe,
    pondStore.getSnapshot,
    pondStore.getSnapshot
  );

  const currentFocus =
    INTRO_FOCUSES.find((f) => f.id === activeFocus) ?? INTRO_FOCUSES[0];

  // Auto-cycle every 6s until first manual interaction
  useEffect(() => {
    if (manualInteracted) return;
    const id = window.setInterval(() => {
      setActiveFocus((prev) => {
        const idx = INTRO_FOCUSES.findIndex((f) => f.id === prev);
        return INTRO_FOCUSES[(idx + 1) % INTRO_FOCUSES.length].id;
      });
    }, 6000);
    return () => window.clearInterval(id);
  }, [manualInteracted]);

  const handleSelectFocus = (focusId: FocusKey, manual: boolean) => {
    if (manual) setManualInteracted(true);
    setActiveFocus(focusId);

    if (proofRef.current) {
      const rect = proofRef.current.getBoundingClientRect();
      pondStore.ripple(
        rect.left + rect.width * 0.5,
        rect.top + rect.height * 0.5,
        0.75,
        "emerald"
      );
      pondStore.attractTo(rect.left + rect.width * 0.85, rect.top + 40);
    }
  };

  return (
    <section
      id="intro"
      className="relative min-h-[calc(100vh-3.5rem)] flex flex-col justify-between py-14 sm:py-20 pl-10 pr-6 sm:pl-16 sm:pr-10 lg:px-10 mx-auto max-w-6xl"
    >
      {/* Left-aligned translucent panel leaving open water visible */}
      <motion.div
        data-pond-panel
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: EASE_CALM }}
        className="pond-panel relative z-10 max-w-2xl p-6 sm:p-9 space-y-6"
      >
        <div className="flex flex-wrap items-center gap-4">
          <SectionLabel index="01" label="INTRO" />
          <span className="font-mono text-xs text-[var(--text-secondary)]">
            {PORTFOLIO_PROFILE.name}
          </span>
        </div>

        <h1 className="text-4xl sm:text-6xl font-semibold tracking-tight leading-[1.05] text-[var(--text-primary)]">
          {PORTFOLIO_PROFILE.headline}
        </h1>

        <p className="text-base sm:text-lg text-[var(--text-secondary)] leading-relaxed">
          {PORTFOLIO_PROFILE.subheadline}
        </p>

        {/* Interactive 3-focus proof selector */}
        <div className="pt-2 space-y-3">
          <div
            role="tablist"
            aria-label="Engineering focus areas"
            className="inline-flex flex-wrap gap-2"
          >
            {INTRO_FOCUSES.map((focus) => {
              const selected = focus.id === activeFocus;
              return (
                <button
                  key={focus.id}
                  role="tab"
                  type="button"
                  aria-selected={selected}
                  onMouseEnter={() => handleSelectFocus(focus.id, true)}
                  onFocus={() => handleSelectFocus(focus.id, true)}
                  onClick={() => handleSelectFocus(focus.id, true)}
                  className={cn(
                    "px-3.5 py-1.5 rounded border font-mono text-xs tracking-wider uppercase transition-colors",
                    selected
                      ? "border-[var(--emerald-border)] bg-[var(--emerald-dim)] text-[var(--emerald)]"
                      : "border-[var(--border)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                  )}
                >
                  {focus.label}
                </button>
              );
            })}
          </div>

          <div
            ref={proofRef}
            role="tabpanel"
            aria-live="polite"
            className="rounded-lg border border-[var(--border)] bg-[var(--bg)]/70 px-4 py-3.5 min-h-[4.75rem]"
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={currentFocus.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.25, ease: EASE_CALM }}
              >
                <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-[var(--emerald)] mb-1">
                  <span>Proof</span>
                  <span aria-hidden="true">/</span>
                  <span>{currentFocus.proofProject}</span>
                </div>
                <p className="text-sm text-[var(--text-primary)] leading-relaxed">
                  {currentFocus.proofLine}
                </p>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </motion.div>

      {/* Bottom status strip + pond feed hint */}
      <div className="relative z-10 mt-8 flex flex-wrap items-center justify-between gap-4 pt-5 border-t border-[var(--border)] font-mono text-xs text-[var(--text-muted)]">
        <div className="flex items-center gap-6">
          <a
            href={PORTFOLIO_PROFILE.github}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[var(--text-secondary)] hover:text-[var(--emerald)] transition-colors"
          >
            <span>GitHub</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
          <a
            href={PORTFOLIO_PROFILE.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[var(--text-secondary)] hover:text-[var(--emerald)] transition-colors"
          >
            <span>LinkedIn</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        </div>

        <AnimatePresence>
          {!pondSnapshot.hasFed && (
            <motion.span
              initial={{ opacity: 0.8 }}
              animate={{ opacity: 0.8 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.4, ease: EASE_CALM }}
              className="text-[11px] text-[var(--text-secondary)]"
            >
              click the water to feed the koi
            </motion.span>
          )}
        </AnimatePresence>

        <a
          href="#work"
          className="inline-flex items-center gap-1.5 text-[var(--text-secondary)] hover:text-[var(--emerald)] transition-colors"
        >
          <span>Scroll</span>
          <ArrowDown className="h-3.5 w-3.5" />
        </a>
      </div>
    </section>
  );
}
