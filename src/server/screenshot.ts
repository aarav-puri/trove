import "server-only";
import fs from "node:fs/promises";
import path from "node:path";
import { assertPublicUrl } from "./safe-fetch";

export const MEDIA_DIR = path.join(process.cwd(), ".data", "media");

export function screenshotsEnabled() {
  return (process.env.SCREENSHOT_PROVIDER ?? "local-chrome") === "local-chrome";
}

type Browser = import("playwright-core").Browser;
const g = globalThis as unknown as { __troveBrowser?: Promise<Browser> };

async function browser(): Promise<Browser> {
  if (!g.__troveBrowser) {
    g.__troveBrowser = import("playwright-core").then(({ chromium }) =>
      chromium.launch({ channel: "chrome", headless: true, args: ["--disable-dev-shm-usage"] }),
    );
    g.__troveBrowser.catch(() => (g.__troveBrowser = undefined));
  }
  return g.__troveBrowser;
}

/**
 * Capture a 1440x900 viewport screenshot with the locally installed Chrome.
 * Every request the page makes is checked so a saved page can't reach the local network.
 * Returns the stored media file name.
 */
export async function captureScreenshot(url: string, fileStem: string): Promise<string> {
  await assertPublicUrl(url);
  const b = await browser();
  const context = await b.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
    colorScheme: "light",
    reducedMotion: "reduce",
  });
  try {
    await context.route("**/*", async (route) => {
      try {
        const u = route.request().url();
        if (u.startsWith("data:") || u.startsWith("blob:")) return route.continue();
        await assertPublicUrl(u);
        return route.continue();
      } catch {
        return route.abort();
      }
    });
    const page = await context.newPage();
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 20000 });
    await page.waitForLoadState("networkidle", { timeout: 6000 }).catch(() => {});
    await page.waitForTimeout(800);
    const buffer = await page.screenshot({ type: "jpeg", quality: 78 });
    await fs.mkdir(MEDIA_DIR, { recursive: true });
    const name = `${fileStem}.jpg`;
    await fs.writeFile(path.join(MEDIA_DIR, name), buffer);
    return name;
  } finally {
    await context.close().catch(() => {});
  }
}
