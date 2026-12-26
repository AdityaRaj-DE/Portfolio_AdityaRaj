"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowUpRight, ChevronDown, ChevronUp } from "lucide-react";
import { PROJECTS } from "@/content/portfolio";
import type { ProjectItem, SimulationId } from "@/types/portfolio";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { DotUpSim } from "@/components/simulations/DotUpSim";
import { BankingSim } from "@/components/simulations/BankingSim";
import { RideHiveSim } from "@/components/simulations/RideHiveSim";
import { InventorySim } from "@/components/simulations/InventorySim";
import { usePrefersReducedMotion } from "@/lib/use-reduced-motion";
import { cn } from "@/lib/cn";

gsap.registerPlugin(ScrollTrigger);

function ProjectSimulation({ id }: { id: SimulationId }) {
  switch (id) {
    case "dotup":
      return <DotUpSim />;
    case "banking":
      return <BankingSim />;
    case "ridehive":
      return <RideHiveSim />;
    case "inventory":
      return <InventorySim />;
  }
}

function CaseStudyPanel({
  project,
  expanded,
  onToggle,
}: {
  project: ProjectItem;
  expanded: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="pt-3 border-t border-[var(--border)]">
      <button
        type="button"
        aria-expanded={expanded}
        onClick={onToggle}
        className="inline-flex items-center gap-1.5 font-mono text-xs text-[var(--text-secondary)] hover:text-[var(--emerald)] transition-colors"
      >
        <span>{expanded ? "Hide case study" : "Read case study"}</span>
        {expanded ? (
          <ChevronUp className="h-3.5 w-3.5" />
        ) : (
          <ChevronDown className="h-3.5 w-3.5" />
        )}
      </button>

      {expanded && (
        <div className="mt-4 space-y-3 text-sm text-[var(--text-secondary)] leading-relaxed">
          <div>
            <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--emerald)] block mb-0.5">
              Problem
            </span>
            <p>{project.caseStudy.problem}</p>
          </div>
          <div>
            <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--emerald)] block mb-0.5">
              Key decision
            </span>
            <p>{project.caseStudy.keyDecision}</p>
          </div>
          <div>
            <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--emerald)] block mb-0.5">
              How it works
            </span>
            <p>{project.caseStudy.howItWorks}</p>
          </div>
        </div>
      )}
    </div>
  );
}

