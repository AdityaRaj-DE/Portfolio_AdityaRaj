"use client";

import { Minus, Pause, Play, Plus, RotateCcw, Shuffle, X } from "lucide-react";
import { pondStore } from "@/components/pond/pondStore";
import { AsciiIconButton } from "@/components/scroll/AsciiIconButton";
import type {
  KoiPatternChoice,
  KoiTurnChoice,
  PondStateSnapshot,
  TimeOfDayChoice,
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

const TIME_OPTIONS: ReadonlyArray<{ id: TimeOfDayChoice; label: string }> = [
  { id: "auto", label: "Auto" },
  { id: "dawn", label: "Dawn" },
  { id: "day", label: "Day" },
  { id: "dusk", label: "Dusk" },
  { id: "night", label: "Night" },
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
      className="fixed top-14 right-4 z-40 w-72 sm:w-80 rounded-lg border border-white/15 bg-[#041214]/60 backdrop-blur-md p-4 space-y-4 font-mono text-xs text-[#f0f7f5] shadow-2xl"
    >
      <div className="flex items-center justify-between border-b border-white/12 pb-2.5">
        <span className="tracking-[0.2em] uppercase text-white/90">
          [ Koi &amp; Pond ]
        </span>
        <AsciiIconButton
          ariaLabel="Close pond controls"
          icon={<X className="w-3.5 h-3.5" />}
          onClick={onClose}
        />
      </div>

      {/* Koi Count */}
      <div className="flex items-center justify-between">
        <span className="text-white/70">Koi Count</span>
        <div className="flex items-center gap-2">
          <AsciiIconButton
            ariaLabel="Remove koi"
            icon={<Minus className="w-3 h-3" />}
            disabled={koiCount <= 1}
            onClick={() => pondStore.removeKoi()}
          />
          <span className="w-6 text-center text-sm font-semibold text-white">
            {koiCount}
          </span>
          <AsciiIconButton
            ariaLabel="Add koi"
            icon={<Plus className="w-3 h-3" />}
            disabled={koiCount >= 12}
            onClick={() => pondStore.addKoi()}
          />
        </div>
      </div>

      {/* Pattern */}
      <div className="space-y-1.5">
        <span className="block text-white/70">Pattern</span>
        <div className="flex flex-wrap gap-1.5">
          {PATTERN_OPTIONS.map((opt) => {
            const active = customization.patternChoice === opt.id;
            return (
              <AsciiIconButton
                key={opt.id}
                ariaLabel={`Pattern ${opt.label}`}
                label={opt.label}
                active={active}
                dimmed={!active}
                onClick={() =>
                  pondStore.setCustomization({ patternChoice: opt.id })
                }
              />
            );
          })}
        </div>
      </div>

      {/* Swim Speed */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="text-white/70">Swim Speed</span>
          <div className="flex items-center gap-2">
            <span className="text-white/95">
              {customization.speedScale.toFixed(2)}x
            </span>
            <AsciiIconButton
              ariaLabel="Mix swim speeds"
              label="Mix"
              active={customization.speedMix}
              dimmed={!customization.speedMix}
              onClick={() => pondStore.toggleSpeedMix()}
            />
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
          className="w-full accent-white cursor-pointer"
        />
      </div>

      {/* Koi Size */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="text-white/70">Koi Size</span>
          <div className="flex items-center gap-2">
            <span className="text-white/95">
              {customization.sizeScale.toFixed(2)}x
            </span>
            <AsciiIconButton
              ariaLabel="Mix koi sizes"
              label="Mix"
              active={customization.sizeMix}
              dimmed={!customization.sizeMix}
              onClick={() => pondStore.toggleSizeMix()}
            />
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
          className="w-full accent-white cursor-pointer"
        />
      </div>

      {/* Turn Style */}
      <div className="space-y-1.5">
        <span className="block text-white/70">Turn Style</span>
        <div className="flex flex-wrap gap-1.5">
          {TURN_OPTIONS.map((opt) => {
            const active = customization.turnChoice === opt.id;
            return (
              <AsciiIconButton
                key={opt.id}
                ariaLabel={`Turn style ${opt.label}`}
                label={opt.label}
                active={active}
                dimmed={!active}
                onClick={() =>
                  pondStore.setCustomization({ turnChoice: opt.id })
                }
              />
            );
          })}
        </div>
      </div>

      {/* Sun / Moon Lighting */}
      <div className="space-y-1.5">
        <span className="block text-white/70">Sky &amp; Reflection</span>
        <div className="flex flex-wrap gap-1.5">
          {TIME_OPTIONS.map((opt) => {
            const active = customization.timeOfDay === opt.id;
            return (
              <AsciiIconButton
                key={opt.id}
                ariaLabel={`Lighting ${opt.label}`}
                label={opt.label}
                active={active}
                dimmed={!active}
                onClick={() =>
                  pondStore.setCustomization({ timeOfDay: opt.id })
                }
              />
            );
          })}
        </div>
      </div>

      {/* Environment & Playback Actions */}
      <div className="pt-2.5 border-t border-white/12 flex items-center justify-between gap-2">
        <AsciiIconButton
          ariaLabel="Randomize pond foliage and lily pads"
          icon={<Shuffle className="w-3.5 h-3.5" />}
          label="Randomize"
          onClick={() => pondStore.randomizeEnvironment()}
        />

        <div className="flex items-center gap-1.5">
          <AsciiIconButton
            ariaLabel={paused ? "Resume pond" : "Pause pond"}
            icon={
              paused ? (
                <Play className="w-3.5 h-3.5" />
              ) : (
                <Pause className="w-3.5 h-3.5" />
              )
            }
            active={paused}
            onClick={() => pondStore.togglePause()}
          />

          <AsciiIconButton
            ariaLabel="Reset pond settings"
            icon={<RotateCcw className="w-3.5 h-3.5" />}
            onClick={() => pondStore.resetCustomization()}
          />
        </div>
      </div>
    </aside>
  );
}
