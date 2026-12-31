"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { ArrowLeft, Clock, SlidersHorizontal } from "lucide-react";
import { usePrefersReducedMotion } from "@/lib/use-reduced-motion";
import { pondStore } from "@/components/pond/pondStore";
import { AsciiClockArt } from "@/components/scroll/AsciiClockArt";
import { PondCustomizerDrawer } from "@/components/scroll/PondCustomizerDrawer";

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
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [timeText, dateLine] = clockData.split("|");
  const isDisplay = pondSnapshot.displayMode;

  useEffect(() => {
    if (!isDisplay || drawerOpen) return;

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
  }, [isDisplay, drawerOpen]);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawerOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drawerOpen]);

  const controlsHidden = isDisplay && !drawerOpen && idle;

  return (
    <>
      {/* Top-right Display Mode & Pond Editor controls */}
      <div
        className={`fixed top-4 right-4 z-40 flex items-center gap-2 transition-opacity duration-700 ${
          controlsHidden
            ? "opacity-0 pointer-events-none"
            : "opacity-100 pointer-events-auto"
        }`}
      >
        {isDisplay && (
          <button
            type="button"
            onClick={() => {
              setIdle(false);
              setDrawerOpen((open) => !open);
            }}
            aria-label={drawerOpen ? "Close pond editor" : "Open pond editor"}
            className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border backdrop-blur-md font-mono text-xs transition-colors ${
              drawerOpen
                ? "border-[var(--emerald)] bg-[var(--emerald-dim)] text-[var(--emerald)]"
                : "border-[var(--border-strong)] bg-[var(--panel-bg)] text-[var(--text-secondary)] hover:text-[var(--emerald)] hover:border-[var(--emerald)]"
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Edit</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => {
            setIdle(false);
            setDrawerOpen(false);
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

      {/* Right-side modular Koi & Pond Editor */}
      {isDisplay && drawerOpen && (
        <PondCustomizerDrawer
          snapshot={pondSnapshot}
          onClose={() => setDrawerOpen(false)}
        />
      )}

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
