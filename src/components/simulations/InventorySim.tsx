"use client";

import { useRef, useState } from "react";
import { FileText, Plus, Shield } from "lucide-react";
import { pondStore } from "@/components/pond/pondStore";
import { cn } from "@/lib/cn";
import type {
  InventoryRole,
  InventoryStockRow,
  InventoryStockStatus,
} from "@/types/portfolio";

const INITIAL_STOCK: InventoryStockRow[] = [
  { sku: "INV-101", name: "Thermal Barcode Labels", qty: 8 },
  { sku: "INV-204", name: "RJ45 Patch Cables", qty: 64 },
  { sku: "INV-309", name: "NFC Asset Tags", qty: 145 },
];

function classifyStock(qty: number): InventoryStockStatus {
  if (qty <= 10) return "low";
  if (qty <= 100) return "healthy";
  return "overstock";
}

export function InventorySim() {
  const [role, setRole] = useState<InventoryRole>("Admin");
  const [rows, setRows] = useState<InventoryStockRow[]>(INITIAL_STOCK);
  const [reportGenerated, setReportGenerated] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const isAdmin = role === "Admin";

  const emitEdgeRipple = (strength = 0.55) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    pondStore.ripple(rect.right - 24, rect.top + rect.height * 0.5, strength, "emerald");
  };

  const adjustQty = (sku: string, delta: number) => {
    if (!isAdmin) return;
    setRows((prev) =>
      prev.map((row) =>
        row.sku === sku ? { ...row, qty: Math.max(0, row.qty + delta) } : row
      )
    );
    setReportGenerated(false);
    emitEdgeRipple(0.45);
  };

  const totalUnits = rows.reduce((sum, r) => sum + r.qty, 0);
  const lowCount = rows.filter((r) => classifyStock(r.qty) === "low").length;

  return (
    <div
      ref={containerRef}
      aria-label="Smart Inventory RBAC role toggle simulation"
      className="rounded border border-[var(--border)] bg-[var(--bg)] p-4 sm:p-5 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--border)]">
        <div className="inline-flex items-center gap-2 font-mono text-xs text-[var(--text-secondary)]">
          <Shield className="h-3.5 w-3.5 text-[var(--emerald)]" />
          <span>RBAC · {isAdmin ? "Write + Read" : "Read-only"}</span>
        </div>

        {/* Role toggle */}
        <div
          role="group"
          aria-label="Select user role"
          className="inline-flex rounded border border-[var(--border)] bg-[var(--bg-surface)] p-0.5 font-mono text-xs"
        >
          {(["Admin", "Manager"] as const).map((r) => {
            const active = role === r;
            return (
              <button
                key={r}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setRole(r);
                  emitEdgeRipple(0.55);
                }}
                className={cn(
                  "px-3 py-1 rounded-sm transition-colors",
                  active
                    ? "bg-[var(--emerald-dim)] text-[var(--emerald)]"
                    : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                )}
              >
                {r}
              </button>
            );
          })}
        </div>
      </div>

      {/* Deterministic classification table */}
      <div className="space-y-2 font-mono text-xs">
        {rows.map((row) => {
          const status = classifyStock(row.qty);
          return (
            <div
              key={row.sku}
              className="rounded border border-[var(--border)] bg-[var(--bg-surface)] px-3 py-2.5 flex flex-wrap items-center justify-between gap-2"
            >
              <div>
                <div className="text-[var(--text-primary)]">{row.name}</div>
                <div className="text-[11px] text-[var(--text-muted)]">
                  {row.sku} · qty: {row.qty} ·{" "}
                  <span
                    className={
                      status === "healthy"
                        ? "text-[var(--emerald)]"
                        : "text-[var(--text-secondary)]"
                    }
                  >
                    {status}
                  </span>
                </div>
              </div>

              {isAdmin ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => adjustQty(row.sku, 5)}
                    aria-label={`Add 5 units to ${row.name}`}
                    className="inline-flex items-center gap-1 rounded border border-[var(--emerald-border)] bg-[var(--emerald-dim)] px-2 py-1 text-[11px] text-[var(--emerald)] hover:bg-[var(--emerald)]/20"
                  >
                    <Plus className="h-3 w-3" />
                    <span>5</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => adjustQty(row.sku, -5)}
                    aria-label={`Remove 5 units from ${row.name}`}
                    className="rounded border border-[var(--border-strong)] px-2 py-1 text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  >
                    -5
                  </button>
                </div>
              ) : (
                <span className="text-[11px] text-[var(--text-muted)]">
                  Read-only
                </span>
              )}
            </div>
          );
        })}
      </div>

      {/* Grounded report bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[var(--border)] font-mono text-[11px]">
        <span className="text-[var(--text-secondary)]">
          Computed in code: {totalUnits} total units · {lowCount} low (≤10)
        </span>

        {isAdmin && (
          <button
            type="button"
            onClick={() => {
              setReportGenerated(true);
              pondStore.celebrateProject("inventory");
            }}
            className="inline-flex items-center gap-1.5 rounded border border-[var(--emerald-border)] bg-[var(--emerald-dim)] px-2.5 py-1 text-[var(--emerald)] hover:bg-[var(--emerald)]/20"
          >
            <FileText className="h-3 w-3" />
            <span>
              {reportGenerated ? "PDF grounded" : "Generate grounded PDF"}
            </span>
          </button>
        )}
      </div>
    </div>
  );
}
