import { test, expect } from "@playwright/test";
test("public demo through PDF, batch and deletion", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).first().click();
  await page.goto("/");
  await click("Sign In");
  await click("Close");
  await click("Explore Live Demo");
  await click("New analysis");
  await click("Run analysis");
  await expect(
    page.getByText("Malignant pattern", { exact: true }),
  ).toBeVisible();
  await click("Show all 30");
  await expect(page.locator(".water")).toHaveCount(30);
  await page.screenshot({ path: "/tmp/result.png" });
  const pdf = page.waitForEvent("download");
  await page.getByText("Download PDF").click();
  expect((await pdf).suggestedFilename()).toMatch(/pdf$/);
  await click("Batch analysis");
  const template = page.waitForEvent("download");
  await click("Download template");
  await page.locator("input[type=file]").setInputFiles(
    await (await template).path().then(async (path) => ({
      name: "samples.csv",
      mimeType: "text/csv",
      buffer: await (await import("node:fs/promises")).readFile(path),
    })),
  );
  await click("Analyze batch");
  await expect(page.locator("article .row")).toHaveCount(6);
  await click("Model performance");
  await expect(page.getByText("Logistic • Active")).toBeVisible();
  await click("Data insights");
  await page.getByRole("button", { name: /Sample 17 False negative/ }).click();
  await click("Run analysis");
  await expect(page.getByText("Benign pattern", { exact: true })).toBeVisible();
  await click("Settings");
  page.once("dialog", (d) => d.accept());
  await click("Delete workspace");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  expect(errors).toEqual([]);
});
test("mobile navigation", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByText("Explore Live Demo").first().click();
  await page.getByLabel("Menu", { exact: true }).click();
  await page.getByRole("button", { name: "Model performance" }).click();
  await expect(page.getByText("Logistic • Active")).toBeVisible();
  expect(await page.evaluate(() => document.body.scrollWidth)).toBe(390);
});
import AxeBuilder from "@axe-core/playwright";
test("landing page automated accessibility scan", async ({ page }) => {
  await page.goto("/");
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(violations.map((v) => [v.id, v.nodes.map((n) => n.target)])).toEqual(
    [],
  );
});
