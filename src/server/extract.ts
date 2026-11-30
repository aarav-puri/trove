import "server-only";
import { parseHTML } from "linkedom";
import { FetchBlockedError, safeFetchText } from "./safe-fetch";

export type Extraction = {
  finalUrl: string;
  title: string | null;
  description: string | null;
  faviconUrl: string | null;
  ogImageUrl: string | null;
  /** complete: the page was read. failed: it couldn't be (blocked, offline, not a web page). */
  status: "complete" | "failed";
  error: string | null;
};

export function normalizeUrl(raw: string): string {
  const url = new URL(raw.trim());
  url.hash = "";
  url.hostname = url.hostname.toLowerCase().replace(/^www\./, "");
  for (const key of [...url.searchParams.keys()]) {
    if (/^(utm_|fbclid|gclid|mc_|ref$|ref_src)/i.test(key)) url.searchParams.delete(key);
  }
  let s = url.toString();
  if (url.pathname === "/" && !url.search) s = s.replace(/\/$/, "");
  return s.replace(/^http:\/\//, "https://");
}

export function parseUserUrl(input: string): URL {
  let value = input.trim();
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(value)) value = `https://${value}`;
  const url = new URL(value);
  if (!url.hostname.includes(".")) throw new Error("That doesn't look like a website address.");
  return url;
}

export function domainOf(url: string) {
  return new URL(url).hostname.replace(/^www\./, "");
}

const clean = (s: string | null | undefined, max = 600) => {
  const v = s?.replace(/\s+/g, " ").trim();
  return v ? v.slice(0, max) : null;
};

/** Fetch a page and read its title, description, favicon and preview image. Nothing else is kept. */
export async function extractWebsite(input: string): Promise<Extraction> {
  const empty = (error: string): Extraction => ({
    finalUrl: input,
    title: null,
    description: null,
    faviconUrl: null,
    ogImageUrl: null,
    status: "failed",
    error,
  });

  let res;
  try {
    res = await safeFetchText(input);
  } catch (err) {
    if (err instanceof FetchBlockedError) return empty(err.message);
    if ((err as Error).name === "AbortError") return empty("The site took too long to respond.");
    return empty("The site couldn't be reached.");
  }

  const finalUrl = res.url.toString();
  if (res.status === 401 || res.status === 403) {
    return { ...empty(`The site refused automated access (HTTP ${res.status}). You can fill in the details by hand.`), finalUrl };
  }
  if (res.status >= 400) return { ...empty(`The site returned HTTP ${res.status}.`), finalUrl };
  if (!/html|xml/i.test(res.contentType) && !/^\s*</.test(res.body)) {
    return { ...empty(`This link is a ${res.contentType.split(";")[0] || "non-HTML"} file, not a web page.`), finalUrl };
  }

  const { document } = parseHTML(res.body);
  const meta = (...keys: string[]) => {
    for (const key of keys) {
      const el =
        document.querySelector(`meta[property="${key}"]`) ?? document.querySelector(`meta[name="${key}"]`);
      const v = el?.getAttribute("content");
      if (v?.trim()) return v.trim();
    }
    return null;
  };
  const abs = (href: string | null | undefined) => {
    if (!href) return null;
    try {
      const u = new URL(href, finalUrl);
      return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : null;
    } catch {
      return null;
    }
  };

  const title = clean(meta("og:title", "twitter:title") ?? document.querySelector("title")?.textContent, 200);
  const description = clean(meta("og:description", "description", "twitter:description"), 500);
  const ogImageUrl = abs(meta("og:image", "og:image:url", "twitter:image", "twitter:image:src"));

  const icons = [...document.querySelectorAll("link[rel]")]
    .filter((l) => /(^|\s)(icon|apple-touch-icon|shortcut icon)(\s|$)/i.test(l.getAttribute("rel") ?? ""))
    .map((l) => ({ href: l.getAttribute("href"), sizes: l.getAttribute("sizes") ?? "", rel: l.getAttribute("rel") ?? "" }));
  const pickIcon =
    icons.find((i) => /apple-touch/i.test(i.rel)) ??
    icons.find((i) => /(32|48|64|96|128|180|192)/.test(i.sizes)) ??
    icons.find((i) => !/\.svg/i.test(i.href ?? "")) ??
    icons[0];
  const faviconUrl = abs(pickIcon?.href) ?? abs("/favicon.ico");

  return { finalUrl, title, description, faviconUrl, ogImageUrl, status: "complete", error: null };
}
