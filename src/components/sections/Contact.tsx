"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import { ArrowUp, ArrowUpRight, Check, Copy, Mail } from "lucide-react";
import { PORTFOLIO_PROFILE } from "@/content/portfolio";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { pondStore } from "@/components/pond/pondStore";

const emptySubscribe = () => () => {};

export function Contact() {
  const [copied, setCopied] = useState(false);
  const copyBtnRef = useRef<HTMLButtonElement>(null);

  const year = useSyncExternalStore(
    emptySubscribe,
    () => new Date().getFullYear(),
    () => 2026
  );

  const handleCopyEmail = async () => {
    if (copyBtnRef.current) {
      const rect = copyBtnRef.current.getBoundingClientRect();
      pondStore.ripple(
        rect.left + rect.width * 0.5,
        rect.top + rect.height * 0.5,
        1.15,
        "emerald"
      );
    }

    try {
      await navigator.clipboard.writeText(PORTFOLIO_PROFILE.email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      window.location.href = `mailto:${PORTFOLIO_PROFILE.email}`;
    }
  };

  return (
    <section
      id="contact"
      className="relative pt-24 pb-12 sm:pt-32 sm:pb-16 pl-10 pr-6 sm:pl-16 sm:pr-10 lg:px-10 mx-auto max-w-6xl"
    >
      <div
        data-pond-panel
        className="pond-panel max-w-3xl p-7 sm:p-10 space-y-6 border-b-2 border-b-[var(--emerald-border)]"
      >
        <SectionLabel index="04" label="CONTACT" />

        <h2 className="text-3xl sm:text-5xl font-semibold tracking-tight text-[var(--text-primary)]">
          {PORTFOLIO_PROFILE.closingLine}
        </h2>

        <p className="max-w-xl text-base text-[var(--text-secondary)] leading-relaxed">
          {PORTFOLIO_PROFILE.closingSubline}
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            ref={copyBtnRef}
            type="button"
            onClick={handleCopyEmail}
            aria-label={`Copy email address ${PORTFOLIO_PROFILE.email}`}
            className="inline-flex items-center gap-2.5 rounded border border-[var(--emerald-border)] bg-[var(--emerald-dim)] px-4 py-2.5 font-mono text-xs sm:text-sm text-[var(--emerald)] hover:bg-[var(--emerald)]/20 transition-colors"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4" />
                <span>Copied {PORTFOLIO_PROFILE.email}</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                <span>{PORTFOLIO_PROFILE.email}</span>
              </>
            )}
          </button>

          <a
            href={`mailto:${PORTFOLIO_PROFILE.email}`}
            aria-label="Open default mail client"
            className="inline-flex items-center gap-1.5 rounded border border-[var(--border)] bg-[var(--bg)]/60 px-3.5 py-2.5 font-mono text-xs sm:text-sm text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] transition-colors"
          >
            <Mail className="h-4 w-4" />
            <span>Email</span>
          </a>

          <a
            href={PORTFOLIO_PROFILE.github}
            target="_blank"
            rel="noopener noreferrer"
            onMouseEnter={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              pondStore.attractTo(r.left + r.width * 0.5, r.top - 40);
            }}
            className="inline-flex items-center gap-1.5 rounded border border-[var(--border)] bg-[var(--bg)]/60 px-3.5 py-2.5 font-mono text-xs sm:text-sm text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] transition-colors"
          >
            <span>GitHub</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>

          <a
            href={PORTFOLIO_PROFILE.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            onMouseEnter={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              pondStore.attractTo(r.left + r.width * 0.5, r.top - 40);
            }}
            className="inline-flex items-center gap-1.5 rounded border border-[var(--border)] bg-[var(--bg)]/60 px-3.5 py-2.5 font-mono text-xs sm:text-sm text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] transition-colors"
          >
            <span>LinkedIn</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>

      {/* Footer */}
      <footer className="mt-10 pt-6 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-4 font-mono text-xs text-[var(--text-muted)]">
        <div>
          <span className="text-[var(--text-secondary)]">
            {PORTFOLIO_PROFILE.name}
          </span>
          <span className="mx-2" aria-hidden="true">
            ·
          </span>
          <span suppressHydrationWarning>© {year}</span>
        </div>

        <a
          href="#intro"
          className="inline-flex items-center gap-1.5 text-[var(--text-secondary)] hover:text-[var(--emerald)] transition-colors"
        >
          <span>Back to top</span>
          <ArrowUp className="h-3.5 w-3.5" />
        </a>
      </footer>
    </section>
  );
}
