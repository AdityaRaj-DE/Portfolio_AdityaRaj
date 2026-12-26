"use client";

import { useEffect, useRef, useState } from "react";
import { Lock, Play, RotateCcw } from "lucide-react";
import { usePrefersReducedMotion } from "@/lib/use-reduced-motion";
import { pondStore } from "@/components/pond/pondStore";
import type { BankingSimState, BankingTxStatus } from "@/types/portfolio";
import { cn } from "@/lib/cn";

const INITIAL_STATE: BankingSimState = {
  phase: 0,
  balance: 1000,
  tx1: "idle",
  tx2: "idle",
  log: "Account A-104 ready. Two concurrent -300 and -250 transfers queued to test FOR UPDATE locking.",
};

const FINAL_STATE: BankingSimState = {
  phase: 3,
  balance: 450,
  tx1: "committed",
  tx2: "committed",
  log: "Both stored procedures committed sequentially. Final balance: 450.00 (zero lost updates).",
};

export function BankingSim() {
  const reducedMotion = usePrefersReducedMotion();
  const [state, setState] = useState<BankingSimState>(() =>
    reducedMotion ? FINAL_STATE : INITIAL_STATE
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

  const emitEdgeRipple = (strength = 0.6) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    pondStore.ripple(rect.right - 24, rect.top + rect.height * 0.5, strength, "emerald");
  };

  const fireTransfers = () => {
    clearTimers();
    if (reducedMotion) {
      setState(FINAL_STATE);
      setRunning(false);
      pondStore.celebrateProject("banking");
      return;
    }

    setRunning(true);
    emitEdgeRipple(0.55);
    setState({
      phase: 1,
      balance: 1000,
      tx1: "locked",
      tx2: "queued",
      log: "TX-01 acquired MySQL ROW_LOCK (FOR UPDATE). TX-02 is queued waiting on lock.",
    });

    const t1 = window.setTimeout(() => {
      emitEdgeRipple(0.65);
      setState({
        phase: 2,
        balance: 700,
        tx1: "committed",
        tx2: "locked",
        log: "TX-01 committed (-300 → 700) and released lock. TX-02 acquired ROW_LOCK.",
      });
    }, 850);

    const t2 = window.setTimeout(() => {
      setState(FINAL_STATE);
      setRunning(false);
      pondStore.celebrateProject("banking");
    }, 1700);

    timersRef.current.push(t1, t2);
  };

  const isDone = state.phase === 3;

  const badgeStyle = (status: BankingTxStatus) => {
    switch (status) {
      case "locked":
        return "border-[var(--emerald-border)] bg-[var(--emerald-dim)] text-[var(--emerald)]";
      case "queued":
        return "border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]";
      case "committed":
        return "border-[var(--emerald-border)] bg-[var(--emerald)]/20 text-[var(--emerald)]";
      default:
        return "border-[var(--border)] bg-[var(--bg-surface)] text-[var(--text-muted)]";
    }
  };

  return (
    <div
      ref={containerRef}
      aria-label="Banking-System concurrent ACID transfer simulation"
      className="rounded border border-[var(--border)] bg-[var(--bg)] p-4 sm:p-5 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--border)]">
        <div className="inline-flex items-center gap-2 font-mono text-xs text-[var(--text-secondary)]">
          <Lock className="h-3.5 w-3.5 text-[var(--emerald)]" />
          <span>mysql-stored-proc · FOR UPDATE</span>
        </div>

        <button
          type="button"
          onClick={fireTransfers}
          disabled={running}
          className="inline-flex items-center gap-1.5 rounded border border-[var(--emerald-border)] bg-[var(--emerald-dim)] px-3 py-1.5 font-mono text-xs text-[var(--emerald)] hover:bg-[var(--emerald)]/20 disabled:opacity-50 transition-colors"
        >
          {isDone ? (
            <>
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Replay transfers</span>
            </>
          ) : (
            <>
              <Play className="h-3.5 w-3.5" />
              <span>{running ? "Executing..." : "Fire two transfers"}</span>
            </>
          )}
        </button>
      </div>

      {/* Ledger Balance */}
      <div className="rounded border border-[var(--border)] bg-[var(--bg-surface)] px-4 py-3 flex items-center justify-between">
        <div>
          <div className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
            Account A-104 Balance
          </div>
          <div className="font-mono text-2xl font-semibold text-[var(--text-primary)]">
            {state.balance.toFixed(2)}
          </div>
        </div>
        <div className="font-mono text-[11px] text-[var(--text-muted)] text-right">
          <div>Start: 1000.00</div>
          <div>Expected: 450.00</div>
        </div>
      </div>

      {/* Concurrent Transactions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 font-mono text-xs">
        <div className="rounded border border-[var(--border)] bg-[var(--bg-surface)] p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[var(--text-primary)]">TX-01 (-300.00)</span>
            <span
              className={cn(
                "px-2 py-0.5 rounded border text-[10px] uppercase tracking-wider",
                badgeStyle(state.tx1)
              )}
            >
              {state.tx1}
            </span>
          </div>
          <div className="text-[11px] text-[var(--text-muted)]">
            CALL transfer_funds(&apos;A-104&apos;, 300)
          </div>
        </div>

        <div className="rounded border border-[var(--border)] bg-[var(--bg-surface)] p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[var(--text-primary)]">TX-02 (-250.00)</span>
            <span
              className={cn(
                "px-2 py-0.5 rounded border text-[10px] uppercase tracking-wider",
                badgeStyle(state.tx2)
              )}
            >
              {state.tx2}
            </span>
          </div>
          <div className="text-[11px] text-[var(--text-muted)]">
            CALL transfer_funds(&apos;A-104&apos;, 250)
          </div>
        </div>
      </div>

      <p
        aria-live="polite"
        className="font-mono text-[11px] text-[var(--text-secondary)] border-t border-[var(--border)] pt-3"
      >
        {state.log}
      </p>
    </div>
  );
}