export function Projects() {
  const [activeId, setActiveId] = useState<SimulationId>("dotup");
  const [expandedMap, setExpandedMap] = useState<Record<SimulationId, boolean>>({
    dotup: false,
    banking: false,
    ridehive: false,
    inventory: false,
  });

  const sectionRef = useRef<HTMLElement>(null);
  const stageWrapperRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<Record<SimulationId, HTMLElement | null>>({
    dotup: null,
    banking: null,
    ridehive: null,
    inventory: null,
  });

  const reducedMotion = usePrefersReducedMotion();
  const activeProject =
    PROJECTS.find((p) => p.id === activeId) ?? PROJECTS[0];

  const toggleCaseStudy = (id: SimulationId) => {
    setExpandedMap((prev) => ({ ...prev, [id]: !prev[id] }));
    window.setTimeout(() => ScrollTrigger.refresh(), 60);
  };

  useEffect(() => {
    const onSelectEvent = (e: Event) => {
      const detail = (e as CustomEvent<SimulationId>).detail;
      if (detail) {
        setActiveId(detail);
      }
    };
    window.addEventListener("portfolio:select-project", onSelectEvent);
    return () =>
      window.removeEventListener("portfolio:select-project", onSelectEvent);
  }, []);

  useEffect(() => {
    if (reducedMotion || !sectionRef.current || !stageWrapperRef.current) return;

    const mm = gsap.matchMedia();
    const ctx = gsap.context(() => {
      mm.add("(min-width: 1024px)", () => {
        ScrollTrigger.create({
          trigger: sectionRef.current,
          start: "top top+=84",
          end: "bottom bottom-=80",
          pin: stageWrapperRef.current,
          pinSpacing: false,
        });

        PROJECTS.forEach((project) => {
          const card = cardRefs.current[project.id];
          if (!card) return;
          ScrollTrigger.create({
            trigger: card,
            start: "top center",
            end: "bottom center",
            onEnter: () => setActiveId(project.id),
            onEnterBack: () => setActiveId(project.id),
          });
        });
      });
    }, sectionRef);

    return () => {
      ctx.revert();
      mm.revert();
    };
  }, [reducedMotion]);

  return (
    <section
      id="projects"
      ref={sectionRef}
      className="relative py-24 sm:py-32 pl-10 pr-6 sm:pl-16 sm:pr-10 lg:px-10 mx-auto max-w-6xl"
    >
      <div className="space-y-4 mb-14">
        <SectionLabel index="03" label="PROJECTS" />
        <h2 className="text-3xl sm:text-5xl font-semibold tracking-tight text-[var(--text-primary)] max-w-2xl">
          Systems you can inspect and run.
        </h2>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
        {/* Left: Project list + case studies */}
        <div className="lg:col-span-5 space-y-6">
          {PROJECTS.map((project) => {
            const isActive = project.id === activeId;
            const isExpanded = expandedMap[project.id];

            return (
              <article
                key={project.id}
                ref={(el) => {
                  cardRefs.current[project.id] = el;
                }}
                className={cn(
                  "rounded border p-6 space-y-4 transition-colors",
                  isActive
                    ? "border-[var(--emerald-border)] bg-[var(--bg-surface)]"
                    : "border-[var(--border)] bg-[var(--bg-surface)]/55 hover:border-[var(--border-strong)]"
                )}
              >
                <div className="flex items-start justify-between gap-4">
                  <button
                    type="button"
                    onClick={() => setActiveId(project.id)}
                    className="text-left group"
                  >
                    <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--emerald)] block mb-1">
                      {project.index} / {project.tagline}
                    </span>
                    <h3 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)] group-hover:text-[var(--emerald)] transition-colors">
                      {project.name}
                    </h3>
                  </button>

                  <div className="flex items-center gap-2 shrink-0 font-mono text-xs">
                    <a
                      href={project.repoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${project.name} GitHub repository`}
                      className="inline-flex items-center gap-1 rounded border border-[var(--border)] px-2.5 py-1 text-[var(--text-secondary)] hover:border-[var(--emerald-border)] hover:text-[var(--emerald)] transition-colors"
                    >
                      <span>Repo</span>
                      <ArrowUpRight className="h-3 w-3" />
                    </a>
                    {project.liveUrl && (
                      <a
                        href={project.liveUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${project.name} live site`}
                        className="inline-flex items-center gap-1 rounded border border-[var(--emerald-border)] bg-[var(--emerald-dim)] px-2.5 py-1 text-[var(--emerald)] hover:bg-[var(--emerald)]/20 transition-colors"
                      >
                        <span>Live</span>
                        <ArrowUpRight className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                </div>

                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                  {project.summary}
                </p>

                {/* Stack pills */}
                <div className="flex flex-wrap gap-1.5">
                  {project.stack.map((tech) => (
                    <span
                      key={tech}
                      className="rounded border border-[var(--border)] bg-[var(--bg)] px-2 py-0.5 font-mono text-[11px] text-[var(--text-muted)]"
                    >
                      {tech}
                    </span>
                  ))}
                </div>

                {/* Mobile inline simulation */}
                <div className="lg:hidden pt-2">
                  <ProjectSimulation id={project.id} />
                </div>

                <CaseStudyPanel
                  project={project}
                  expanded={isExpanded}
                  onToggle={() => toggleCaseStudy(project.id)}
                />
              </article>
            );
          })}
        </div>

        {/* Right: Desktop pinned live simulation stage */}
        <div className="hidden lg:block lg:col-span-7">
          <div ref={stageWrapperRef}>
            <div className="rounded border border-[var(--border-strong)] bg-[var(--bg-surface)] p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[var(--border)]">
                <div>
                  <div className="font-mono text-[11px] uppercase tracking-wider text-[var(--emerald)]">
                    Live Stage · {activeProject.index}
                  </div>
                  <div className="text-xl font-semibold text-[var(--text-primary)]">
                    {activeProject.name}
                  </div>
                </div>

                <div
                  role="tablist"
                  aria-label="Select project simulation"
                  className="inline-flex gap-1.5"
                >
                  {PROJECTS.map((p) => {
                    const selected = p.id === activeProject.id;
                    return (
                      <button
                        key={p.id}
                        role="tab"
                        type="button"
                        aria-selected={selected}
                        onClick={() => setActiveId(p.id)}
                        className={cn(
                          "px-2.5 py-1 rounded border font-mono text-[11px] transition-colors",
                          selected
                            ? "border-[var(--emerald-border)] bg-[var(--emerald-dim)] text-[var(--emerald)]"
                            : "border-[var(--border)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                        )}
                      >
                        {p.index}
                      </button>
                    );
                  })}
                </div>
              </div>

              <ProjectSimulation id={activeProject.id} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
