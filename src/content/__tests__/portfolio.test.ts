import { describe, expect, it } from "vitest";
import {
  DOMAINS,
  PORTFOLIO_PROFILE,
  PROJECTS,
  RIDE_HIVE_SERVICES,
  STACK_NODES,
} from "../portfolio";

describe("portfolio content invariants", () => {
  it("defines Ride-Hive with exactly 10 services", () => {
    expect(RIDE_HIVE_SERVICES).toHaveLength(10);
  });

  it("only gives DotUp a liveUrl", () => {
    const withLive = PROJECTS.filter((p) => Boolean(p.liveUrl));
    expect(withLive).toHaveLength(1);
    expect(withLive[0].id).toBe("dotup");
    expect(withLive[0].liveUrl).toBe("https://dot-up-pied.vercel.app");
  });

  it("keeps all 4 domains mapped to valid stack nodes and projects", () => {
    const stackIds = new Set(STACK_NODES.map((s) => s.id));
    const projectIds = new Set(PROJECTS.map((p) => p.id));

    expect(DOMAINS).toHaveLength(4);
    for (const domain of DOMAINS) {
      expect(projectIds.has(domain.projectSlug)).toBe(true);
      for (const skill of domain.skills) {
        expect(stackIds.has(skill)).toBe(true);
      }
    }
  });

  it("contains no student or internship framing", () => {
    const serialized = JSON.stringify({
      PORTFOLIO_PROFILE,
      DOMAINS,
      PROJECTS,
    }).toLowerCase();

    expect(serialized).not.toContain("student");
    expect(serialized).not.toContain("internship");
    expect(serialized).not.toContain("entry-level");
  });
});
