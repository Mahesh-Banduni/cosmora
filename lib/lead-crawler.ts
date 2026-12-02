/**
 * Shared constants, types and normalization for the Admin "Lead crawler".
 *
 * This module must stay free of server-only imports (Prisma, node:*, `lib/ai`)
 * because the crawler UI imports the types and column definitions directly.
 *
 * Search is powered by Tavily. The extraction step is deliberately isolated in
 * `lib/tavily.ts`, so a Crawl4AI enrichment pass can be added later without
 * changing this contract or the UI.
 */

export type CrawledLeadRow = {
  companyName: string;
  domain: string | null;
  website: string | null;
  industry: string | null;
  description: string | null;
  employeeCount: number | null;
  revenueMin: number | null;
  revenueMax: number | null;
  revenueCurrency: string | null;
  country: string | null;
  state: string | null;
  city: string | null;
  technologies: string[];
  keywords: string[];
  firstName: string | null;
  lastName: string | null;
  jobTitle: string | null;
  department: string | null;
  email: string | null;
  phone: string | null;
  linkedinUrl: string | null;
  sourceUrl: string | null;
};

export type CrawlerSaveSummary = {
  jobId: string;
  imported: number;
  duplicates: number;
  invalid: number;
  total: number;
};

/** Curated so the dropdowns have no DB dependency and are easy to extend. */
export const INDUSTRY_OPTIONS = [
  "Technology & SaaS",
  "IT Services & Consulting",
  "Cybersecurity",
  "Financial Services",
  "Insurance",
  "Healthcare & Life Sciences",
  "Pharmaceuticals & Biotech",
  "Manufacturing",
  "Automotive",
  "Aerospace & Defense",
  "Retail & E-commerce",
  "Food & Beverage",
  "Fashion & Apparel",
  "Real Estate",
  "Construction",
  "Logistics & Transportation",
  "Energy & Utilities",
  "Telecommunications",
  "Media & Marketing",
  "Professional Services",
  "Legal Services",
  "Education",
  "Hospitality & Travel",
  "Agriculture",
  "Environmental Services",
  "Nonprofit",
  "Government & Public Sector",
] as const;

export const LOCATION_OPTIONS = [
  "United States",
  "Canada",
  "United Kingdom",
  "Ireland",
  "Germany",
  "France",
  "Spain",
  "Italy",
  "Netherlands",
  "Belgium",
  "Switzerland",
  "Austria",
  "Sweden",
  "Denmark",
  "Norway",
  "Finland",
  "Poland",
  "Portugal",
  "Czech Republic",
  "Romania",
  "Greece",
  "Turkey",
  "Australia",
  "New Zealand",
  "India",
  "Singapore",
  "Japan",
  "South Korea",
  "China",
  "Hong Kong",
  "Taiwan",
  "Indonesia",
  "Malaysia",
  "Philippines",
  "Vietnam",
  "Thailand",
  "United Arab Emirates",
  "Saudi Arabia",
  "Israel",
  "South Africa",
  "Nigeria",
  "Kenya",
  "Egypt",
  "Brazil",
  "Mexico",
  "Argentina",
  "Chile",
  "Colombia",
] as const;

export const MAX_CRAWLER_RESULTS = 20;
export const CRAWLER_PAGE_SIZE = 10;

/** Fields the admin can edit directly in the review grid. */
export type EditableCrawlerField =
  | "companyName"
  | "domain"
  | "website"
  | "industry"
  | "country"
  | "state"
  | "city"
  | "firstName"
  | "lastName"
  | "jobTitle"
  | "email"
  | "phone"
  | "linkedinUrl"
  | "description";

