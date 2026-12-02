/**
 * Tavily-backed lead discovery.
 *
 * Flow: Tavily search -> crawl each result page (Crawl4AI when configured,
 * otherwise Tavily Extract) -> extract structured lead fields with AI, or with
 * conservative heuristics when AI_API_KEY is empty.
 *
 * This module is server-only; the API keys never reach the client.
 */

import { chatCompletion, extractJson, isAiConfigured } from "@/lib/ai";
import {
  buildSearchQuery,
  domainFromUrl,
  MAX_CRAWLER_RESULTS,
  normalizeCrawledRow,
  type CrawledLeadRow,
} from "@/lib/lead-crawler";
import {
  extractLeadsFromPages,
  type CrawledPage,
} from "@/lib/page-extraction";

const TAVILY_SEARCH_URL = "https://api.tavily.com/search";
const TAVILY_EXTRACT_URL = "https://api.tavily.com/extract";

/** Domains that sell lists or host profiles instead of being actual companies. */
const EXCLUDED_DOMAINS = [
  "linkedin.com",
  "apify.com",
  "revenuebase.ai",
  "consulti.ai",
  "pointtobusinessservices.com",
  "zoominfo.com",
  "crunchbase.com",
  "pinterest.com",
  "quora.com",
  "reddit.com",
  "medium.com",
  "substack.com",
  "wellfound.com",
  "glassdoor.com",
  "indeed.com",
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

export type TavilyResult = {
  title?: string;
  url?: string;
  content?: string;
  raw_content?: string | null;
  score?: number;
};

export type CrawlerRun = {
  query: string;
  rows: CrawledLeadRow[];
  sources: number;
  crawledPages: number;
  crawler: "crawl4ai" | "tavily-extract" | "snippets";
  extraction: "ai" | "heuristic";
  usedAi: boolean;
  /** Why AI extraction was not used, shown verbatim in the review modal. */
  fallbackReason: string | null;
};

export function isTavilyConfigured(): boolean {
  return Boolean(process.env.TAVILY_API_KEY);
}

async function tavilySearch(query: string, maxResults: number): Promise<TavilyResult[]> {
  const apiKey = process.env.TAVILY_API_KEY;

  if (!apiKey) {
    throw new Error(
      "TAVILY_API_KEY is not set. Add it to .env (see .env.example) and restart the dev server."
    );
  }

  const response = await fetch(TAVILY_SEARCH_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      api_key: apiKey,
      query,
      search_depth: "advanced",
      max_results: maxResults,
      include_answer: false,
      include_raw_content: false,
      include_images: false,
      exclude_domains: EXCLUDED_DOMAINS,
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(60_000),
  });

  if (!response.ok) {
    const detail = (await response.text()).slice(0, 300);
    throw new Error(`Tavily search failed (${response.status}): ${detail}`);
  }

  const payload = await response.json();
  const results: unknown = payload?.results;

  if (!Array.isArray(results)) return [];

  return results.filter(
    (item): item is TavilyResult =>
      typeof item === "object" &&
      item !== null &&
      typeof (item as TavilyResult).url === "string"
  );
}

/** Tavily Extract fetches and cleans each page — this is the crawling step. */
async function tavilyExtract(urls: string[]): Promise<Map<string, string>> {
  const apiKey = process.env.TAVILY_API_KEY;
  const contents = new Map<string, string>();
  if (!apiKey || urls.length === 0) return contents;

  try {
    const response = await fetch(TAVILY_EXTRACT_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        api_key: apiKey,
        urls,
        extract_depth: "advanced",
        include_images: false,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(90_000),
    });

    if (!response.ok) {
      const detail = (await response.text()).slice(0, 200);
      console.error(`Tavily extract failed (${response.status}): ${detail}`);
      return contents;
    }

    const payload = await response.json();
    const results: unknown = payload?.results;

    if (Array.isArray(results)) {
      for (const item of results) {
        const record = item as { url?: unknown; raw_content?: unknown };
        if (typeof record?.url === "string" && typeof record.raw_content === "string") {
          contents.set(record.url, record.raw_content);
        }
      }
    }
  } catch (error) {
    console.error("Tavily extract error", error);
  }

  return contents;
}

/**
 * Optional real Crawl4AI integration. Set CRAWL4AI_URL to a running Crawl4AI
 * server (e.g. http://localhost:8000); no Python service is required otherwise.
 */
async function crawl4Ai(urls: string[]): Promise<Map<string, string>> {
  const baseUrl = process.env.CRAWL4AI_URL;
  const contents = new Map<string, string>();
  if (!baseUrl || urls.length === 0) return contents;

  const token = process.env.CRAWL4AI_TOKEN;

  try {
    const response = await fetch(`${baseUrl.replace(/\/$/, "")}/crawl`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ urls, headless: true, verbose: false }),
      cache: "no-store",
      signal: AbortSignal.timeout(120_000),
    });

    if (!response.ok) {
      const detail = (await response.text()).slice(0, 200);
      console.error(`Crawl4AI failed (${response.status}): ${detail}`);
      return contents;
    }

    const payload = await response.json();
    const results: unknown = payload?.results;

    if (Array.isArray(results)) {
      for (const item of results) {
        const record = item as {
          url?: unknown;
          markdown?: unknown;
          result?: unknown;
        };
        const markdown = record?.markdown as { raw_markdown?: unknown } | undefined;
        const text =
          typeof markdown?.raw_markdown === "string"
            ? markdown.raw_markdown
            : typeof record?.markdown === "string"
              ? record.markdown
              : typeof record?.result === "string"
                ? record.result
                : null;
        if (typeof record?.url === "string" && text) {
          contents.set(record.url, text);
        }
      }
    }
  } catch (error) {
    console.error("Crawl4AI error", error);
  }

  return contents;
}

