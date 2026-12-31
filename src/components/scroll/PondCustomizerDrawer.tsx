"use client";

import { Minus, Pause, Play, Plus, RotateCcw, Shuffle, X } from "lucide-react";
import { pondStore } from "@/components/pond/pondStore";
import type {
  KoiPatternChoice,
  KoiTurnChoice,
  PondStateSnapshot,
} from "@/types/pond";

const PATTERN_OPTIONS: ReadonlyArray<{ id: KoiPatternChoice; label: string }> = [
  { id: "mix", label: "Mix" },
  { id: "kohaku", label: "Kohaku" },
  { id: "sanke", label: "Sanke" },
  { id: "yamabuki", label: "Yamabuki" },
  { id: "showa", label: "Showa" },
];

const TURN_OPTIONS: ReadonlyArray<{ id: KoiTurnChoice; label: string }> = [
  { id: "mix", label: "Mix" },
  { id: "subtle-arc", label: "Subtle" },
  { id: "balanced", label: "Balanced" },
  { id: "snappy", label: "Snappy" },
];

export function PondCustomizerDrawer({
  snapshot,
  onClose,
}: {
  snapshot: PondStateSnapshot;
  onClose: () => void;
}) {
  const { customization, koiCount, paused } = snapshot;

  return (
    <aside
      aria-label="Pond and koi controls"
      data-pond-panel
      className="fixed top-14 right-4 z-40 w-72 sm:w-80 pond-panel p-4 space-y-4 font-mono text-xs text-[var(--text-primary)] shadow-2xl"
    >
      <div className="flex items-center justify-between border-b border-[var(--border)] pb-2.5">
        <span className="tracking-[0.2em] uppercase text-[var(--emerald)]">
          Koi &amp; Pond
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close pond controls"
          className="text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Koi Count */}
      <div className="flex items-center justify-between">
        <span className="text-[var(--text-secondary)]">Koi Count</span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => pondStore.removeKoi()}
            disabled={koiCount <= 1}
            aria-label="Remove koi"
            className="p-1.5 rounded border border-[var(--border)] hover:border-[var(--emerald)] disabled:opacity-35 transition-colors"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <span className="w-6 text-center text-sm font-semibold">
            {koiCount}
          </span>
          <button
            type="button"
            onClick={() => pondStore.addKoi()}
            disabled={koiCount >= 12}
            aria-label="Add koi"
            className="p-1.5 rounded border border-[var(--border)] hover:border-[var(--emerald)] disabled:opacity-35 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Pattern */}
      <div className="space-y-1.5">
        <span className="block text-[var(--text-secondary)]">Pattern</span>
        <div className="flex flex-wrap gap-1.5">
          {PATTERN_OPTIONS.map((opt) => {
            const active = customization.patternChoice === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() =>
                  pondStore.setCustomization({ patternChoice: opt.id })
                }
                className={`px-2.5 py-1 rounded border text-[11px] transition-colors ${
                  active
                    ? "border-[var(--emerald)] bg-[var(--emerald-dim)] text-[var(--emerald)]"
                    : "border-[var(--border)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Swim Speed */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[var(--text-secondary)]">
          <span>Swim Speed</span>
          <div className="flex items-center gap-2">
            <span className="text-[var(--emerald)]">
              {customization.speedScale.toFixed(2)}x
            </span>
            <button
              type="button"
              onClick={() => pondStore.toggleSpeedMix()}
              aria-pressed={customization.speedMix}
              className={`px-2 py-0.5 rounded border text-[11px] transition-colors ${
                customization.speedMix
                  ? "border-[var(--emerald)] bg-[var(--emerald-dim)] text-[var(--emerald)]"
                  : "border-[var(--border)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              }`}
            >
              Mix
            </button>
          </div>
        </div>
        <input
          type="range"
          aria-label="Swim speed"
          min="0.5"
          max="1.8"
          step="0.05"
          value={customization.speedScale}
          onChange={(e) =>
            pondStore.setCustomization({ speedScale: parseFloat(e.target.value) })
          }
          className="w-full accent-[var(--emerald)] cursor-pointer"
        />
      </div>

      {/* Koi Size */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[var(--text-secondary)]">
          <span>Koi Size</span>
          <div className="flex items-center gap-2">
            <span className="text-[var(--emerald)]">
              {customization.sizeScale.toFixed(2)}x
            </span>
            <button
              type="button"
              onClick={() => pondStore.toggleSizeMix()}
              aria-pressed={customization.sizeMix}
              className={`px-2 py-0.5 rounded border text-[11px] transition-colors ${
                customization.sizeMix
                  ? "border-[var(--emerald)] bg-[var(--emerald-dim)] text-[var(--emerald)]"
                  : "border-[var(--border)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              }`}
            >
              Mix
            </button>
          </div>
        </div>
        <input
          type="range"
          aria-label="Koi size"
          min="0.7"
          max="1.35"
          step="0.05"
          value={customization.sizeScale}
          onChange={(e) =>
            pondStore.setCustomization({ sizeScale: parseFloat(e.target.value) })
          }
          className="w-full accent-[var(--emerald)] cursor-pointer"
        />
      </div>

      {/* Turn Style */}
      <div className="space-y-1.5">
        <span className="block text-[var(--text-secondary)]">Turn Style</span>
        <div className="flex flex-wrap gap-1.5">
          {TURN_OPTIONS.map((opt) => {
            const active = customization.turnChoice === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() =>
                  pondStore.setCustomization({ turnChoice: opt.id })
                }
                className={`px-2.5 py-1 rounded border text-[11px] transition-colors ${
                  active
                    ? "border-[var(--emerald)] bg-[var(--emerald-dim)] text-[var(--emerald)]"
                    : "border-[var(--border)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Environment & Playback Actions */}
      <div className="pt-2 border-t border-[var(--border)] flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => pondStore.randomizeEnvironment()}
          className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded border border-[var(--emerald-border)] bg-[var(--emerald-dim)] text-[var(--emerald)] hover:border-[var(--emerald)] transition-colors"
        >
          <Shuffle className="w-3.5 h-3.5" />
          <span>Randomize Pond</span>
        </button>

        <button
          type="button"
          onClick={() => pondStore.togglePause()}
          aria-label={paused ? "Resume pond" : "Pause pond"}
          className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded border border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
        >
          {paused ? (
            <Play className="w-3.5 h-3.5" />
          ) : (
            <Pause className="w-3.5 h-3.5" />
          )}
        </button>

        <button
          type="button"
          onClick={() => pondStore.resetCustomization()}
          aria-label="Reset pond settings"
          className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded border border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>
    </aside>
  );
}