export const CRAWLER_COLUMNS: {
  key: EditableCrawlerField;
  label: string;
  width: string;
  required?: boolean;
}[] = [
  { key: "companyName", label: "Company *", width: "min-w-[210px]", required: true },
  { key: "domain", label: "Domain", width: "min-w-[170px]" },
  { key: "website", label: "Website", width: "min-w-[190px]" },
  { key: "industry", label: "Industry", width: "min-w-[150px]" },
  { key: "country", label: "Country", width: "min-w-[130px]" },
  { key: "state", label: "State / Region", width: "min-w-[130px]" },
  { key: "city", label: "City", width: "min-w-[120px]" },
  { key: "firstName", label: "First name", width: "min-w-[120px]" },
  { key: "lastName", label: "Last name", width: "min-w-[120px]" },
  { key: "jobTitle", label: "Job title", width: "min-w-[160px]" },
  { key: "email", label: "Email", width: "min-w-[200px]" },
  { key: "phone", label: "Phone", width: "min-w-[140px]" },
  { key: "linkedinUrl", label: "LinkedIn", width: "min-w-[190px]" },
  { key: "description", label: "Description", width: "min-w-[240px]" },
];

export function buildSearchQuery(industry: string, location: string): string {
  return `${industry} companies headquartered in ${location} — official company website, about us and contact pages. Skip email lists, directories and lead generation vendors.`;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return null;
  }
  return value as Record<string, unknown>;
}

function readString(value: unknown): string | null {
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed === "" ? null : trimmed;
  }
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return null;
}

function readList(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value
      .map((entry) => readString(entry))
      .filter((entry): entry is string => entry !== null)
      .slice(0, 20);
  }
  const single = readString(value);
  if (!single) return [];
  return single
    .split(/[;|,\n]/)
    .map((entry) => entry.trim())
    .filter(Boolean)
    .slice(0, 20);
}

function readNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  const text = readString(value);
  if (!text) return null;
  const parsed = Number(text.replace(/[^0-9.-]/g, ""));
  return Number.isFinite(parsed) ? parsed : null;
}

export function domainFromUrl(website: string | null): string | null {
  if (!website) return null;
  try {
    const url = new URL(/^https?:\/\//i.test(website) ? website : `https://${website}`);
    return url.hostname.replace(/^www\./i, "").toLowerCase() || null;
  } catch {
    return null;
  }
}

/**
 * Coerces an arbitrary (AI or Tavily) payload into a row the UI and the save
 * action can both consume. Returns `null` for unusable entries.
 */
export function normalizeCrawledRow(value: unknown): CrawledLeadRow | null {
  const record = asRecord(value);
  if (!record) return null;

  const companyName = readString(record.companyName) ?? readString(record.company);
  if (!companyName) return null;

  const website =
    readString(record.website) ?? readString(record.url) ?? readString(record.sourceUrl);
  const domain =
    readString(record.domain)?.replace(/^www\./i, "").toLowerCase() ??
    domainFromUrl(website);

  const email = readString(record.email)?.toLowerCase() ?? null;
  const linkedinUrl = readString(record.linkedinUrl);
  const sourceUrl = readString(record.sourceUrl) ?? readString(record.url);

  return {
    companyName: companyName.slice(0, 200),
    domain,
    website,
    industry: readString(record.industry),
    description: readString(record.description)?.slice(0, 1000) ?? null,
    employeeCount: readNumber(record.employeeCount),
    revenueMin: readNumber(record.revenueMin),
    revenueMax: readNumber(record.revenueMax),
    revenueCurrency: readString(record.revenueCurrency) ?? "USD",
    country: readString(record.country),
    state: readString(record.state),
    city: readString(record.city),
    technologies: readList(record.technologies),
    keywords: readList(record.keywords),
    firstName: readString(record.firstName),
    lastName: readString(record.lastName),
    jobTitle: readString(record.jobTitle),
    department: readString(record.department),
    email: email && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) ? email : null,
    phone: readString(record.phone),
    linkedinUrl:
      linkedinUrl && !/^https?:\/\//i.test(linkedinUrl)
        ? `https://${linkedinUrl.replace(/^\/+/, "")}`
        : linkedinUrl,
    sourceUrl: sourceUrl && /^https?:\/\//i.test(sourceUrl) ? sourceUrl : null,
  };
}
