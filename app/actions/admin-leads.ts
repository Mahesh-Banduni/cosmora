"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { authorizeAction } from "@/lib/rbac";
import { invalidateAdminOverview } from "@/lib/cache";
import { parseLeadFile } from "@/lib/lead-import";
import {
  companySchema,
  contactSchema,
  idSchema,
  setCompanyAvailabilitySchema,
  validateSchema,
} from "@/lib/validation";
import {
  audit,
  fail,
  messageOf,
  ok,
  type ActionResult,
} from "@/lib/utils";

const MAX_IMPORT_BYTES = 10 * 1024 * 1024; // 10 MB
const ALLOWED_IMPORT_EXT = /\.(csv|tsv|txt)$/i;

export async function createCompanyAction(
  _prev: ActionResult<{ id: string }> | null,
  formData: FormData
): Promise<ActionResult<{ id: string }>> {
  const auth = await authorizeAction<{ id: string }>("leads:pool:write");
  if (!auth.ok) return auth.result;
  const user = auth.user;

  const v = validateSchema(companySchema, {
    name: formData.get("name"),
    domain: formData.get("domain"),
    website: formData.get("website"),
    industry: formData.get("industry"),
    description: formData.get("description"),
    employeeCount: formData.get("employeeCount"),
    revenueMin: formData.get("revenueMin"),
    revenueMax: formData.get("revenueMax"),
    country: formData.get("country"),
    state: formData.get("state"),
    city: formData.get("city"),
    technologies: formData.get("technologies"),
    keywords: formData.get("keywords"),
    isVerified: formData.get("isVerified") === "on",
  });
  if (!v.ok) return v.result;

  try {
    const company = await prisma.$transaction(async (tx) => {
      const created = await tx.company.create({
        data: v.data,
      });

      await tx.lead.create({
        data: { companyId: created.id, availability: "PREVIEW" },
      });

      return created;
    });

    invalidateAdminOverview();

    await audit({
      userId: user.id,
      action: "company.create",
      entityType: "Company",
      entityId: company.id,
    });

    revalidatePath("/admin/leads");
    revalidatePath("/dashboard/leads");
    return ok({ id: company.id }, "Company created.");
  } catch (error) {
    return fail(messageOf(error));
  }
}

export async function updateCompanyAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult<{ id: string }>> {
  const auth = await authorizeAction<{ id: string }>("leads:pool:write");
  if (!auth.ok) return auth.result;
  const user = auth.user;

  const idCheck = validateSchema(idSchema, formData.get("id"));
  if (!idCheck.ok) return fail("Company id is required.");
  const id = idCheck.data;

  const v = validateSchema(companySchema, {
    name: formData.get("name"),
    domain: formData.get("domain"),
    website: formData.get("website"),
    industry: formData.get("industry"),
    description: formData.get("description"),
    employeeCount: formData.get("employeeCount"),
    revenueMin: formData.get("revenueMin"),
    revenueMax: formData.get("revenueMax"),
    country: formData.get("country"),
    state: formData.get("state"),
    city: formData.get("city"),
    technologies: formData.get("technologies"),
    keywords: formData.get("keywords"),
    isVerified: formData.get("isVerified") === "on",
  });
  if (!v.ok) return v.result;

  try {
    await prisma.company.update({
      where: { id },
      data: v.data,
    });

    invalidateAdminOverview();

    await audit({
      userId: user.id,
      action: "company.update",
      entityType: "Company",
      entityId: id,
    });

    revalidatePath("/admin/leads");
    revalidatePath(`/admin/leads/${id}`);
    return ok({ id }, "Company updated.");
  } catch (error) {
    return fail(messageOf(error));
  }
}

export async function deleteCompanyAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const auth = await authorizeAction("leads:pool:write");
  if (!auth.ok) return auth.result;
  const user = auth.user;

  const idCheck = validateSchema(idSchema, formData.get("id"));
  if (!idCheck.ok) return fail("Company id is required.");
  const id = idCheck.data;

  try {
    await prisma.company.delete({ where: { id } });
    invalidateAdminOverview();
    await audit({
      userId: user.id,
      action: "company.delete",
      entityType: "Company",
      entityId: id,
    });

    revalidatePath("/admin/leads");
    return ok(undefined, "Company deleted.");
  } catch (error) {
    return fail(messageOf(error));
  }
}

