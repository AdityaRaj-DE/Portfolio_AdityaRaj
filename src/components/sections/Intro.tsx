"use client";

import { useCallback, useRef, useState } from "react";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import {
  INTRO_FOCUSES,
  PORTFOLIO_PROFILE,
} from "@/content/portfolio";
import type { DiagramNode, FocusKey } from "@/types/portfolio";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { usePrefersReducedMotion } from "@/lib/use-reduced-motion";
import { cn } from "@/lib/cn";

const DIAGRAM_NODES: DiagramNode[] = [
  { id: "gateway", label: "API_GW", x: 180, y: 110 },
  { id: "ledger", label: "LEDGER", x: 380, y: 80 },
  { id: "lock", label: "ROW_LOCK", x: 520, y: 165 },
  { id: "mysql", label: "MYSQL_ACID", x: 340, y: 215 },
  { id: "broker", label: "EVENT_BUS", x: 160, y: 245 },
  { id: "workers", label: "10_SVCS", x: 290, y: 335 },
  { id: "socket", label: "SOCKET_IO", x: 485, y: 300 },
  { id: "cli", label: "DOTUP_CLI", x: 120, y: 390 },
  { id: "detect", label: "DETECT", x: 280, y: 445 },
  { id: "verify", label: "SHA_CHECK", x: 455, y: 430 },
  { id: "shell", label: "LINUX_ENV", x: 575, y: 385 },
];

const DIAGRAM_EDGES: [string, string][] = [
  ["gateway", "ledger"],
  ["ledger", "lock"],
  ["lock", "mysql"],
  ["gateway", "mysql"],
  ["gateway", "broker"],
  ["broker", "workers"],
  ["workers", "socket"],
  ["gateway", "socket"],
  ["cli", "detect"],
  ["detect", "verify"],
  ["verify", "shell"],
  ["cli", "broker"],
];

export function Intro() {
  const [activeFocus, setActiveFocus] = useState<FocusKey>("backend");
  const [pointer, setPointer] = useState<{ x: number; y: number } | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const reducedMotion = usePrefersReducedMotion();

  const currentFocus =
    INTRO_FOCUSES.find((f) => f.id === activeFocus) ?? INTRO_FOCUSES[0];

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      if (reducedMotion || e.pointerType === "touch" || !svgRef.current) return;
      const rect = svgRef.current.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const x = ((e.clientX - rect.left) / rect.width) * 660;
      const y = ((e.clientY - rect.top) / rect.height) * 500;
      setPointer({ x, y });
    },
    [reducedMotion]
  );

  const isNodeNearPointer = (node: DiagramNode) => {
    if (!pointer || reducedMotion) return false;
    const dx = node.x - pointer.x;
    const dy = node.y - pointer.y;
    return Math.hypot(dx, dy) < 135;
  };

  return (
    <section
      id="intro"
      onPointerMove={handlePointerMove}
      onPointerLeave={() => setPointer(null)}
      className="relative min-h-[calc(100vh-3.5rem)] flex flex-col justify-between py-14 sm:py-20 pl-10 pr-6 sm:pl-16 sm:pr-10 lg:px-10 mx-auto max-w-6xl"
    >
      {/* Reactive SVG blueprint node diagram */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-6 right-0 w-full lg:w-[58%] opacity-45 lg:opacity-75 overflow-hidden"
      >
        <svg
          ref={svgRef}
          viewBox="0 0 660 500"
          className="h-full w-full"
          fill="none"
        >
          {DIAGRAM_EDGES.map(([fromId, toId]) => {
            const from = DIAGRAM_NODES.find((n) => n.id === fromId);
            const to = DIAGRAM_NODES.find((n) => n.id === toId);
            if (!from || !to) return null;

            const focusActive =
              currentFocus.highlightedNodes.includes(fromId) &&
              currentFocus.highlightedNodes.includes(toId);
            const near = isNodeNearPointer(from) || isNodeNearPointer(to);

            return (
              <line
                key={`${fromId}-${toId}`}
                x1={from.x}
                y1={from.y}
                x2={to.x}
                y2={to.y}
                stroke={
                  focusActive || near ? "var(--emerald)" : "var(--border-strong)"
                }
                strokeOpacity={focusActive ? 0.85 : near ? 0.55 : 0.45}
                strokeWidth={focusActive ? 1.5 : 1}
                strokeDasharray={focusActive ? undefined : "4 4"}
                className="transition-all duration-300"
              />
            );
          })}

          {DIAGRAM_NODES.map((node) => {
            const focusActive = currentFocus.highlightedNodes.includes(node.id);
            const near = isNodeNearPointer(node);
            const lit = focusActive || near;

            return (
              <g key={node.id}>
                <circle
                  cx={node.x}
                  cy={node.y}
                  r={focusActive ? 6 : 4}
                  fill={lit ? "var(--emerald)" : "var(--bg-elevated)"}
                  stroke={lit ? "var(--emerald)" : "var(--border-strong)"}
                  strokeWidth={1.5}
                  className="transition-all duration-300"
                />
                {focusActive && !reducedMotion && (
                  <circle
                    cx={node.x}
                    cy={node.y}
                    r={13}
                    stroke="var(--emerald)"
                    strokeOpacity={0.28}
                    strokeWidth={1}
                  />
                )}
                <text
                  x={node.x + 12}
                  y={node.y + 4}
                  fill={lit ? "var(--text-primary)" : "var(--text-muted)"}
                  fontSize="10"
                  fontFamily="var(--font-mono)"
                  letterSpacing="0.08em"
                  className="transition-colors duration-300"
                >
                  {node.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Top metadata & headline */}
      <div className="relative z-10 max-w-3xl space-y-6">
        <div className="flex flex-wrap items-center gap-4">
          <SectionLabel index="01" label="INTRO" />
          <span className="font-mono text-xs text-[var(--text-secondary)]">
            {PORTFOLIO_PROFILE.name}
          </span>
        </div>

        <h1 className="text-4xl sm:text-6xl lg:text-7xl font-semibold tracking-tight leading-[1.04] text-[var(--text-primary)]">
          {PORTFOLIO_PROFILE.headline}
        </h1>

        <p className="max-w-xl text-base sm:text-lg text-[var(--text-secondary)] leading-relaxed">
          {PORTFOLIO_PROFILE.subheadline}
        </p>
      </div>

      {/* Interactive 3-focus proof selector */}
      <div className="relative z-10 my-10 max-w-2xl space-y-4">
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
                onMouseEnter={() => setActiveFocus(focus.id)}
                onFocus={() => setActiveFocus(focus.id)}
                onClick={() => setActiveFocus(focus.id)}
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
          role="tabpanel"
          aria-live="polite"
          className="rounded border border-[var(--border)] bg-[var(--bg-surface)]/95 px-4 py-3.5"
        >
          <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-[var(--emerald)] mb-1">
            <span>Proof</span>
            <span aria-hidden="true">/</span>
            <span>{currentFocus.proofProject}</span>
          </div>
          <p className="text-sm text-[var(--text-primary)] leading-relaxed">
            {currentFocus.proofLine}
          </p>
        </div>
      </div>

      {/* Bottom status strip */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-4 pt-6 border-t border-[var(--border)] font-mono text-xs text-[var(--text-muted)]">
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
