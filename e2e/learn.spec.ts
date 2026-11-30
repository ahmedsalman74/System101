import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

for (const locale of ["en", "ar"] as const) {
  test(`landing (${locale}) has no serious accessibility violations`, async ({ page }) => {
    await page.goto(`/${locale}`);
    await expect(page.locator("html")).toHaveAttribute("dir", locale === "ar" ? "rtl" : "ltr");
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(600); // let layout + theme transitions settle
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
    const serious = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
    expect(serious.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
  });

  test(`lesson workspace (${locale}) has no serious accessibility violations`, async ({ page }) => {
    await page.goto(`/${locale}/learn/load-balancing?step=4`);
    await expect(page.locator("article h2")).toBeVisible();
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(600); // mobile layout swaps in after hydration
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
    const serious = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
    expect(serious.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
  });
}

test("step navigation updates the URL and survives a language switch", async ({ page, isMobile }) => {
  await page.goto("/en/learn/caching");
  await expect(page).toHaveURL(/step=1/);
  await page.getByRole("button", { name: /^Next: / }).click();
  await expect(page).toHaveURL(/step=2/);
  if (!isMobile) {
    await page.keyboard.press("ArrowRight");
    await expect(page).toHaveURL(/step=3/);
  }
  const step = new URL(page.url()).searchParams.get("step");
  await page.getByRole("button", { name: /Language/ }).click();
  await expect(page).toHaveURL(new RegExp(`/ar/learn/caching\\?step=${step}`));
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
});

test("finishing a lesson marks it complete and opens the next one", async ({ page }) => {
  await page.goto("/en/learn/request-lifecycle?step=8");
  await page.getByRole("button", { name: /Finish lesson/ }).click();
  await expect(page).toHaveURL(/\/en\/learn\/cdn/);
  await expect(page.getByText("Lesson complete")).toBeVisible();
});

test("command menu finds a lesson", async ({ page, isMobile }) => {
  test.skip(isMobile, "keyboard shortcut is desktop-only");
  await page.goto("/en");
  await page.keyboard.press("Control+k");
  await page.getByPlaceholder(/Search lessons/).fill("replication");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/database-replication/);
});
