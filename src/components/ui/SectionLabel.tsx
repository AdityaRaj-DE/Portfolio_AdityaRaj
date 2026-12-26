import { cn } from "@/lib/cn";
import type { SectionLabelProps } from "@/types/portfolio";

export function SectionLabel({ index, label, className }: SectionLabelProps) {
  return (
    <div
      className={cn(
        "inline-flex items-center gap-2.5 font-mono text-xs tracking-[0.18em] uppercase text-[var(--text-muted)]",
        className
      )}
    >
      <span
        aria-hidden="true"
        className="h-1.5 w-1.5 rounded-full bg-[var(--emerald)]"
      />
      <span className="text-[var(--emerald)]">{index}</span>
      <span aria-hidden="true">/</span>
      <span>{label}</span>
    </div>
  );
}
