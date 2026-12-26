"use client";

import { useEffect, useRef, useState } from "react";
import { Network, Play, RotateCcw } from "lucide-react";
import { RIDE_HIVE_SERVICES } from "@/content/portfolio";
import { usePrefersReducedMotion } from "@/lib/use-reduced-motion";
import { pondStore } from "@/components/pond/pondStore";
import { cn } from "@/lib/cn";

const HOP_PATH = ["API Gateway", "Ride", "Driver", "Payment"] as const;

const HOP_DESCRIPTIONS: Record<number, string> = {
  0: "10 services online. Trigger a ride request to trace gateway → ride → driver → payment.",
  1: "1/4 API Gateway validates JWT via Auth and routes POST /rides.",
  2: "2/4 Ride service creates trip record in MongoDB and checks availability.",
  3: "3/4 Driver service assigns driver and emits live Socket.io update via Notification.",
  4: "4/4 Payment service settles fare. Full 10-service topology verified.",
};

export function RideHiveSim() {
  const reducedMotion = usePrefersReducedMotion();
  const [step, setStep] = useState<number>(() => (reducedMotion ? 4 : 0));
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

  const requestRide = () => {
    clearTimers();
    if (reducedMotion) {
      setStep(4);
      setRunning(false);
      pondStore.celebrateProject("ridehive");
      return;
    }

    setStep(0);
    setRunning(true);
    emitEdgeRipple(0.5);

    HOP_PATH.forEach((_, idx) => {
      const id = window.setTimeout(() => {
        setStep(idx + 1);
        emitEdgeRipple(0.55);
        if (idx === HOP_PATH.length - 1) {
          setRunning(false);
          pondStore.celebrateProject("ridehive");
        }
      }, (idx + 1) * 500);
      timersRef.current.push(id);
    });
  };

  const activePath = HOP_PATH.slice(0, step);

  return (
    <div
      ref={containerRef}
      aria-label="Ride-Hive 10-service request flow simulation"
      className="rounded border border-[var(--border)] bg-[var(--bg)] p-4 sm:p-5 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--border)]">
        <div className="inline-flex items-center gap-2 font-mono text-xs text-[var(--text-secondary)]">
          <Network className="h-3.5 w-3.5 text-[var(--emerald)]" />
          <span>{RIDE_HIVE_SERVICES.length} microservices · Socket.io</span>
        </div>

        <button
          type="button"
          onClick={requestRide}
          disabled={running}
          className="inline-flex items-center gap-1.5 rounded border border-[var(--emerald-border)] bg-[var(--emerald-dim)] px-3 py-1.5 font-mono text-xs text-[var(--emerald)] hover:bg-[var(--emerald)]/20 disabled:opacity-50 transition-colors"
        >
          {step === 4 ? (
            <>
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Replay request</span>
            </>
          ) : (
            <>
              <Play className="h-3.5 w-3.5" />
              <span>{running ? "Routing..." : "Request a ride"}</span>
            </>
          )}
        </button>
      </div>

      {/* SVG Request Sequence */}
      <svg
        viewBox="0 0 520 82"
        className="w-full h-auto"
        role="img"
        aria-label="Request path from API Gateway to Ride, Driver, and Payment services"
      >
        {HOP_PATH.map((svc, idx) => {
          const x = 14 + idx * 128;
          const lit = activePath.includes(svc);
          const nextLit = idx < HOP_PATH.length - 1 && step > idx + 1;

          return (
            <g key={svc}>
              {idx < HOP_PATH.length - 1 && (
                <line
                  x1={x + 106}
                  y1={41}
                  x2={x + 128}
                  y2={41}
                  stroke={nextLit ? "var(--emerald)" : "var(--border-strong)"}
                  strokeWidth={1.5}
                />
              )}
              <rect
                x={x}
                y={18}
                width={106}
                height={46}
                rx={4}
                fill={lit ? "var(--emerald-dim)" : "var(--bg-surface)"}
                stroke={lit ? "var(--emerald)" : "var(--border-strong)"}
                strokeWidth={1.25}
              />
              <text
                x={x + 53}
                y={45}
                textAnchor="middle"
                fill={lit ? "var(--text-primary)" : "var(--text-muted)"}
                fontSize="11"
                fontFamily="var(--font-mono)"
              >
                {svc}
              </text>
            </g>
          );
        })}
      </svg>

      {/* All 10 services inventory */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 font-mono text-[11px]">
        {RIDE_HIVE_SERVICES.map((service) => {
          const lit = activePath.includes(
            service as (typeof HOP_PATH)[number]
          );
          return (
            <div
              key={service}
              className={cn(
                "rounded border px-2 py-1 text-center transition-colors",
                lit
                  ? "border-[var(--emerald-border)] bg-[var(--emerald-dim)] text-[var(--emerald)]"
                  : "border-[var(--border)] bg-[var(--bg-surface)] text-[var(--text-muted)]"
              )}
            >
              {service}
            </div>
          );
        })}
      </div>

      <p
        aria-live="polite"
        className="font-mono text-[11px] text-[var(--text-secondary)] border-t border-[var(--border)] pt-3"
      >
        {HOP_DESCRIPTIONS[step]}
      </p>
    </div>
  );
}
