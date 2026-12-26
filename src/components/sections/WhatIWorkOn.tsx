"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import { DOMAINS, STACK_NODES } from "@/content/portfolio";
import type { DomainId } from "@/types/portfolio";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { cn } from "@/lib/cn";

export function WhatIWorkOn() {
  const [selectedId, setSelectedId] = useState<DomainId>("backend");
  const [clickLocked, setClickLocked] = useState(false);
  const domainRefs = useRef<Record<DomainId, HTMLButtonElement | null>>({
    backend: null,
    distributed: null,
    tooling: null,
    fullstack: null,
  });

  const activeDomain =
    DOMAINS.find((d) => d.id === selectedId) ?? DOMAINS[0];

  useEffect(() => {
    if (typeof window === "undefined" || window.innerWidth < 1024) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (clickLocked) return;
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const id = entry.target.getAttribute("data-domain") as DomainId | null;
            if (id) setSelectedId(id);
          }
        }
      },
      { rootMargin: "-35% 0px -45% 0px", threshold: 0.1 }
    );

    for (const domain of DOMAINS) {
      const el = domainRefs.current[domain.id];
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
  }, [clickLocked]);

  const handleSelectDomain = (id: DomainId) => {
    setSelectedId(id);
    setClickLocked(true);
    window.setTimeout(() => setClickLocked(false), 900);
  };

  return (
    <section
      id="work"
      className="relative py-24 sm:py-32 pl-10 pr-6 sm:pl-16 sm:pr-10 lg:px-10 mx-auto max-w-6xl"
    >
      <div className="space-y-4 mb-14">
        <SectionLabel index="02" label="WHAT I WORK ON" />
        <h2 className="text-3xl sm:text-5xl font-semibold tracking-tight text-[var(--text-primary)] max-w-2xl">
          Four domains, connected to real systems.
        </h2>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
        {/* Left: Domain selector list */}
        <div className="lg:col-span-5 space-y-4">
          {DOMAINS.map((domain, idx) => {
            const isSelected = domain.id === selectedId;
            return (
              <button
                key={domain.id}
                ref={(el) => {
                  domainRefs.current[domain.id] = el;
                }}
                data-domain={domain.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => handleSelectDomain(domain.id)}
                className={cn(
                  "w-full text-left rounded border p-5 transition-colors",
                  isSelected
                    ? "border-[var(--emerald-border)] bg-[var(--bg-surface)]"
                    : "border-[var(--border)] bg-transparent hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface)]/50"
                )}
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--emerald)]">
                    0{idx + 1} / {domain.mindset}
                  </span>
                  <span className="font-mono text-[11px] text-[var(--text-muted)]">
                    {domain.projectName}
                  </span>
                </div>

                <h3
                  className={cn(
                    "text-xl font-semibold tracking-tight mb-2 transition-colors",
                    isSelected
                      ? "text-[var(--text-primary)]"
                      : "text-[var(--text-secondary)]"
                  )}
                >
                  {domain.title}
                </h3>

                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                  {domain.description}
                </p>
              </button>
            );
          })}
        </div>

        {/* Right: Sticky interactive system map */}
        <div className="lg:col-span-7 lg:sticky lg:top-24">
          <div className="rounded border border-[var(--border)] bg-[var(--bg-surface)] p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[var(--border)]">
              <div>
                <div className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                  Active Domain
                </div>
                <div className="text-lg font-semibold text-[var(--text-primary)]">
                  {activeDomain.title}
                </div>
              </div>

              <a
                href="#projects"
                onClick={() => {
                  window.dispatchEvent(
                    new CustomEvent("portfolio:select-project", {
                      detail: activeDomain.projectSlug,
                    })
                  );
                }}
                className="inline-flex items-center gap-1.5 rounded border border-[var(--emerald-border)] bg-[var(--emerald-dim)] px-3 py-1.5 font-mono text-xs text-[var(--emerald)] hover:bg-[var(--emerald)]/20 transition-colors"
              >
                <span>Proof: {activeDomain.projectName}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </a>
            </div>

            {/* Connected SVG + Stack Nodes */}
            <div>
              <div className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)] mb-3">
                Connected Technologies ({activeDomain.skills.length} of{" "}
                {STACK_NODES.length})
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {STACK_NODES.map((node) => {
                  const active = activeDomain.skills.includes(node.id);
                  return (
                    <div
                      key={node.id}
                      className={cn(
                        "rounded border px-3 py-2.5 font-mono text-xs transition-all duration-300 flex items-center justify-between gap-2",
                        active
                          ? "border-[var(--emerald-border)] bg-[var(--emerald-dim)] text-[var(--text-primary)]"
                          : "border-[var(--border)] bg-[var(--bg)]/40 text-[var(--text-muted)] opacity-40"
                      )}
                    >
                      <span className="truncate">{node.label}</span>
                      <span
                        aria-hidden="true"
                        className={cn(
                          "h-1.5 w-1.5 rounded-full shrink-0",
                          active ? "bg-[var(--emerald)]" : "bg-[var(--border-strong)]"
                        )}
                      />
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Proof routing footer */}
            <div className="pt-4 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-2 font-mono text-xs text-[var(--text-muted)]">
              <span>Mindset: {activeDomain.mindset}</span>
              <span className="text-[var(--emerald)]">
                {activeDomain.title} → {activeDomain.projectName}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
