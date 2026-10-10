import { z } from "zod";
import { ProfileSchema, ProjectSchema, ExperienceSchema } from "./schemas";

export type Profile = z.infer<typeof ProfileSchema>;
export type Project = z.infer<typeof ProjectSchema>;
export type Experience = z.infer<typeof ExperienceSchema>;

export interface ContentProvider {
  getProfile(): Promise<Profile>;
  getProjects(): Promise<Project[]>;
  getProjectBySlug(slug: string): Promise<Project | null>;
  getExperience(): Promise<Experience[]>;
}

