import { z } from "zod";

export const ProfileSchema = z.object({
  name: z.string(),
  role: z.string(),
  headline: z.string(),
  bio: z.string(),
  email: z.string().email(),
  socials: z.array(
    z.object({
      platform: z.string(),
      url: z.string().url(),
      icon: z.string(),
    })
  ),
  skills: z.array(z.string()),
});

export const ProjectSchema = z.object({
  id: z.string(),
  slug: z.string(),
  title: z.string(),
  summary: z.string(),
  description: z.string(),
  category: z.string().optional(),
  technologies: z.array(z.string()),
  featured: z.boolean().default(false),
  coverImage: z.string(),
  repositoryUrl: z.string().url().optional(),
  liveUrl: z.string().url().optional(),
});

