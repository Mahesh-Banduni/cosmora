"use server";

import { revalidatePath } from "next/cache";

import { prisma } from "@/lib/prisma";
import { authorizeAction } from "@/lib/rbac";
import { checkRateLimit } from "@/lib/rate-limit";
import { invalidateAdminOverview } from "@/lib/cache";
import { crawlerSearchSchema, validateSchema } from "@/lib/validation";
import { findLeads } from "@/lib/tavily";
import {
  normalizeCrawledRow,
  type CrawledLeadRow,
  type CrawlerSaveSummary,
} from "@/lib/lead-crawler";
import { audit, fail, messageOf, ok, parseString, type ActionResult } from "@/lib/utils";

export type CrawlerResult = Awaited<ReturnType<typeof findLeads>>;

/** Runs Tavily discovery + extraction. Results are previewed, not persisted. */
export async function runLeadCrawlerAction(
  _prev: ActionResult<CrawlerResult> | null,
  formData: FormData
): Promise<ActionResult<CrawlerResult>> {
  const auth = await authorizeAction<CrawlerResult>("leads:crawl");
  if (!auth.ok) return auth.result;

  const v = validateSchema(crawlerSearchSchema, {
    industry: formData.get("industry"),
    location: formData.get("location"),
  });
  if (!v.ok) return v.result;

  const rl = checkRateLimit(`crawler:${auth.user.id}`, {
    limit: 15,
    windowMs: 60_000,
  });
  if (!rl.allowed) {
    return fail(`Crawler rate limit reached. Try again in ${rl.retryAfterSec}s.`);
  }

  const { industry, location } = v.data;

  try {
    const result = await findLeads({ industry, location });

    if (result.rows.length === 0) {
      return fail("No leads found for that industry and location. Try a broader search.");
    }

    return ok(result, `Found ${result.rows.length} leads from ${result.sources} sources.`);
  } catch (error) {
    return fail(messageOf(error));
  }
}

/** Persists the admin-reviewed rows as Company + Contact + Lead records. */
export async function saveCrawledLeadsAction(
  _prev: ActionResult<CrawlerSaveSummary> | null,
  formData: FormData
): Promise<ActionResult<CrawlerSaveSummary>> {
  const auth = await authorizeAction<CrawlerSaveSummary>("leads:crawl");
  if (!auth.ok) return auth.result;
  const user = auth.user;

  const rawRows = formData.get("rows");
  if (typeof rawRows !== "string") return fail("No lead rows were submitted.");
  if (rawRows.length > 2_000_000) return fail("Submitted lead payload is too large.");

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawRows);
  } catch {
    return fail("The lead data could not be read. Please search again.");
  }

  if (!Array.isArray(parsed)) return fail("The lead data was malformed.");

  const rows = parsed
    .slice(0, 500)
    .map(normalizeCrawledRow)
    .filter((row): row is CrawledLeadRow => row !== null && Boolean(row.companyName.trim()));

  if (rows.length === 0) return fail("There are no valid leads to save.");

  const industry = parseString(formData.get("industry")) ?? "Unknown industry";
  const location = parseString(formData.get("location")) ?? "Unknown location";

  const job = await prisma.importJob.create({
    data: {
      fileName: `Lead crawler — ${industry} — ${location}`,
      status: "PROCESSING",
      totalRows: rows.length,
    },
  });

  // Pre-fetch existing companies in one query instead of N+1 lookups.
  const candidateNames = Array.from(new Set(rows.map((r) => r.companyName.trim())));
  const existingCompanies = await prisma.company.findMany({
    where: { name: { in: candidateNames } },
    select: { name: true, domain: true },
  });
  const existingKeys = new Set(
    existingCompanies.map((c) => `${c.name}::${c.domain ?? ""}`)
  );

  let imported = 0;
  let duplicates = 0;
  let invalid = 0;
  const createdCompanyIds: string[] = [];

  for (const row of rows) {
    const name = row.companyName.trim();
    const key = `${name}::${row.domain ?? ""}`;

    if (existingKeys.has(key)) {
      duplicates += 1;
      continue;
    }
    existingKeys.add(key);

    try {
      const company = await prisma.company.create({
        data: {
          name,
          domain: row.domain,
          website: row.website,
          industry: row.industry,
          description: row.description,
          employeeCount: row.employeeCount,
          revenueMin: row.revenueMin,
          revenueMax: row.revenueMax,
          revenueCurrency: row.revenueCurrency ?? "USD",
          country: row.country,
          state: row.state,
          city: row.city,
          technologies: row.technologies,
          keywords: row.keywords,
          isVerified: false,
        },
        select: { id: true },
      });

      let contactId: string | null = null;
      if (row.email && row.firstName && row.lastName) {
        const contact = await prisma.contact.upsert({
          where: { email: row.email.toLowerCase() },
          create: {
            companyId: company.id,
            firstName: row.firstName,
            lastName: row.lastName,
            email: row.email.toLowerCase(),
            jobTitle: row.jobTitle,
            department: row.department,
            phone: row.phone,
            linkedinUrl: row.linkedinUrl,
          },
          update: {},
          select: { id: true },
        });
        contactId = contact.id;
      }

      await prisma.lead.create({
        data: {
          companyId: company.id,
          contactId,
          availability: "PREVIEW",
        },
      });
      createdCompanyIds.push(company.id);

      imported += 1;
    } catch (error) {
      console.error(`Lead crawler row "${name}" failed`, error);
      invalid += 1;
    }
  }

  await prisma.importJob.update({
    where: { id: job.id },
    data: {
      status: "COMPLETED",
      importedRows: imported,
      duplicateRows: duplicates,
      invalidRows: invalid,
      completedAt: new Date(),
      ...(createdCompanyIds.length > 0
        ? { companies: { connect: createdCompanyIds.map((id) => ({ id })) } }
        : {}),
    },
  });

  invalidateAdminOverview();

  await audit({
    userId: user.id,
    action: "lead.crawler.save",
    entityType: "ImportJob",
    entityId: job.id,
    metadata: { imported, duplicates, invalid, total: rows.length, industry, location },
  });

  revalidatePath("/admin/lead-crawler");
  revalidatePath("/admin/leads");
  revalidatePath("/admin/contacts");
  revalidatePath("/admin/imports");

  return ok(
    { jobId: job.id, imported, duplicates, invalid, total: rows.length },
    `Saved ${imported} of ${rows.length} leads.`
  );
}
