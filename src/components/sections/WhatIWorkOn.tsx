"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { DOMAINS, PROJECTS, STACK_NODES } from "@/content/portfolio";
import type { DomainId } from "@/types/portfolio";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { pondStore } from "@/components/pond/pondStore";
import { EASE_CALM } from "@/lib/motion";
import { cn } from "@/lib/cn";

export function WhatIWorkOn() {
  const [selectedId, setSelectedId] = useState<DomainId>("backend");
  const [hoveredTech, setHoveredTech] = useState<string | null>(null);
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
    pondStore.setActiveDomain(selectedId);
  }, [selectedId]);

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

  const handleSelectDomain = (
    id: DomainId,
    el?: HTMLElement | null
  ) => {
    setSelectedId(id);
    setClickLocked(true);
    window.setTimeout(() => setClickLocked(false), 900);

    if (el) {
      const rect = el.getBoundingClientRect();
      pondStore.ripple(
        rect.left + rect.width * 0.5,
        rect.top + rect.height * 0.5,
        0.75,
        "emerald"
      );
    }
  };

  const getUsedInProjects = (tech: string): string => {
    const names = PROJECTS.filter((p) => p.stack.includes(tech)).map(
      (p) => p.name
    );
    return names.length > 0 ? names.join(", ") : activeDomain.projectName;
  };

  return (
    <section
      id="work"
      className="relative py-24 sm:py-32 pl-10 pr-6 sm:pl-16 sm:pr-10 lg:px-10 mx-auto max-w-6xl"
    >
      <div className="space-y-4 mb-12">
        <SectionLabel index="02" label="WHAT I WORK ON" />
        <h2 className="text-3xl sm:text-5xl font-semibold tracking-tight text-[var(--text-primary)] max-w-2xl">
          Four domains, connected to real systems.
        </h2>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
        {/* Left: Sticky interactive system map & domain lily pads */}
        <div className="lg:col-span-7 lg:sticky lg:top-24 order-2 lg:order-1">
          <div
            data-pond-panel
            className="pond-panel p-6 sm:p-8 space-y-6"
          >
            {/* 4 Domain Lily Pads (2x2 on mobile, 2x2 on desktop) */}
            <div className="grid grid-cols-2 gap-3">
              {DOMAINS.map((domain, idx) => {
                const isSelected = domain.id === selectedId;
                return (
                  <button
                    key={domain.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={(e) => handleSelectDomain(domain.id, e.currentTarget)}
                    className={cn(
                      "rounded-xl border p-3.5 text-left transition-all duration-300",
                      isSelected
                        ? "border-[var(--emerald-border)] bg-[var(--emerald-dim)] scale-[1.01]"
                        : "border-[var(--border)] bg-[var(--bg)]/50 opacity-70 hover:opacity-100 hover:border-[var(--border-strong)]"
                    )}
                  >
                    <div className="font-mono text-[10px] uppercase tracking-wider text-[var(--emerald)]">
                      Pad 0{idx + 1}
                    </div>
                    <div className="text-sm font-semibold text-[var(--text-primary)] mt-0.5">
                      {domain.title}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Active Domain Header + Proof Link */}
            <div className="flex flex-wrap items-center justify-between gap-3 py-4 border-y border-[var(--border)]">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeDomain.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.25, ease: EASE_CALM }}
                >
                  <div className="font-mono text-[11px] uppercase tracking-wider text-[var(--emerald)]">
                    Mindset · {activeDomain.mindset}
                  </div>
                  <div className="text-lg font-semibold text-[var(--text-primary)]">
                    {activeDomain.title}
                  </div>
                </motion.div>
              </AnimatePresence>

              <a
                href="#projects"
                onClick={() => {
                  pondStore.setActiveProject(activeDomain.projectSlug);
                  window.dispatchEvent(
                    new CustomEvent("portfolio:select-project", {
                      detail: activeDomain.projectSlug,
                    })
                  );
                }}
                className="inline-flex items-center gap-1.5 rounded border border-[var(--koi-orange-border)] bg-[var(--koi-orange-dim)] px-3 py-1.5 font-mono text-xs text-[var(--koi-orange)] hover:bg-[var(--koi-orange)]/25 transition-colors"
              >
                <span>Proof: {activeDomain.projectName}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </a>
            </div>

            {/* Staggered Tech Nodes */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                  Connected Technologies ({activeDomain.skills.length} of{" "}
                  {STACK_NODES.length})
                </span>

                <AnimatePresence mode="wait">
                  {hoveredTech && (
                    <motion.span
                      key={hoveredTech}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="font-mono text-[11px] text-[var(--emerald)]"
                    >
                      Used in: {getUsedInProjects(hoveredTech)}
                    </motion.span>
                  )}
                </AnimatePresence>
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={activeDomain.id}
                  initial="hidden"
                  animate="visible"
                  exit="hidden"
                  className="grid grid-cols-2 sm:grid-cols-3 gap-2.5"
                >
                  {STACK_NODES.map((node, idx) => {
                    const active = activeDomain.skills.includes(node.id);
                    return (
                      <motion.button
                        key={node.id}
                        type="button"
                        initial={{ opacity: 0, y: 6 }}
                        animate={{
                          opacity: active ? 1 : 0.35,
                          y: 0,
                        }}
                        transition={{
                          duration: 0.22,
                          delay: active ? idx * 0.04 : 0,
                          ease: EASE_CALM,
                        }}
                        onMouseEnter={() => setHoveredTech(node.id)}
                        onMouseLeave={() => setHoveredTech(null)}
                        onFocus={() => setHoveredTech(node.id)}
                        onBlur={() => setHoveredTech(null)}
                        className={cn(
                          "rounded-lg border px-3 py-2 font-mono text-xs text-left transition-colors flex items-center justify-between gap-2",
                          active
                            ? "border-[var(--emerald-border)] bg-[var(--emerald-dim)] text-[var(--text-primary)]"
                            : "border-[var(--border)] bg-[var(--bg)]/40 text-[var(--text-muted)]"
                        )}
                      >
                        <span className="truncate">{node.label}</span>
                        <span
                          aria-hidden="true"
                          className={cn(
                            "h-1.5 w-1.5 rounded-full shrink-0",
                            active
                              ? "bg-[var(--emerald)]"
                              : "bg-[var(--border-strong)]"
                          )}
                        />
                      </motion.button>
                    );
                  })}
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* Right: Domain narrative cards (alternate side) */}
        <div className="lg:col-span-5 space-y-4 order-1 lg:order-2">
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
                onClick={(e) => handleSelectDomain(domain.id, e.currentTarget)}
                className={cn(
                  "w-full text-left pond-panel p-5 transition-colors",
                  isSelected
                    ? "border-[var(--emerald-border)]"
                    : "opacity-80 hover:opacity-100"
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

                <h3 className="text-xl font-semibold tracking-tight mb-2 text-[var(--text-primary)]">
                  {domain.title}
                </h3>

                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                  {domain.description}
                </p>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
