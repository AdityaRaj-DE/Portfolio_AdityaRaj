"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Clock, ArrowLeft } from "lucide-react";
import { usePrefersReducedMotion } from "@/lib/use-reduced-motion";
import { pondStore } from "@/components/pond/pondStore";
import { AsciiClockArt } from "@/components/scroll/AsciiClockArt";

function formatLocalClock(): { time: string; dateLine: string } {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  const dateLine = now.toLocaleDateString(undefined, {
    weekday: "long",
    month: "short",
    day: "numeric",
  });
  return { time: `${hh}:${mm}`, dateLine };
}

export function DisplayModeOverlay() {
  const reducedMotion = usePrefersReducedMotion();
  const pondSnapshot = useSyncExternalStore(
    pondStore.subscribe,
    pondStore.getSnapshot,
    pondStore.getSnapshot
  );
  const clockData = useSyncExternalStore(
    (onStoreChange) => {
      const id = window.setInterval(onStoreChange, 1000);
      return () => window.clearInterval(id);
    },
    () => `${formatLocalClock().time}|${formatLocalClock().dateLine}`,
    () => "00:00|Today"
  );
  const [idle, setIdle] = useState(false);

  const [timeText, dateLine] = clockData.split("|");
  const isDisplay = pondSnapshot.displayMode;

  useEffect(() => {
    if (!isDisplay) return;

    let timer = 0;
    const resetIdle = () => {
      setIdle(false);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setIdle(true), 3500);
    };

    resetIdle();
    window.addEventListener("pointermove", resetIdle, { passive: true });
    window.addEventListener("pointerdown", resetIdle, { passive: true });
    window.addEventListener("keydown", resetIdle);
    window.addEventListener("touchstart", resetIdle, { passive: true });

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("pointermove", resetIdle);
      window.removeEventListener("pointerdown", resetIdle);
      window.removeEventListener("keydown", resetIdle);
      window.removeEventListener("touchstart", resetIdle);
    };
  }, [isDisplay]);

  const controlsHidden = isDisplay && idle;

  return (
    <>
      {/* Top-right Display Mode toggle (auto-hides in Display Mode when cursor is idle) */}
      <div
        className={`fixed top-4 right-4 z-40 transition-opacity duration-700 ${
          controlsHidden
            ? "opacity-0 pointer-events-none"
            : "opacity-100 pointer-events-auto"
        }`}
      >
        <button
          type="button"
          onClick={() => {
            setIdle(false);
            pondStore.setDisplayMode(!isDisplay);
          }}
          aria-label={isDisplay ? "Exit display mode" : "Switch to display mode"}
          className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--panel-bg)] backdrop-blur-md font-mono text-xs text-[var(--text-secondary)] hover:text-[var(--emerald)] hover:border-[var(--emerald)] transition-colors"
        >
          {isDisplay ? (
            <>
              <ArrowLeft className="w-3.5 h-3.5 text-[var(--emerald)]" />
              <span>Portfolio</span>
            </>
          ) : (
            <>
              <Clock className="w-3.5 h-3.5 text-[var(--emerald)]" />
              <span>Display</span>
            </>
          )}
        </button>
      </div>

      {/* Centered ASCII Clock in Display Mode */}
      {isDisplay && (
        <div
          aria-live="polite"
          className="fixed inset-0 z-20 pointer-events-none flex flex-col items-center justify-center px-5 select-none"
        >
          <h1 className="flex justify-center">
            <span className="sr-only">{timeText}</span>
            <AsciiClockArt timeText={timeText} reducedMotion={reducedMotion} />
          </h1>
          <p className="mt-3 font-mono text-sm sm:text-base tracking-[0.22em] uppercase text-[var(--text-secondary)] drop-shadow-[0_2px_10px_rgba(2,12,14,0.9)]">
            {dateLine}
          </p>
        </div>
      )}
    </>
  );
}
