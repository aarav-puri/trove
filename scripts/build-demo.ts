/**
 * Builds the sample library shown to new accounts.
 * Runs the real extractor and screenshotter on each site and writes
 * src/server/demo-data.json plus public/demo/<slug>.jpg.
 *
 *   npx tsx --conditions=react-server scripts/build-demo.ts
 */
import fs from "node:fs/promises";
import path from "node:path";
import { extractWebsite, domainOf } from "../src/server/extract";
import { captureScreenshot, MEDIA_DIR } from "../src/server/screenshot";

type Seed = { url: string; collection: string; tags?: string[]; notes?: string; favorite?: boolean; visitedDaysAgo?: number };

export const demoCollections = [
  { key: "design", name: "Design References", description: "Landing pages and product sites with layouts worth borrowing.", color: "ember" },
  { key: "saas", name: "SaaS Products", description: "Products whose onboarding, pricing or positioning stood out.", color: "sage" },
  { key: "dev", name: "Developer Tools", description: "Tools for shipping faster, and docs that are a joy to read.", color: "sky" },
  { key: "ai", name: "AI Tools", description: "Assistants, models and AI-native products to keep an eye on.", color: "plum" },
];

const seeds: Seed[] = [
  { url: "https://linear.app", collection: "saas", tags: ["product", "dark ui", "animation"], notes: "The benchmark for calm product marketing. The product dashboard is the hero and assembles itself on load.", favorite: true, visitedDaysAgo: 1 },
  { url: "https://stripe.com", collection: "design", tags: ["gradient", "landing page", "payments"], notes: "Mesh gradient hero. Great example of dense content that still feels light.", favorite: true, visitedDaysAgo: 3 },
  { url: "https://vercel.com", collection: "dev", tags: ["deployment", "dark ui", "infrastructure"], notes: "Monochrome and bold. Huge type, one triangle, lots of black and white space.", visitedDaysAgo: 2 },
  { url: "https://www.raycast.com", collection: "dev", tags: ["productivity", "command menu", "dark ui"], notes: "Reference for the command menu: keyboard hints, grouped results, instant preview.", favorite: true, visitedDaysAgo: 5 },
  { url: "https://mdxcn.dev", collection: "design", tags: ["dark ui", "components", "typography"], notes: "Precise and developer-native: dashed frames, corner marks, live demos instead of claims." },
  { url: "https://supabase.com", collection: "dev", tags: ["database", "postgres", "auth"], notes: "Dark UI with a single green accent. A real dashboard shown right in the hero.", visitedDaysAgo: 8 },
  { url: "https://www.anthropic.com/claude", collection: "ai", tags: ["llm", "assistant"], notes: "Warm, editorial tone for an AI product. Nice restraint." },
  { url: "https://www.framer.com", collection: "design", tags: ["website builder", "animation", "landing page"], notes: "Motion-heavy hero. A good reference for scroll-driven animation." },
  { url: "https://cal.com", collection: "saas", tags: ["scheduling", "open source", "pricing"], notes: "Pricing page is very clear: three tiers, honest comparison table." },
  { url: "https://resend.com", collection: "dev", tags: ["email", "api", "dark ui"], notes: "Beautiful developer marketing. Code samples front and centre.", favorite: true },
  { url: "https://ui.shadcn.com", collection: "dev", tags: ["components", "react", "design system"], notes: "Neutral palette, tight spacing and a great dark mode. Clean component docs.", visitedDaysAgo: 4 },
  { url: "https://www.fontshare.com", collection: "design", tags: ["typography", "fonts", "free"], notes: "Type specimens done well: big sample text and simple filters." },
  { url: "https://21st.dev", collection: "design", tags: ["components", "react", "inspiration"], notes: "A gallery of live component previews in a tidy card grid." },
  { url: "https://www.notion.com", collection: "saas", tags: ["docs", "productivity", "illustration"], notes: "Friendly illustrations on a calm, light layout." },
  { url: "https://excalidraw.com", collection: "dev", tags: ["whiteboard", "open source", "diagrams"], notes: "Hand-drawn style that still feels polished." },
  { url: "https://www.perplexity.ai", collection: "ai", tags: ["search", "llm"], notes: "Search-first layout: one input, nothing competing with it." },
  { url: "https://huggingface.co", collection: "ai", tags: ["models", "open source", "community"], notes: "Dense community dashboard built from lots of small cards." },
  { url: "https://arc.net", collection: "design", tags: ["browser", "playful", "landing page"], notes: "Personality done right: colourful but still disciplined." },
];

async function main() {
  const outDir = path.join(process.cwd(), "public", "demo");
  await fs.mkdir(outDir, { recursive: true });
  const results = [];
  for (const seed of seeds) {
    const slug = domainOf(seed.url).replace(/[^a-z0-9]+/g, "-");
    process.stdout.write(`${slug} ... `);
    const ex = await extractWebsite(seed.url);
    let screenshot: string | null = null;
    try {
      const file = await captureScreenshot(ex.finalUrl || seed.url, `demo-${slug}`);
      await fs.rename(path.join(MEDIA_DIR, file), path.join(outDir, `${slug}.jpg`));
      screenshot = `demo/${slug}.jpg`;
    } catch (err) {
      console.warn("screenshot failed", (err as Error).message);
    }
    console.log(ex.status, screenshot ? "shot" : "no-shot");
    results.push({
      url: seed.url,
      collection: seed.collection,
      notes: seed.notes,
      title: ex.title ?? domainOf(seed.url),
      description: ex.description,
      faviconUrl: ex.faviconUrl,
      ogImageUrl: ex.ogImageUrl,
      screenshotPath: screenshot,
    });
  }
  await fs.writeFile(
    path.join(process.cwd(), "src", "server", "demo-data.json"),
    JSON.stringify({ generatedAt: new Date().toISOString(), collections: demoCollections, websites: results }, null, 2),
  );
  process.exit(0);
}

main();
