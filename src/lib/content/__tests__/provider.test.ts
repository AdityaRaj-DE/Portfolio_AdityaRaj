import { describe, it, expect, vi } from 'vitest';
import { ApiContentProvider } from '../api-client';
import { defaultProfile, defaultProjects, defaultExperience } from '../../../content/defaults';

describe('ApiContentProvider', () => {
  it('should fallback to local profile when API fails', async () => {
    const provider = new ApiContentProvider();
    const profile = await provider.getProfile();
    expect(profile).toEqual(defaultProfile);
  });

  it('should fallback to local projects when API fails', async () => {
    const provider = new ApiContentProvider();
    const projects = await provider.getProjects();
    expect(projects).toEqual(defaultProjects);
  });

  it('should fallback to local experience when API fails', async () => {
    const provider = new ApiContentProvider();
    const experience = await provider.getExperience();
    expect(experience).toEqual(defaultExperience);
  });

  it('should return project by slug from local fallback', async () => {
    const provider = new ApiContentProvider();
    const project = await provider.getProjectBySlug(defaultProjects[0].slug);
    expect(project).toEqual(defaultProjects[0]);
  });
  
  it('should return null for non-existent slug', async () => {
    const provider = new ApiContentProvider();
    const project = await provider.getProjectBySlug('non-existent-slug');
    expect(project).toBeNull();
  });
});