async function crawlPages(results: TavilyResult[]): Promise<{
  pages: CrawledPage[];
  crawler: CrawlerRun["crawler"];
  crawledPages: number;
}> {
  const urls = results
    .map((result) => result.url)
    .filter((url): url is string => Boolean(url));

  const crawled = process.env.CRAWL4AI_URL
    ? await crawl4Ai(urls)
    : await tavilyExtract(urls);

  return {
    pages: results.map((result) => ({
      url: result.url ?? "",
      title: result.title,
      snippet: result.content,
      content: result.url ? crawled.get(result.url) ?? null : null,
    })),
    crawler: process.env.CRAWL4AI_URL
      ? "crawl4ai"
      : crawled.size > 0
        ? "tavily-extract"
        : "snippets",
    crawledPages: crawled.size,
  };
}

const EXTRACTION_SYSTEM_PROMPT = `You extract B2B lead information from crawled web pages.

Return ONLY a JSON object shaped like:
{ "leads": [ { "companyName": string, "domain": string|null, "website": string|null,
  "industry": string|null, "description": string|null, "employeeCount": number|null,
  "country": string|null, "state": string|null, "city": string|null,
  "firstName": string|null, "lastName": string|null, "jobTitle": string|null,
  "department": string|null, "email": string|null, "phone": string|null,
  "linkedinUrl": string|null, "technologies": string[], "keywords": string[],
  "sourceIndex": number } ] }

Rules:
- One entry per real company. Skip directories, listicles, product/tool pages, login screens and pages with no identifiable company.
- "sourceIndex" is the 1-based index of the page the company came from.
- companyName is required. Use null for every other unknown field; do not guess.
- NEVER invent an email address, phone number, or person. Only include contact details that literally appear in the crawled content.
- Prefer the company's own website over third-party pages when choosing domain/website.
- Keep descriptions under 300 characters. Return at most 20 leads.`;

function formatPages(pages: CrawledPage[]): string {
  return pages
    .map((page, index) => {
      const content = (page.content ?? page.snippet ?? "").slice(0, 2000);
      return `[${index + 1}] ${page.title ?? "Untitled"}\nURL: ${page.url}\nCONTENT: ${content}`;
    })
    .join("\n\n");
}

async function extractLeadsWithAi(
  pages: CrawledPage[],
  industry: string,
  location: string
): Promise<CrawledLeadRow[]> {
  const raw = await chatCompletion(
    [
      { role: "system", content: EXTRACTION_SYSTEM_PROMPT },
      {
        role: "user",
        content: `Industry filter: ${industry}\nLocation filter: ${location}\n\nCrawled pages:\n${formatPages(pages)}`,
      },
    ],
    { json: true, maxTokens: 8192, reasoningEffort: "none" }
  );

  const parsed = extractJson<{ leads?: unknown[] }>(raw);
  const entries = Array.isArray(parsed.leads) ? parsed.leads : [];

  return entries
    .map((entry, index): CrawledLeadRow | null => {
      const record =
        typeof entry === "object" && entry !== null
          ? (entry as Record<string, unknown>)
          : {};
      const row = normalizeCrawledRow(entry);
      if (!row) return null;

      const sourceIndex = Number(record.sourceIndex) - 1;
      const sourceUrl =
        pages[sourceIndex]?.url ?? pages[index]?.url ?? row.sourceUrl;

      return {
        ...row,
        domain: row.domain ?? domainFromUrl(sourceUrl ?? null),
        sourceUrl: sourceUrl ?? null,
      };
    })
    .filter((row): row is CrawledLeadRow => row !== null && Boolean(row.companyName))
    .slice(0, MAX_CRAWLER_RESULTS);
}

export async function findLeads(params: {
  industry: string;
  location: string;
}): Promise<CrawlerRun> {
  const query = buildSearchQuery(params.industry, params.location);
  const results = await tavilySearch(query, MAX_CRAWLER_RESULTS);

  if (results.length === 0) {
    return {
      query,
      rows: [],
      sources: 0,
      crawledPages: 0,
      crawler: "snippets",
      extraction: "heuristic",
      usedAi: false,
      fallbackReason: null,
    };
  }

  const { pages, crawler, crawledPages } = await crawlPages(results);

  let rows: CrawledLeadRow[] = [];
  let extraction: CrawlerRun["extraction"] = "heuristic";
  let fallbackReason: string | null = null;

  if (isAiConfigured()) {
    try {
      rows = await extractLeadsWithAi(pages, params.industry, params.location);
      extraction = "ai";
    } catch (error) {
      console.error("AI lead extraction failed; using page heuristics", error);
      fallbackReason =
        error instanceof Error ? error.message.slice(0, 240) : String(error);
    }
  } else {
    fallbackReason = "no-key";
  }

  if (rows.length === 0) {
    rows = extractLeadsFromPages(pages, params.industry, params.location);
    if (extraction === "ai") {
      extraction = "heuristic";
      fallbackReason = "AI returned no usable companies; used page text instead.";
    }
  }

  return {
    query,
    rows: rows.slice(0, MAX_CRAWLER_RESULTS),
    sources: results.length,
    crawledPages,
    crawler,
    extraction,
    usedAi: extraction === "ai",
    fallbackReason,
  };
}