/**
 * Sets whether a company's leads may be shown to users, which is the
 * admin-controlled availability switch for the whole lead pool.
 */
export async function setCompanyAvailabilityAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const auth = await authorizeAction("leads:pool:write");
  if (!auth.ok) return auth.result;
  const user = auth.user;

  const v = validateSchema(setCompanyAvailabilitySchema, {
    id: formData.get("id"),
    status: formData.get("status"),
  });
  if (!v.ok) return v.result;

  const { id, status } = v.data;

  try {
    await prisma.$transaction([
      prisma.company.update({
        where: { id },
        data: { status },
      }),
      prisma.lead.updateMany({
        where: { companyId: id },
        data: {
          availability:
            status === "LOCKED" || status === "ARCHIVED" ? "HIDDEN" : "PREVIEW",
        },
      }),
    ]);

    invalidateAdminOverview();

    await audit({
      userId: user.id,
      action: "company.availability",
      entityType: "Company",
      entityId: id,
      metadata: { status },
    });

    revalidatePath("/admin/leads");
    return ok(undefined, "Availability updated.");
  } catch (error) {
    return fail(messageOf(error));
  }
}

export async function verifyCompanyAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const auth = await authorizeAction("leads:pool:write");
  if (!auth.ok) return auth.result;
  const user = auth.user;

  const idCheck = validateSchema(idSchema, formData.get("id"));
  if (!idCheck.ok) return fail("Company id is required.");
  const id = idCheck.data;
  const verified = formData.get("verified") === "true";

  try {
    const existing = await prisma.company.findUnique({
      where: { id },
      select: { qualityScore: true },
    });
    if (!existing) return fail("Company not found.");

    await prisma.company.update({
      where: { id },
      data: {
        isVerified: verified,
        lastVerifiedAt: verified ? new Date() : null,
        qualityScore: verified ? Math.max(existing.qualityScore, 50) : existing.qualityScore,
      },
    });

    invalidateAdminOverview();

    await audit({
      userId: user.id,
      action: verified ? "company.verify" : "company.unverify",
      entityType: "Company",
      entityId: id,
    });

    revalidatePath("/admin/leads");
    return ok(undefined, verified ? "Company verified." : "Verification removed.");
  } catch (error) {
    return fail(messageOf(error));
  }
}

export async function createContactAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult<{ id: string }>> {
  const auth = await authorizeAction<{ id: string }>("leads:pool:write");
  if (!auth.ok) return auth.result;

  const v = validateSchema(contactSchema, {
    companyId: formData.get("companyId"),
    firstName: formData.get("firstName"),
    lastName: formData.get("lastName"),
    email: formData.get("email"),
    jobTitle: formData.get("jobTitle"),
    department: formData.get("department"),
    phone: formData.get("phone"),
    linkedinUrl: formData.get("linkedinUrl"),
  });
  if (!v.ok) return v.result;

  const { companyId, firstName, lastName, email, jobTitle, department, phone, linkedinUrl } =
    v.data;

  try {
    const contact = await prisma.contact.create({
      data: {
        companyId,
        firstName,
        lastName,
        email,
        jobTitle,
        department,
        phone,
        linkedinUrl,
      },
    });

    invalidateAdminOverview();

    const lead = await prisma.lead.findFirst({
      where: { companyId },
      select: { id: true, contactId: true },
    });
    if (!lead) {
      const company = await prisma.company.findUnique({
        where: { id: companyId },
        select: { status: true },
      });
      await prisma.lead.create({
        data: {
          companyId,
          contactId: contact.id,
          availability:
            company?.status === "LOCKED" || company?.status === "ARCHIVED"
              ? "HIDDEN"
              : "PREVIEW",
        },
      });
    } else if (!lead.contactId) {
      await prisma.lead.update({
        where: { id: lead.id },
        data: { contactId: contact.id },
      });
    }

    revalidatePath("/admin/contacts");
    revalidatePath(`/admin/leads/${companyId}`);
    revalidatePath("/dashboard/leads");
    return ok({ id: contact.id }, "Contact created.");
  } catch (error) {
    return fail(messageOf(error));
  }
}

