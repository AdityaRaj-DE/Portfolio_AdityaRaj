import { test, expect } from "@playwright/test";

test("homepage renders all four sections and key content", async ({ page }) => {
  await page.goto("/");

  await expect(page).toHaveTitle(/Aditya Raj/);
  await expect(
    page.getByRole("heading", { name: "I build systems that hold up." })
  ).toBeVisible();

  await expect(page.locator("#intro")).toBeVisible();
  await expect(page.locator("#work")).toBeVisible();
  await expect(page.locator("#projects")).toBeVisible();
  await expect(page.locator("#contact")).toBeVisible();
});

test("command palette opens with keyboard and closes on Escape", async ({
  page,
}) => {
  await page.goto("/");
  await page.keyboard.press("Control+k");
  await expect(page.getByRole("dialog", { name: "Command palette" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog", { name: "Command palette" })).toBeHidden();
});
