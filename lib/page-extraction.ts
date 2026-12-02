/**
 * Heuristic extraction of company/lead fields from a crawled page.
 *
 * Used whenever AI extraction is unavailable (for example when AI_API_KEY is
 * empty). It is intentionally conservative: a wrong lead is worse than a
 * missing one, so uncertain fields are left null for the admin to fill in.
 */

import { normalizeCrawledRow, type CrawledLeadRow } from "@/lib/lead-crawler";

export type CrawledPage = {
  url: string;
  title?: string;
  snippet?: string;
  /** Clean markdown/HTML text from Tavily Extract, Crawl4AI, or a direct fetch. */
  content: string | null;
};

const JUNK_HOSTS = [
  "linkedin.com",
  "facebook.com",
  "twitter.com",
  "x.com",
  "instagram.com",
  "youtube.com",
  "pinterest.com",
  "reddit.com",
  "quora.com",
  "wikipedia.org",
  "apify.com",
  "zoominfo.com",
  "crunchbase.com",
  "revenuebase.ai",
  "consulti.ai",
  "pointtobusinessservices.com",
  "wellfound.com",
  "glassdoor.com",
  "indeed.com",
  "medium.com",
  "substack.com",
  "forbes.com",
  "inc.com",
  "techcrunch.com",
  "statista.com",
  "marketsandmarkets.com",
  "grandviewresearch.com",
  "fortunebusinessinsights.com",
  "cledara.com",
  "mikesonders.com",
  "baincapitalventures.com",
  "reuters.com",
  "bloomberg.com",
  "crustdata.com",
];

const JUNK_NAME_PATTERN =
  /\b(email list|email database|lead generation|decision maker|top \d+|how to (reach|find|generate)|free .{0,20}list|company list|business directory|data list|contact database|listicle|rankings?|best \w|biggest|market size|market share|market report|state of|trends|forecast|outlook|companies to work for|benchmark|statistics|overview|the \d+ |list of|most successful|headcount|open jobs|funding|csv|downloadable|profiles|\d{3,}\+?\s+(\w+\s+){0,3}companies)\b/i;

const JUNK_PATH_PATTERN =
  /\/(email-list|free-leads|lead-generation|companies\/|company-list|pulse\/|store\/|blog\/|articles?\/|news\/|login|signin|sign-in)/i;

function hostnameOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./i, "").toLowerCase();
  } catch {
    return "";
  }
}

function cleanName(raw: string | undefined): string | null {
  if (!raw) return null;

  let name = raw.replace(/^\s*#{1,6}\s*/, "").trim();
  name = name.split(/\s+[|—–:]\s+/)[0].trim();
  name = name.replace(/\s+[-–]\s+(home|official site|official website)$/i, "").trim();
  name = name
    .replace(/^(about us|contact us|contact|home|privacy policy|terms of service)\s*[-–:|]\s*/i, "")
    .trim();
  name = name.replace(/^["'\s]+|["'\s]+$/g, "");

  if (name.length < 3 || name.length > 100) return null;
  if (/^(sign in|log in|welcome|home|untitled|404|error)/i.test(name)) return null;
  if (JUNK_NAME_PATTERN.test(name)) return null;

  return name;
}

/** Turns markdown-ish page text into readable prose. */
export function cleanPageText(input: string): string {
  return input
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ") // images
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1") // links -> label
    .replace(/<[^>]+>/g, " ") // stray HTML
    .replace(/^\s{0,3}#{1,6}\s+/gm, "") // headings
    .replace(/^\s*[-*+]\s+/gm, "") // bullets
    .replace(/^\s*\d+\.\s+/gm, "") // numbered lists
    .replace(/[\t]+/g, " ")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function firstParagraph(content: string, skipFirstLine: boolean): string | null {
  const lines = cleanPageText(content)
    .split(/\n+/)
    .map((line) => line.trim())
    .filter((line) => line.length > 40);

  const paragraph = lines.find((line) => {
    if (skipFirstLine && line === lines[0]) return false;
    return !/^(cookie|privacy policy|terms of use|all rights reserved|copyright)/i.test(line);
  });

  if (!paragraph) return null;
  return paragraph.slice(0, 600);
}

function findEmail(content: string, domain: string | null): string | null {
  const candidates = Array.from(
    new Set(
      (content.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi) ?? []).map((e) =>
        e.toLowerCase()
      )
    )
  ).filter(
    (email) =>
      !/\.(png|jpe?g|gif|webp|svg)$/i.test(email) &&
      !/(example\.|sentry|wixpress|godaddy|email\.com|domain\.com|yourdomain)/i.test(
        email
      )
  );

  if (candidates.length === 0) return null;
  if (domain) {
    const matching = candidates.find((email) => email.endsWith(`@${domain}`));
    if (matching) return matching;
  }
  return candidates[0];
}

function findPhone(content: string): string | null {
  // Require visible separators or a +country prefix so plain figures (revenue,
  // counts, dates) are never mistaken for phone numbers.
  const match = content.match(
    /(?:\+\d{1,3}[\s.-]?)?\(?\d{3}\)?[\s.-]\d{3}[\s.-]\d{4}|\+\d{1,3}[\s.-]\d{2,4}[\s.-]\d{3,4}[\s.-]\d{3,4}/
  );
  return match ? match[0].trim() : null;
}

function findLinkedIn(content: string): string | null {
  const match = content.match(
    /https?:\/\/(?:www\.)?linkedin\.com\/(?:company|in)\/[A-Za-z0-9%._-]+\/?/i
  );
  return match ? match[0] : null;
}

/** True when the page looks like an actual company site rather than a listicle/tool. */
export function isCompanyPage(page: CrawledPage): boolean {
  const hostname = hostnameOf(page.url);
  if (!hostname) return false;
  if (hostname.startsWith("profiles.")) return false;
  if (JUNK_HOSTS.some((host) => hostname === host || hostname.endsWith(`.${host}`))) {
    return false;
  }
  if (JUNK_PATH_PATTERN.test(page.url)) return false;
  if (JUNK_NAME_PATTERN.test(page.title ?? "")) return false;
  return true;
}

/**
 * Extracts at most one lead from a crawled page. Returns null for pages that
 * look like directories, listicles, login screens, or have no company name.
 */
export function extractLeadFromPage(
  page: CrawledPage,
  industry: string,
  location: string
): CrawledLeadRow | null {
  if (!isCompanyPage(page)) return null;

  const hostname = hostnameOf(page.url);
  const heading = page.content?.match(/^\s*#{1,3}\s+(.+)$/m)?.[1];
  const companyName = cleanName(page.title) ?? cleanName(heading);
  if (!companyName) return null;

  const content = page.content ?? page.snippet ?? "";
  const description = firstParagraph(content, Boolean(page.content));

  return normalizeCrawledRow({
    companyName,
    website: `https://${hostname}`,
    domain: hostname,
    industry,
    country: location,
    description,
    email: findEmail(content, hostname),
    phone: findPhone(content),
    linkedinUrl: findLinkedIn(content),
    sourceUrl: page.url,
  });
}

export function extractLeadsFromPages(
  pages: CrawledPage[],
  industry: string,
  location: string
): CrawledLeadRow[] {
  const rows = pages
    .map((page) => extractLeadFromPage(page, industry, location))
    .filter((row): row is CrawledLeadRow => row !== null);

  const seen = new Set<string>();
  return rows.filter((row) => {
    const key = (row.domain ?? row.companyName).toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