export async function deleteContactAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const auth = await authorizeAction("leads:pool:write");
  if (!auth.ok) return auth.result;
  const user = auth.user;

  const idCheck = validateSchema(idSchema, formData.get("id"));
  if (!idCheck.ok) return fail("Contact id is required.");
  const id = idCheck.data;

  try {
    const contact = await prisma.contact.delete({
      where: { id },
      select: { companyId: true },
    });
    invalidateAdminOverview();
    await audit({
      userId: user.id,
      action: "contact.delete",
      entityType: "Contact",
      entityId: id,
    });
    revalidatePath("/admin/contacts");
    revalidatePath(`/admin/leads/${contact.companyId}`);
    revalidatePath("/dashboard/leads");
    return ok(undefined, "Contact deleted.");
  } catch (error) {
    return fail(messageOf(error));
  }
}

export async function importLeadsAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<
  ActionResult<{
    jobId: string;
    imported: number;
    duplicates: number;
    invalid: number;
    total: number;
  }>
> {
  const auth = await authorizeAction<{
    jobId: string;
    imported: number;
    duplicates: number;
    invalid: number;
    total: number;
  }>("leads:import");
  if (!auth.ok) return auth.result;
  const user = auth.user;

  const file = formData.get("file");

  if (!(file instanceof File) || file.size === 0) {
    return fail("Choose a CSV or Excel file to import.");
  }

  if (file.size > MAX_IMPORT_BYTES) {
    return fail("Import file exceeds the 10 MB size limit.");
  }

  if (!ALLOWED_IMPORT_EXT.test(file.name)) {
    return fail("Only .csv, .tsv, or .txt files are supported.");
  }

  const text = await file.text();
  const parsed = parseLeadFile(text);

  if (parsed.rows.length === 0) {
    return fail("No usable rows were found in that file.");
  }

  const invalidRows = new Set(
    parsed.issues
      .filter((issue) => issue.field === "companyName" || issue.field === "email")
      .map((issue) => issue.row)
  );

  const job = await prisma.importJob.create({
    data: {
      fileName: file.name,
      status: "PROCESSING",
      totalRows: parsed.rows.length,
      invalidRows: invalidRows.size,
      errors: parsed.issues.slice(0, 100),
    },
  });

  // Pre-fetch existing companies by name in one query to avoid N+1 lookups.
  const candidateNames = Array.from(
    new Set(
      parsed.rows
        .filter((_, idx) => !invalidRows.has(idx + 1))
        .map((r) => r.companyName.trim())
    )
  );
  const existingCompanies =
    candidateNames.length > 0
      ? await prisma.company.findMany({
          where: { name: { in: candidateNames } },
          select: { name: true, domain: true },
        })
      : [];
  const existingKeys = new Set(
    existingCompanies.map((c) => `${c.name}::${c.domain ?? ""}`)
  );

  let imported = 0;
  let duplicates = 0;
  const createdCompanyIds: string[] = [];

  for (const [index, row] of parsed.rows.entries()) {
    if (invalidRows.has(index + 1)) continue;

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
      console.error(`Import row ${index + 2} failed`, error);
      duplicates += 1;
    }
  }

  await prisma.importJob.update({
    where: { id: job.id },
    data: {
      status: "COMPLETED",
      importedRows: imported,
      duplicateRows: duplicates,
      completedAt: new Date(),
      ...(createdCompanyIds.length > 0
        ? { companies: { connect: createdCompanyIds.map((id) => ({ id })) } }
        : {}),
    },
  });

  invalidateAdminOverview();

  await audit({
    userId: user.id,
    action: "lead.import",
    entityType: "ImportJob",
    entityId: job.id,
    metadata: { imported, duplicates, fileName: file.name },
  });

  revalidatePath("/admin/leads");
  revalidatePath("/admin/imports");

  return ok(
    {
      jobId: job.id,
      imported,
      duplicates,
      invalid: invalidRows.size,
      total: parsed.rows.length,
    },
    `Imported ${imported} of ${parsed.rows.length} rows.`
  );
}