import { test, expect } from '@playwright/test';

test('homepage renders profile data and critical sections', async ({ page }) => {
  await page.goto('/');

  // Expect title to contain Aditya Raj
  await expect(page).toHaveTitle(/Aditya Raj/);

  // Check if HomeHero rendered Hello I'm
  await expect(page.locator('text=Hello I\'m')).toBeVisible();

  // Check if sections are present
  await expect(page.locator('#home')).toBeVisible();
  await expect(page.locator('#skills')).toBeVisible();
  await expect(page.locator('#projects')).toBeVisible();
  await expect(page.locator('#contact')).toBeVisible();
});

test('projects listing page renders projects', async ({ page }) => {
  await page.goto('/projects');
  
  await expect(page.locator('text=All Projects')).toBeVisible();
  await expect(page.locator('text=GeoNiti')).toBeVisible(); // from default content
});

test('experience page renders timeline', async ({ page }) => {
  await page.goto('/experience');
  
  await expect(page.locator('text=Tech Solutions Inc.')).toBeVisible(); 
});
