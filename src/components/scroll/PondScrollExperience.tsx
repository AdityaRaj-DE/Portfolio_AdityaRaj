"use client";

import { useState, useSyncExternalStore, type MouseEvent } from "react";
import { Check, Copy, ExternalLink, GitBranch } from "lucide-react";
import {
  PORTFOLIO_PROFILE,
  PROJECTS,
  SCROLL_COPY,
  STACK_NODES,
} from "@/content/portfolio";
import { usePrefersReducedMotion } from "@/lib/use-reduced-motion";
import { useScrollStage } from "@/lib/use-scroll-stage";
import { useAsciiScramble } from "@/lib/use-ascii-scramble";
import { pondStore } from "@/components/pond/pondStore";
import { AsciiWordArt } from "@/components/scroll/AsciiWordArt";
import type { AsciiHeadingKey, SimulationId } from "@/types/portfolio";

const SKILL_PAD_ITEMS = STACK_NODES.slice(0, 12);

const PAD_SLOT_CLASSES = [
  "pad-slot-0",
  "pad-slot-1",
  "pad-slot-2",
  "pad-slot-3",
  "pad-slot-4",
  "pad-slot-5",
  "pad-slot-6",
  "pad-slot-7",
  "pad-slot-8",
  "pad-slot-9",
  "pad-slot-10",
  "pad-slot-11",
] as const;

const PROJECT_SLOT_CLASSES = [
  "project-slot-0",
  "project-slot-1",
  "project-slot-2",
  "project-slot-3",
] as const;

