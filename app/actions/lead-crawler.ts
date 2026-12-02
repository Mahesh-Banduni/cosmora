"use server";

import { revalidatePath } from "next/cache";

import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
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
  await requireAdmin();

  const industry = parseString(formData.get("industry"));
  const location = parseString(formData.get("location"));

  if (!industry || !location) {
    return fail("Select both an industry and a location.");
  }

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
  const user = await requireAdmin();

  const rawRows = formData.get("rows");
  if (typeof rawRows !== "string") return fail("No lead rows were submitted.");

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawRows);
  } catch {
    return fail("The lead data could not be read. Please search again.");
  }

  if (!Array.isArray(parsed)) return fail("The lead data was malformed.");

  const rows = parsed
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

  let imported = 0;
  let duplicates = 0;
  let invalid = 0;

  for (const row of rows) {
    const name = row.companyName.trim();

    try {
      const existing = await prisma.company.findFirst({
        where: { name, domain: row.domain ?? null },
      });

      if (existing) {
        duplicates += 1;
        continue;
      }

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

      await prisma.importJob.update({
        where: { id: job.id },
        data: { companies: { connect: { id: company.id } } },
      });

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
    },
  });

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
