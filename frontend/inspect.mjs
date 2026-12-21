import { chromium } from "@playwright/test";
import fs from "node:fs";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
const page = await browser.newPage({
  viewport: { width: 1360, height: 895 },
  reducedMotion: "reduce",
});
page.on("pageerror", console.log);
page.on("console", (m) => {
  if (m.type() === "error") console.error(m.text());
});
await page.goto("http://127.0.0.1:8418");
await page.waitForTimeout(2300);
const data = await page
  .locator("canvas")
  .evaluate((c) => c.toDataURL("image/webp", 0.95));
if (data.length > 30000)
  fs.writeFileSync(
    "public/cell.webp",
    Buffer.from(data.split(",")[1], "base64"),
  );
await page.screenshot({ path: "/tmp/home.png" });
await page.setViewportSize({ width: 390, height: 844 });
await page.screenshot({ path: "/tmp/mobile.png" });
await browser.close();
