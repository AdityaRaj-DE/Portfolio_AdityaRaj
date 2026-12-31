"use client";

import { useState, useSyncExternalStore, type MouseEvent } from "react";
import Image from "next/image";
import { Check, Copy, ExternalLink, GitBranch, X } from "lucide-react";
import {
  PORTFOLIO_PROFILE,
  PROJECTS,
  SCROLL_COPY,
} from "@/content/portfolio";
import { usePrefersReducedMotion } from "@/lib/use-reduced-motion";
import { useScrollStage } from "@/lib/use-scroll-stage";
import { useAsciiScramble } from "@/lib/use-ascii-scramble";
import { pondStore } from "@/components/pond/pondStore";
import { AsciiWordArt } from "@/components/scroll/AsciiWordArt";
import type { AsciiHeadingKey } from "@/types/portfolio";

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
  const [copied, setCopied] = useState(false);

  const openProjectItem =
    stage === "projects" && pondSnapshot.openProject
      ? PROJECTS.find((p) => p.id === pondSnapshot.openProject) ?? null
      : null;

  const headingKey: AsciiHeadingKey = stage;

  const targetTitle =
    stage === "hello"
      ? "Hello."
      : stage === "intro"
        ? PORTFOLIO_PROFILE.headline
        : stage === "projects"
          ? "Things I've built"
          : PORTFOLIO_PROFILE.closingLine;

  const targetSubtitle =
    stage === "hello"
      ? SCROLL_COPY.helloHint
      : stage === "intro"
        ? PORTFOLIO_PROFILE.subheadline
        : stage === "projects"
          ? SCROLL_COPY.projectsSub
          : PORTFOLIO_PROFILE.closingSubline;

  const scrambledSubtitle = useAsciiScramble(
    targetSubtitle,
    stage,
    reducedMotion,
    380
  );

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

  const showProjectPads = stage === "projects";

  if (pondSnapshot.displayMode) {
    return null;
  }

  return (
    <div className="relative">
      {/* Fixed viewport stage: text transforms in place without scrolling off-screen */}
      <div className="fixed inset-0 z-10 pointer-events-none flex items-center justify-center px-5">
        {/* Screen-reader & keyboard accessible project pad controls synced with PondCanvas */}
        {showProjectPads && (
          <div className="sr-only">
            {PROJECTS.map((project) => (
              <button
                key={project.id}
                type="button"
                onClick={() => pondStore.setOpenProject(project.id)}
              >
                {project.name}
              </button>
            ))}
          </div>
        )}

        {/* Centered ASCII Text Stage: fades smoothly when zoomed onto a project lily pad */}
        <section
          aria-live="polite"
          className={`fixed top-[22vh] sm:top-[24vh] left-1/2 -translate-x-1/2 z-20 max-w-xl w-full px-5 text-center select-none transition-opacity duration-500 ${
            openProjectItem ? "opacity-0 pointer-events-none" : "opacity-100"
          }`}
        >
          <h1 className="h-[110px] sm:h-[175px] flex items-center justify-center">
            <span className="sr-only">{targetTitle}</span>
            <AsciiWordArt
              headingKey={headingKey}
              reducedMotion={reducedMotion}
            />
          </h1>

          {stage !== "hello" && (
            <p className="mt-2 font-mono text-base sm:text-lg text-[var(--text-secondary)] max-w-md mx-auto drop-shadow-[0_2px_10px_rgba(2,12,14,0.9)]">
              {scrambledSubtitle}
            </p>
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

        {/* Zoomed Project Lily Pad Detail View with loop video */}
        {openProjectItem && (
          <div
            role="dialog"
            aria-label={openProjectItem.name}
            data-pond-panel
            className="relative z-30 max-w-xs sm:max-w-md w-full px-4 py-3 text-center pointer-events-auto transition-all duration-500"
          >
            {openProjectItem.videoUrl && (
              <div className="mb-2 mx-auto w-64 sm:w-80 overflow-hidden pond-video-pool opacity-90">
                {reducedMotion && openProjectItem.posterUrl ? (
                  <Image
                    src={openProjectItem.posterUrl}
                    alt={`${openProjectItem.name} preview`}
                    width={640}
                    height={360}
                    className="w-full aspect-video object-cover scale-110"
                  />
                ) : (
                  <video
                    key={openProjectItem.id}
                    src={openProjectItem.videoUrl}
                    poster={openProjectItem.posterUrl}
                    autoPlay
                    loop
                    muted
                    playsInline
                    className="w-full aspect-video object-cover scale-110"
                  />
                )}
              </div>
            )}

            <h2 className="font-mono text-xl sm:text-2xl font-semibold text-[#f4fcf8] drop-shadow-[0_2px_10px_rgba(1,9,11,0.95)]">
              {openProjectItem.name}
            </h2>

            <p className="mt-1.5 font-mono text-xs sm:text-sm leading-relaxed text-[#e2f2ec] drop-shadow-[0_2px_8px_rgba(1,9,11,0.95)]">
              {openProjectItem.summary}
            </p>

            <p className="mt-2 font-mono text-[11px] sm:text-xs text-[#b8ded1] drop-shadow-[0_1px_6px_rgba(1,9,11,0.95)]">
              {openProjectItem.stack.join(" · ")}
            </p>

            <div className="mt-3 flex items-center justify-center gap-4">
              <a
                href={openProjectItem.repoUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Open ${openProjectItem.name} on GitHub`}
                className="inline-flex items-center gap-1.5 font-mono text-xs sm:text-sm text-[#a7f3d0] hover:underline drop-shadow-[0_1px_6px_rgba(1,9,11,0.95)]"
              >
                <GitBranch className="w-3.5 h-3.5" />
                {SCROLL_COPY.repoLabel}
              </a>

              {openProjectItem.liveUrl && (
                <a
                  href={openProjectItem.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Open ${openProjectItem.name} live`}
                  className="inline-flex items-center gap-1.5 font-mono text-xs sm:text-sm text-[#fed7aa] hover:underline drop-shadow-[0_1px_6px_rgba(1,9,11,0.95)]"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  {SCROLL_COPY.liveLabel}
                </a>
              )}

              <button
                type="button"
                onClick={() => pondStore.setOpenProject(null)}
                aria-label="Close project"
                className="inline-flex items-center gap-1 font-mono text-xs sm:text-sm text-[#cbd5e1] hover:text-white drop-shadow-[0_1px_6px_rgba(1,9,11,0.95)]"
              >
                <X className="w-3.5 h-3.5" />
                Close
              </button>
            </div>
          </div>
        )}

        {/* Bottom hints for Hello stage */}
        {stage === "hello" && (
          <div className="fixed bottom-11 left-1/2 -translate-x-1/2 z-10 pointer-events-none text-center space-y-1.5">
            <p className="font-mono text-sm sm:text-base tracking-widest uppercase text-[var(--text-secondary)] drop-shadow-[0_2px_10px_rgba(2,12,14,0.9)]">
              {SCROLL_COPY.helloHint} ↓
            </p>
            <p
              className={`font-mono text-xs text-[var(--text-muted)] transition-opacity duration-700 ${
                pondSnapshot.hasFed ? "opacity-0" : "opacity-80"
              }`}
            >
              click the water to feed the koi
            </p>
          </div>
        )}

        {/* Minimal quiet footer */}
        <footer className="fixed bottom-4 left-1/2 -translate-x-1/2 z-10 pointer-events-none font-mono text-xs text-[var(--text-muted)] opacity-70">
          {PORTFOLIO_PROFILE.name} · {currentYear}
        </footer>
      </div>

      {/* Smooth vertical scroll track driving the 4 in-place ASCII stages */}
      <div aria-hidden="true" className="h-[400vh] w-full pointer-events-none" />
    </div>
  );
}