export function PondScrollExperience() {
  const reducedMotion = usePrefersReducedMotion();
  const stage = useScrollStage(reducedMotion);
  const pondSnapshot = useSyncExternalStore(
    pondStore.subscribe,
    pondStore.getSnapshot,
    pondStore.getSnapshot
  );
  const currentYear = useSyncExternalStore(
    () => () => {},
    () => new Date().getFullYear(),
    () => 2026
  );
  const [activeSkillId, setActiveSkillId] = useState<string>(
    SKILL_PAD_ITEMS[0].id
  );
  const [activeProjectId, setActiveProjectId] = useState<SimulationId>("dotup");
  const [copied, setCopied] = useState(false);

  const activeProject =
    PROJECTS.find((p) => p.id === activeProjectId) ?? PROJECTS[0];

  const headingKey: AsciiHeadingKey =
    stage === "projects" ? activeProject.id : stage;

  const targetTitle =
    stage === "hello"
      ? "Hello."
      : stage === "intro"
        ? PORTFOLIO_PROFILE.headline
        : stage === "skills"
          ? "What I work with"
          : stage === "projects"
            ? activeProject.name
            : PORTFOLIO_PROFILE.closingLine;

  const targetSubtitle =
    stage === "hello"
      ? SCROLL_COPY.helloHint
      : stage === "intro"
        ? PORTFOLIO_PROFILE.subheadline
        : stage === "skills"
          ? SCROLL_COPY.skillsSub
          : stage === "projects"
            ? SCROLL_COPY.projectsSub
            : PORTFOLIO_PROFILE.closingSubline;

  const scrambledLabel = useAsciiScramble(
    SCROLL_COPY.labels[stage],
    stage,
    reducedMotion,
    340
  );
  const scrambledSubtitle = useAsciiScramble(
    targetSubtitle,
    `${stage}-${activeProject.id}`,
    reducedMotion,
    380
  );

  const handleSkillClick = (
    skillId: string,
    e: MouseEvent<HTMLButtonElement>
  ) => {
    setActiveSkillId(skillId);
    const rect = e.currentTarget.getBoundingClientRect();
    pondStore.ripple(
      rect.left + rect.width * 0.5,
      rect.top + rect.height * 0.5,
      0.75,
      "emerald"
    );
  };

  const handleProjectClick = (
    projectId: SimulationId,
    e: MouseEvent<HTMLButtonElement>
  ) => {
    setActiveProjectId(projectId);
    pondStore.setActiveProject(projectId);
    const rect = e.currentTarget.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    pondStore.ripple(cx, cy, 0.9, "emerald");
    pondStore.attractTo(cx, cy, projectId);
  };

  const handleCopyEmail = async (e: MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    pondStore.ripple(
      rect.left + rect.width * 0.5,
      rect.top + rect.height * 0.5,
      1.0,
      "emerald"
    );
    try {
      await navigator.clipboard.writeText(PORTFOLIO_PROFILE.email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      window.location.href = `mailto:${PORTFOLIO_PROFILE.email}`;
    }
  };

  const showSkillPads = stage === "skills";
  const showProjectPads = stage === "projects";

  return (
    <div className="relative">
      {/* Fixed viewport stage: text transforms in place without scrolling off-screen */}
      <div className="fixed inset-0 z-10 pointer-events-none flex items-center justify-center px-5">
        {/* Popped-out Skill Lily Pads */}
        <div
          aria-hidden={!showSkillPads}
          className="fixed inset-0 pointer-events-none"
        >
          {SKILL_PAD_ITEMS.map((skill, idx) => {
            const isSelected = skill.id === activeSkillId;
            return (
              <button
                key={skill.id}
                type="button"
                tabIndex={showSkillPads ? 0 : -1}
                onClick={(e) => handleSkillClick(skill.id, e)}
                aria-label={skill.label}
                className={`ascii-lilypad ${PAD_SLOT_CLASSES[idx]} px-3.5 py-2 sm:px-4 sm:py-2.5 font-mono text-[11px] sm:text-xs tracking-wide text-[var(--text-primary)] ${
                  showSkillPads
                    ? "ascii-lilypad-visible pointer-events-auto opacity-100 scale-100"
                    : "pointer-events-none opacity-0 scale-50"
                } ${isSelected ? "ascii-lilypad-active" : ""}`}
              >
                {skill.label}
              </button>
            );
          })}
        </div>

        {/* Popped-out Project Lily Pads */}
        <div
          aria-hidden={!showProjectPads}
          className="fixed inset-0 pointer-events-none"
        >
          {PROJECTS.map((project, idx) => {
            const isSelected = project.id === activeProjectId;
            return (
              <button
                key={project.id}
                type="button"
                tabIndex={showProjectPads ? 0 : -1}
                onClick={(e) => handleProjectClick(project.id, e)}
                aria-label={project.name}
                className={`ascii-lilypad ${PROJECT_SLOT_CLASSES[idx]} px-4 py-2.5 sm:px-5 sm:py-3 font-mono text-xs sm:text-sm tracking-wide text-[var(--text-primary)] ${
                  showProjectPads
                    ? "ascii-lilypad-visible pointer-events-auto opacity-100 scale-100"
                    : "pointer-events-none opacity-0 scale-50"
                } ${isSelected ? "ascii-lilypad-active" : ""}`}
              >
                {project.name}
              </button>
            );
          })}
        </div>

        {/* Centered ASCII Text Stage: heading anchored at a fixed position */}
        <section
          aria-live="polite"
          className="fixed top-[22vh] sm:top-[24vh] left-1/2 -translate-x-1/2 z-20 max-w-xl w-full px-5 text-center select-none"
        >
          <p className="font-mono text-xs sm:text-sm tracking-[0.28em] uppercase text-[var(--emerald)] mb-2">
            {scrambledLabel}
          </p>

          <h1 className="h-[110px] sm:h-[175px] flex items-center justify-center">
            <span className="sr-only">{targetTitle}</span>
            <AsciiWordArt
              headingKey={headingKey}
              reducedMotion={reducedMotion}
            />
          </h1>

          <p className="mt-2 font-mono text-base sm:text-lg text-[var(--text-secondary)] max-w-md mx-auto drop-shadow-[0_2px_10px_rgba(2,12,14,0.9)]">
            {scrambledSubtitle}
          </p>

          {stage === "hello" && (
            <p
              className={`mt-6 font-mono text-xs text-[var(--text-muted)] transition-opacity duration-700 ${
                pondSnapshot.hasFed ? "opacity-0" : "opacity-80"
              }`}
            >
              click the water to feed the koi
            </p>
          )}

          {stage === "projects" && (
            <div className="mt-4 space-y-2.5 pointer-events-auto">
              <p className="font-mono text-sm sm:text-base leading-relaxed text-[var(--text-secondary)] max-w-md mx-auto drop-shadow-[0_2px_10px_rgba(2,12,14,0.95)]">
                {activeProject.summary}
              </p>

              <p className="font-mono text-xs sm:text-sm text-[var(--text-muted)]">
                {activeProject.stack.join(" · ")}
              </p>

              <div className="flex items-center justify-center gap-4 pt-1">
                <a
                  href={activeProject.repoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Open ${activeProject.name} on GitHub`}
                  className="inline-flex items-center gap-1.5 font-mono text-sm text-[var(--emerald)] hover:underline"
                >
                  <GitBranch className="w-4 h-4" />
                  {SCROLL_COPY.repoLabel}
                </a>
                {activeProject.liveUrl && (
                  <a
                    href={activeProject.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Open ${activeProject.name} live`}
                    className="inline-flex items-center gap-1.5 font-mono text-sm text-[var(--koi-orange)] hover:underline"
                  >
                    <ExternalLink className="w-4 h-4" />
                    {SCROLL_COPY.liveLabel}
                  </a>
                )}
              </div>
            </div>
          )}

          {stage === "contact" && (
            <div className="mt-5 flex flex-col items-center gap-3 pointer-events-auto">
              <button
                type="button"
                onClick={handleCopyEmail}
                aria-label="Copy email address"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[var(--emerald-border)] bg-[var(--panel-bg)] font-mono text-sm sm:text-base text-[var(--text-primary)] hover:border-[var(--emerald)] transition-colors"
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4 text-[var(--emerald)]" />
                    <span>{SCROLL_COPY.copiedLabel}</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 text-[var(--emerald)]" />
                    <span>{SCROLL_COPY.emailLabel}</span>
                  </>
                )}
              </button>

              <div className="flex items-center gap-5 font-mono text-sm text-[var(--text-secondary)]">
                {PORTFOLIO_PROFILE.socials.map((s) => (
                  <a
                    key={s.label}
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-[var(--emerald)] transition-colors"
                  >
                    {s.label}
                  </a>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Minimal quiet footer */}
        <footer className="fixed bottom-4 left-1/2 -translate-x-1/2 z-10 pointer-events-none font-mono text-xs text-[var(--text-muted)] opacity-70">
          {PORTFOLIO_PROFILE.name} · {currentYear}
        </footer>
      </div>

      {/* Smooth vertical scroll track driving the 5 in-place ASCII stages */}
      <div aria-hidden="true" className="h-[500vh] w-full pointer-events-none" />
    </div>
  );
}
