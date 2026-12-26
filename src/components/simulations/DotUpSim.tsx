"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Play, RotateCcw, Terminal } from "lucide-react";
import { usePrefersReducedMotion } from "@/lib/use-reduced-motion";
import { pondStore } from "@/components/pond/pondStore";
import type { DotUpSetupStep } from "@/types/portfolio";
import { cn } from "@/lib/cn";

const SETUP_STEPS: DotUpSetupStep[] = [
  {
    key: "detect",
    command: "dotup --plan",
    detail: "Detected Ubuntu 24.04 · missing: ripgrep, fnm · git ok",
  },
  {
    key: "install",
    command: "dotup install --verify-checksum",
    detail: "SHA-256 verified · installed missing packages idempotently",
  },
  {
    key: "repair",
    command: "dotup repair",
    detail: "Repaired broken symlink ~/.config/nvim · env configured",
  },
  {
    key: "validate",
    command: "dotup validate",
    detail: "All workstation checks passed · safe to re-run",
  },
];

export function DotUpSim() {
  const reducedMotion = usePrefersReducedMotion();
  const [completedCount, setCompletedCount] = useState<number>(() =>
    reducedMotion ? SETUP_STEPS.length : 0
  );
  const [running, setRunning] = useState(false);
  const timersRef = useRef<number[]>([]);

  const containerRef = useRef<HTMLDivElement>(null);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => {
    return () => clearTimers();
  }, []);

  const emitEdgeRipple = (strength = 0.55) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    pondStore.ripple(rect.right - 24, rect.top + rect.height * 0.5, strength, "emerald");
  };

  const runSimulation = () => {
    clearTimers();
    if (reducedMotion) {
      setCompletedCount(SETUP_STEPS.length);
      setRunning(false);
      pondStore.celebrateProject("dotup");
      return;
    }

    setCompletedCount(0);
    setRunning(true);
    emitEdgeRipple(0.5);

    SETUP_STEPS.forEach((_, idx) => {
      const id = window.setTimeout(() => {
        setCompletedCount(idx + 1);
        emitEdgeRipple(0.5);
        if (idx === SETUP_STEPS.length - 1) {
          setRunning(false);
          pondStore.celebrateProject("dotup");
        }
      }, (idx + 1) * 480);
      timersRef.current.push(id);
    });
  };

  const isDone = completedCount === SETUP_STEPS.length;

  return (
    <div
      ref={containerRef}
      aria-label="DotUp setup automation simulation"
      className="rounded border border-[var(--border)] bg-[var(--bg)] p-4 sm:p-5 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--border)]">
        <div className="inline-flex items-center gap-2 font-mono text-xs text-[var(--text-secondary)]">
          <Terminal className="h-3.5 w-3.5 text-[var(--emerald)]" />
          <span>workstation-bootstrap</span>
        </div>

        <button
          type="button"
          onClick={runSimulation}
          disabled={running}
          className="inline-flex items-center gap-1.5 rounded border border-[var(--emerald-border)] bg-[var(--emerald-dim)] px-3 py-1.5 font-mono text-xs text-[var(--emerald)] hover:bg-[var(--emerald)]/20 disabled:opacity-50 transition-colors"
        >
          {isDone ? (
            <>
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Replay setup</span>
            </>
          ) : (
            <>
              <Play className="h-3.5 w-3.5" />
              <span>{running ? "Running..." : "Run setup"}</span>
            </>
          )}
        </button>
      </div>

      <ol className="space-y-2.5 font-mono text-xs" aria-live="polite">
        {SETUP_STEPS.map((step, idx) => {
          const done = idx < completedCount;
          const active = running && idx === completedCount;
          return (
            <li
              key={step.key}
              className={cn(
                "rounded border px-3 py-2.5 transition-colors",
                done
                  ? "border-[var(--emerald-border)] bg-[var(--emerald-dim)]/60"
                  : active
                    ? "border-[var(--border-strong)] bg-[var(--bg-surface)]"
                    : "border-[var(--border)] bg-[var(--bg-surface)]/40 opacity-55"
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--text-primary)]">
                  <span className="text-[var(--emerald)] mr-2">$</span>
                  {step.command}
                </span>
                <span className="text-[11px] uppercase tracking-wider shrink-0">
                  {done ? (
                    <span className="inline-flex items-center gap-1 text-[var(--emerald)]">
                      <Check className="h-3 w-3" />
                      {step.key}
                    </span>
                  ) : active ? (
                    <span className="text-[var(--text-secondary)]">running</span>
                  ) : (
                    <span className="text-[var(--text-muted)]">pending</span>
                  )}
                </span>
              </div>
              {done && (
                <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
                  {step.detail}
                </p>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
