import { ContentProvider, Profile, Project } from "./types";
import { defaultProfile, defaultProjects } from "../../content/defaults";
import { ApiContentProvider } from "./api-client";

class LocalContentProvider implements ContentProvider {
  async getProfile(): Promise<Profile> {
    return defaultProfile;
  }

  async getProjects(): Promise<Project[]> {
    return defaultProjects;
  }

  async getProjectBySlug(slug: string): Promise<Project | null> {
    const project = defaultProjects.find((p) => p.slug === slug);
    return project || null;
  }
}

export const getProvider = (): ContentProvider => {
  // Enable API provider if endpoint is configured
  if (process.env.CONTENT_API_URL) {
    return new ApiContentProvider();
  }
  return new LocalContentProvider();
};

