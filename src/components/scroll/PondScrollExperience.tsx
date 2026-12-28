"use client";

import { useState, type MouseEvent } from "react";
import { Check, Copy, ExternalLink, GitBranch } from "lucide-react";
import {
  PORTFOLIO_PROFILE,
  PROJECTS,
  STACK_NODES,
} from "@/content/portfolio";
import { usePrefersReducedMotion } from "@/lib/use-reduced-motion";
import { useScrollStage } from "@/lib/use-scroll-stage";
import { useAsciiScramble } from "@/lib/use-ascii-scramble";
import { pondStore } from "@/components/pond/pondStore";
import { AsciiWordArt } from "@/components/scroll/AsciiWordArt";
import type { SimulationId } from "@/types/portfolio";

const SKILL_PAD_ITEMS = STACK_NODES.slice(0, 10);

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
] as const;

const PROJECT_SLOT_CLASSES = [
  "project-slot-0",
  "project-slot-1",
  "project-slot-2",
  "project-slot-3",
] as const;

const STAGE_LABEL_MAP = {
  hello: "00 / POND",
  intro: "01 / INTRO",
  skills: "02 / SKILLS",
  projects: "03 / PROJECTS",
  contact: "04 / CONTACT",
} as const;

export function PondScrollExperience() {
  const reducedMotion = usePrefersReducedMotion();
  const stage = useScrollStage(reducedMotion);
  const [activeSkillId, setActiveSkillId] = useState<string>(
    SKILL_PAD_ITEMS[0].id
  );
  const [activeProjectId, setActiveProjectId] = useState<SimulationId>("dotup");
  const [copied, setCopied] = useState(false);

  const activeProject =
    PROJECTS.find((p) => p.id === activeProjectId) ?? PROJECTS[0];
  const activeSkill =
    SKILL_PAD_ITEMS.find((s) => s.id === activeSkillId) ?? SKILL_PAD_ITEMS[0];

  const targetTitle =
    stage === "hello"
      ? "Hello"
      : stage === "intro"
        ? `I am ${PORTFOLIO_PROFILE.name}`
        : stage === "skills"
          ? "Systems & Stack"
          : stage === "projects"
            ? activeProject.name
            : "Contact me";

  const targetSubtitle =
    stage === "hello"
      ? "scroll down to explore"
      : stage === "intro"
        ? PORTFOLIO_PROFILE.headline
        : stage === "skills"
          ? `${activeSkill.label} · ${activeSkill.category}`
          : stage === "projects"
            ? activeProject.tagline
            : PORTFOLIO_PROFILE.closingLine;

  const scrambledLabel = useAsciiScramble(
    STAGE_LABEL_MAP[stage],
    stage,
    reducedMotion,
    340
  );
  const scrambledTitle = useAsciiScramble(
    targetTitle,
    `${stage}-${activeProject.id}`,
    reducedMotion,
    460
  );
  const scrambledSubtitle = useAsciiScramble(
    targetSubtitle,
    `${stage}-${activeProject.id}-${activeSkill.id}`,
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
                className={`ascii-lilypad ${PAD_SLOT_CLASSES[idx]} px-3.5 py-2 sm:px-4 sm:py-2.5 font-mono text-[11px] sm:text-xs tracking-wide text-[var(--text-primary)] ${
                  showSkillPads
                    ? "ascii-lilypad-visible pointer-events-auto opacity-100 scale-100"
                    : "pointer-events-none opacity-0 scale-50"
                } ${isSelected ? "ascii-lilypad-active" : ""}`}
              >
                <span className="text-[var(--emerald)] mr-1">+</span>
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
                className={`ascii-lilypad ${PROJECT_SLOT_CLASSES[idx]} px-4 py-2.5 sm:px-5 sm:py-3 font-mono text-xs sm:text-sm tracking-wide text-[var(--text-primary)] ${
                  showProjectPads
                    ? "ascii-lilypad-visible pointer-events-auto opacity-100 scale-100"
                    : "pointer-events-none opacity-0 scale-50"
                } ${isSelected ? "ascii-lilypad-active" : ""}`}
              >
                <span className="text-[var(--koi-orange)] mr-1.5">
                  {project.index}
                </span>
                {project.name}
              </button>
            );
          })}
        </div>

        {/* Centered ASCII Text Stage (no overlay cards, transforms in place) */}
        <section
          aria-live="polite"
          className="relative z-20 max-w-xl w-full text-center select-none"
        >
          <p className="font-mono text-[11px] sm:text-xs tracking-[0.28em] uppercase text-[var(--emerald)] mb-3">
            [ {scrambledLabel} ]
          </p>

          {stage === "hello" ? (
            <h1 className="flex justify-center">
              <span className="sr-only">Hello</span>
              <AsciiWordArt word="Hello" reducedMotion={reducedMotion} />
            </h1>
          ) : (
            <h1 className="font-mono font-semibold tracking-tight text-[var(--text-primary)] text-3xl sm:text-5xl transition-all duration-500 drop-shadow-[0_2px_12px_rgba(2,12,14,0.9)]">
              {scrambledTitle}
            </h1>
          )}

          <p className="mt-3 font-mono text-sm sm:text-base text-[var(--text-secondary)] drop-shadow-[0_2px_10px_rgba(2,12,14,0.9)]">
            ~ {scrambledSubtitle} ~
          </p>

          {stage === "intro" && (
            <p className="mt-4 font-mono text-xs sm:text-sm leading-relaxed text-[var(--text-secondary)] max-w-md mx-auto drop-shadow-[0_2px_10px_rgba(2,12,14,0.95)]">
              {PORTFOLIO_PROFILE.subheadline}
            </p>
          )}

          {stage === "skills" && (
            <p className="mt-4 font-mono text-xs sm:text-sm leading-relaxed text-[var(--text-muted)] max-w-md mx-auto drop-shadow-[0_2px_10px_rgba(2,12,14,0.95)]">
              Select a lily pad in the water to inspect a technology.
            </p>
          )}

          {stage === "projects" && (
            <div className="mt-4 space-y-3 pointer-events-auto">
              <p className="font-mono text-xs sm:text-sm leading-relaxed text-[var(--text-secondary)] max-w-md mx-auto drop-shadow-[0_2px_10px_rgba(2,12,14,0.95)]">
                {activeProject.summary}
              </p>

              <p className="font-mono text-[11px] text-[var(--text-muted)]">
                {activeProject.stack.join(" · ")}
              </p>

              <div className="flex items-center justify-center gap-4 pt-1">
                <a
                  href={activeProject.repoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-mono text-xs text-[var(--emerald)] hover:underline"
                >
                  <GitBranch className="w-3.5 h-3.5" />
                  Repository
                </a>
                {activeProject.liveUrl && (
                  <a
                    href={activeProject.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 font-mono text-xs text-[var(--koi-orange)] hover:underline"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Live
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
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[var(--emerald-border)] bg-[var(--panel-bg)] font-mono text-xs sm:text-sm text-[var(--text-primary)] hover:border-[var(--emerald)] transition-colors"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[var(--emerald)]" />
                    <span>copied {PORTFOLIO_PROFILE.email}</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-[var(--emerald)]" />
                    <span>{PORTFOLIO_PROFILE.email}</span>
                  </>
                )}
              </button>

              <div className="flex items-center gap-5 font-mono text-xs text-[var(--text-secondary)]">
                {PORTFOLIO_PROFILE.socials.map((s) => (
                  <a
                    key={s.label}
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-[var(--emerald)] transition-colors"
                  >
                    {s.label} ↗
                  </a>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Smooth vertical scroll track driving the 5 in-place ASCII stages */}
      <div aria-hidden="true" className="h-[500vh] w-full pointer-events-none" />
    </div>
  );
}
