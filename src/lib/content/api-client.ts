import { ContentProvider, Profile, Project, Experience } from "./types";
import { defaultProfile, defaultProjects, defaultExperience } from "../../content/defaults";

// A mock API client that throws and falls back to default content (Phase 5 resilience)
export class ApiContentProvider implements ContentProvider {
  private apiUrl: string;

  constructor() {
    this.apiUrl = process.env.CONTENT_API_URL || "";
  }

  async getProfile(): Promise<Profile> {
    try {
      // Simulate API call that fails since there is no real backend yet
      throw new Error("API not implemented");
    } catch (e) {
      console.warn("Failed to fetch profile from API, falling back to local content", e);
      return defaultProfile;
    }
  }

  async getProjects(): Promise<Project[]> {
    try {
      throw new Error("API not implemented");
    } catch (e) {
      console.warn("Failed to fetch projects from API, falling back to local content", e);
      return defaultProjects;
    }
  }

  async getProjectBySlug(slug: string): Promise<Project | null> {
    try {
      throw new Error("API not implemented");
    } catch (e) {
      console.warn(`Failed to fetch project ${slug} from API, falling back to local content`, e);
      return defaultProjects.find((p) => p.slug === slug) || null;
    }
  }

  async getExperience(): Promise<Experience[]> {
    try {
      throw new Error("API not implemented");
    } catch (e) {
      console.warn("Failed to fetch experience from API, falling back to local content", e);
      return defaultExperience;
    }
  }
}

