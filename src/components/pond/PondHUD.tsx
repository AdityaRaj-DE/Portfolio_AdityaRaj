"use client";

import { useSyncExternalStore } from "react";
import { pondStore } from "./pondStore";
import type { PondMood } from "@/types/pond";

const SECTION_INDEX: Record<PondMood, string> = {
  intro: "01",
  work: "02",
  projects: "03",
  contact: "04",
};

export function PondHUD() {
  const snapshot = useSyncExternalStore(
    pondStore.subscribe,
    pondStore.getSnapshot,
    pondStore.getSnapshot
  );

  return (
    <div
      aria-live="polite"
      className="fixed bottom-4 left-4 z-30 pointer-events-none hidden sm:flex items-center gap-2 rounded border border-[var(--emerald-border)] bg-[var(--panel-bg)] backdrop-blur-md px-2.5 py-1 font-mono text-[10px] tracking-wider uppercase text-[var(--text-secondary)]"
    >
      <span
        aria-hidden="true"
        className={
          snapshot.paused
            ? "h-1.5 w-1.5 rounded-full bg-[var(--koi-orange)]"
            : "h-1.5 w-1.5 rounded-full bg-[var(--emerald)]"
        }
      />
      <span>
        POND · SECTION {SECTION_INDEX[snapshot.mood]}/04 · {snapshot.koiCount}{" "}
        KOI
      </span>
      {snapshot.exploredProjects.length > 0 && (
        <span className="text-[var(--emerald)]">
          · SYSTEMS {snapshot.exploredProjects.length}/4
        </span>
      )}
      {snapshot.paused && (
        <span className="text-[var(--koi-orange)]">· PAUSED</span>
      )}
    </div>
  );
}
