"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowUpRight, Check, Copy, CornerDownLeft, Search } from "lucide-react";
import {
  NAV_ITEMS,
  PORTFOLIO_PROFILE,
  PROJECTS,
} from "@/content/portfolio";
import type { CommandItem, SimulationId } from "@/types/portfolio";
import { cn } from "@/lib/cn";

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [copied, setCopied] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const close = () => {
    setOpen(false);
    setQuery("");
    setSelectedIndex(0);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setOpen(false);
      }
    };

    const onOpenEvent = () => setOpen(true);

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("portfolio:open-palette", onOpenEvent);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("portfolio:open-palette", onOpenEvent);
    };
  }, []);

  useEffect(() => {
    if (open) {
      const id = window.setTimeout(() => inputRef.current?.focus(), 10);
      return () => window.clearTimeout(id);
    }
  }, [open]);

  const items: CommandItem[] = useMemo(() => {
    const jumpToSection = (href: string) => {
      close();
      const el = document.querySelector(href);
      el?.scrollIntoView({ behavior: "smooth" });
    };

    const jumpToProject = (projectId: SimulationId) => {
      close();
      window.dispatchEvent(
        new CustomEvent("portfolio:select-project", { detail: projectId })
      );
      const el = document.getElementById("projects");
      el?.scrollIntoView({ behavior: "smooth" });
    };

    const copyEmail = async () => {
      try {
        await navigator.clipboard.writeText(PORTFOLIO_PROFILE.email);
        setCopied(true);
        window.setTimeout(() => {
          setCopied(false);
          close();
        }, 700);
      } catch {
        close();
      }
    };

    return [
      ...NAV_ITEMS.map((nav) => ({
        id: `nav-${nav.id}`,
        label: `Go to ${nav.label}`,
        group: "Navigate" as const,
        hint: nav.href,
        perform: () => jumpToSection(nav.href),
      })),
      ...PROJECTS.map((project) => ({
        id: `project-${project.id}`,
        label: project.name,
        group: "Projects" as const,
        hint: project.tagline,
        perform: () => jumpToProject(project.id),
      })),
      {
        id: "action-copy-email",
        label: copied ? "Email copied" : `Copy email (${PORTFOLIO_PROFILE.email})`,
        group: "Actions" as const,
        hint: "Clipboard",
        perform: copyEmail,
      },
      {
        id: "action-github",
        label: "Open GitHub",
        group: "Actions" as const,
        hint: "External",
        perform: () => {
          close();
          window.open(PORTFOLIO_PROFILE.github, "_blank", "noopener,noreferrer");
        },
      },
      {
        id: "action-linkedin",
        label: "Open LinkedIn",
        group: "Actions" as const,
        hint: "External",
        perform: () => {
          close();
          window.open(PORTFOLIO_PROFILE.linkedin, "_blank", "noopener,noreferrer");
        },
      },
    ];
  }, [copied]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q) ||
        (item.hint?.toLowerCase().includes(q) ?? false)
    );
  }, [items, query]);

  const safeIndex = filtered.length > 0 ? Math.min(selectedIndex, filtered.length - 1) : 0;

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
      className="fixed inset-0 z-50 flex items-start justify-center pt-[16vh] px-4 bg-black/75 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="w-full max-w-lg rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-2xl overflow-hidden">
        <div className="flex items-center gap-3 px-4 py-3 border-b border-[var(--border)]">
          <Search className="h-4 w-4 text-[var(--emerald)] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setSelectedIndex((i) =>
                  filtered.length ? (i + 1) % filtered.length : 0
                );
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setSelectedIndex((i) =>
                  filtered.length ? (i - 1 + filtered.length) % filtered.length : 0
                );
              } else if (e.key === "Enter" && filtered[safeIndex]) {
                e.preventDefault();
                filtered[safeIndex].perform();
              } else if (e.key === "Escape") {
                e.preventDefault();
                close();
              }
            }}
            placeholder="Jump to section, project, or action..."
            aria-label="Search commands"
            className="w-full bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
          />
          <kbd className="font-mono text-[10px] px-1.5 py-0.5 rounded border border-[var(--border)] text-[var(--text-muted)]">
            ESC
          </kbd>
        </div>

        <ul
          role="listbox"
          aria-label="Commands"
          className="max-h-72 overflow-y-auto py-2"
        >
          {filtered.length === 0 ? (
            <li className="px-4 py-6 text-center font-mono text-xs text-[var(--text-muted)]">
              No matching commands.
            </li>
          ) : (
            filtered.map((item, index) => {
              const active = index === safeIndex;
              return (
                <li key={item.id} role="option" aria-selected={active}>
                  <button
                    type="button"
                    onClick={item.perform}
                    onMouseEnter={() => setSelectedIndex(index)}
                    className={cn(
                      "w-full px-4 py-2.5 flex items-center justify-between gap-4 text-left transition-colors",
                      active
                        ? "bg-[var(--emerald-dim)] text-[var(--text-primary)]"
                        : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
                    )}
                  >
                    <div className="min-w-0">
                      <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--emerald)] mr-2.5">
                        {item.group}
                      </span>
                      <span className="text-sm truncate">{item.label}</span>
                    </div>
                    <span className="font-mono text-[11px] text-[var(--text-muted)] shrink-0 inline-flex items-center gap-1.5">
                      {item.id === "action-copy-email" ? (
                        copied ? (
                          <Check className="h-3.5 w-3.5 text-[var(--emerald)]" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )
                      ) : item.hint === "External" ? (
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      ) : active ? (
                        <CornerDownLeft className="h-3.5 w-3.5 text-[var(--emerald)]" />
                      ) : (
                        item.hint
                      )}
                    </span>
                  </button>
                </li>
              );
            })
          )}
        </ul>
      </div>
    </div>
  );
}
