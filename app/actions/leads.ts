"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { authorizeAction } from "@/lib/rbac";
import { checkRateLimit } from "@/lib/rate-limit";
import { getCachedCreditBalance, invalidateCredits } from "@/lib/cache";
import { runIcpMatch } from "@/lib/lead-matching";
import {
  parseNaturalLanguageRequirements,
  explainLeadScore,
  type ParsedRequirements,
} from "@/lib/lead-intelligence";
import {
  addNoteSchema,
  addTagSchema,
  icpSchema,
  idSchema,
  parseRequirementsSchema,
  updateLeadStatusSchema,
  validateSchema,
} from "@/lib/validation";
import {
  fail,
  messageOf,
  ok,
  parseString,
  type ActionResult,
} from "@/lib/utils";

/* ==========================================================================
   ICPs
   ========================================================================== */

export async function parseRequirementsAction(
  _prev: ActionResult<ParsedRequirements> | null,
  formData: FormData
): Promise<ActionResult<ParsedRequirements>> {
  const auth = await authorizeAction<ParsedRequirements>("icps:write");
  if (!auth.ok) return auth.result;

  const v = validateSchema(parseRequirementsSchema, {
    requirements: formData.get("requirements"),
  });
  if (!v.ok) return v.result;

  const rl = checkRateLimit(`ai-parse:${auth.user.id}`, {
    limit: 20,
    windowMs: 60_000,
  });
  if (!rl.allowed) {
    return fail(`Rate limit reached. Try again in ${rl.retryAfterSec}s.`);
  }

  return ok(await parseNaturalLanguageRequirements(v.data.requirements));
}

export async function createIcpAction(
  _prev: ActionResult<{ id: string }> | null,
  formData: FormData
): Promise<ActionResult<{ id: string }>> {
  const auth = await authorizeAction<{ id: string }>("icps:write");
  if (!auth.ok) return auth.result;
  const user = auth.user;

  const v = validateSchema(icpSchema, {
    name: formData.get("name"),
    description: formData.get("description"),
    naturalLanguageRequirements: formData.get("naturalLanguageRequirements"),
    industries: formData.get("industries"),
    countries: formData.get("countries"),
    states: formData.get("states"),
    cities: formData.get("cities"),
    jobTitles: formData.get("jobTitles"),
    technologies: formData.get("technologies"),
    keywords: formData.get("keywords"),
    exclusions: formData.get("exclusions"),
    sizeMin: formData.get("sizeMin"),
    sizeMax: formData.get("sizeMax"),
    revenueMin: formData.get("revenueMin"),
    revenueMax: formData.get("revenueMax"),
  });
  if (!v.ok) return v.result;

  try {
    const icp = await prisma.icp.create({
      data: {
        ...v.data,
        userId: user.id,
        organizationId: user.organizationId,
      },
    });

    revalidatePath("/dashboard/icps");
    return ok({ id: icp.id }, "ICP saved.");
  } catch (error) {
    return fail(messageOf(error));
  }
}

export async function updateIcpAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const auth = await authorizeAction("icps:write");
  if (!auth.ok) return auth.result;
  const user = auth.user;

  const idCheck = validateSchema(idSchema, formData.get("id"));
  if (!idCheck.ok) return fail("ICP id is required.");
  const id = idCheck.data;

  const existing = await prisma.icp.findFirst({ where: { id, userId: user.id } });
  if (!existing) return fail("You do not have access to that ICP.");

  const v = validateSchema(icpSchema, {
    name: parseString(formData.get("name")) ?? existing.name,
    description: formData.get("description"),
    naturalLanguageRequirements: formData.get("naturalLanguageRequirements"),
    industries: formData.get("industries"),
    countries: formData.get("countries"),
    states: formData.get("states"),
    cities: formData.get("cities"),
    jobTitles: formData.get("jobTitles"),
    technologies: formData.get("technologies"),
    keywords: formData.get("keywords"),
    exclusions: formData.get("exclusions"),
    sizeMin: formData.get("sizeMin"),
    sizeMax: formData.get("sizeMax"),
    revenueMin: formData.get("revenueMin"),
    revenueMax: formData.get("revenueMax"),
  });
  if (!v.ok) return v.result;

  try {
    await prisma.icp.update({
      where: { id },
      data: v.data,
    });

    revalidatePath("/dashboard/icps");
    revalidatePath(`/dashboard/icps/${id}`);
    return ok(undefined, "ICP updated.");
  } catch (error) {
    return fail(messageOf(error));
  }
}

export async function deleteIcpAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const auth = await authorizeAction("icps:write");
  if (!auth.ok) return auth.result;
  const user = auth.user;

  const idCheck = validateSchema(idSchema, formData.get("id"));
  if (!idCheck.ok) return fail("ICP id is required.");
  const id = idCheck.data;

  const existing = await prisma.icp.findFirst({ where: { id, userId: user.id } });
  if (!existing) return fail("You do not have access to that ICP.");

  await prisma.icp.delete({ where: { id } });
  revalidatePath("/dashboard/icps");
  return ok(undefined, "ICP deleted.");
}

export async function runMatchAction(
  _prev: ActionResult<{ matched: number; total: number }> | null,
  formData: FormData
): Promise<ActionResult<{ matched: number; total: number }>> {
  const auth = await authorizeAction<{ matched: number; total: number }>("icps:write");
  if (!auth.ok) return auth.result;
  const user = auth.user;

  const idCheck = validateSchema(idSchema, formData.get("icpId"));
  if (!idCheck.ok) return fail("ICP id is required.");
  const icpId = idCheck.data;

  const icp = await prisma.icp.findFirst({ where: { id: icpId, userId: user.id } });
  if (!icp) return fail("You do not have access to that ICP.");

  try {
    const result = await runIcpMatch(icp);

    revalidatePath("/dashboard/leads");
    revalidatePath("/dashboard");
    revalidatePath(`/dashboard/icps/${icpId}`);

    return ok(
      result,
      `Matched ${result.matched} of ${result.total} companies evaluated.`
    );
  } catch (error) {
    return fail(messageOf(error));
  }
}

/* ==========================================================================
   Leads
   ========================================================================== */

/** Current credit balance, cached and derived from the ledger. */
export async function getCreditBalance(userId: string): Promise<number> {
  return getCachedCreditBalance(userId);
}

export async function unlockLeadAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const auth = await authorizeAction("leads:unlock");
  if (!auth.ok) return auth.result;
  const user = auth.user;

  const idCheck = validateSchema(idSchema, formData.get("leadId"));
  if (!idCheck.ok) return fail("Lead id is required.");
  const leadId = idCheck.data;

  try {
    const outcome = await prisma.$transaction(async (tx) => {
      // Serialize concurrent credit/unlock operations for this user.
      await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${user.id} FOR UPDATE`;

      const lead = await tx.lead.findUnique({
        where: { id: leadId },
        include: { company: true },
      });

      if (!lead) return fail("That lead no longer exists.");
      if (!lead.company) return fail("This lead has no company record.");

      const alreadyUnlocked = await tx.leadUnlock.findUnique({
        where: { leadId_userId: { leadId, userId: user.id } },
      });

      if (alreadyUnlocked) {
        return ok(undefined, "You already have access to this lead.");
      }

      // Backend permission check: hidden leads or locked/archived companies are never unlockable.
      if (
        lead.availability === "HIDDEN" ||
        lead.company.status === "LOCKED" ||
        lead.company.status === "ARCHIVED"
      ) {
        return fail("This company is not currently available.");
      }

      const latest = await tx.creditTransaction.findFirst({
        where: { userId: user.id },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        select: { balanceAfter: true },
      });
      const balance = latest?.balanceAfter ?? 0;

      if (balance < 1) {
        return fail("You are out of credits. Ask an administrator for more.");
      }

      await tx.leadUnlock.create({
        data: { leadId, userId: user.id, creditsUsed: 1 },
      });

      await tx.creditTransaction.create({
        data: {
          userId: user.id,
          amount: -1,
          balanceAfter: balance - 1,
          reason: `Unlocked ${lead.company.name}`,
        },
      });

      return ok(undefined, "Lead unlocked.");
    });

    if (outcome.ok) {
      invalidateCredits(user.id);
      revalidatePath("/dashboard/leads");
      revalidatePath("/dashboard/saved");
      revalidatePath("/dashboard");
      revalidatePath("/dashboard/settings");
    }

    return outcome;
  } catch (error) {
    return fail(messageOf(error));
  }
}

export async function toggleSavedLeadAction(
  _prev: ActionResult<{ saved: boolean }> | null,
  formData: FormData
): Promise<ActionResult<{ saved: boolean }>> {
  const auth = await authorizeAction<{ saved: boolean }>("leads:crm:write");
  if (!auth.ok) return auth.result;
  const user = auth.user;

  const idCheck = validateSchema(idSchema, formData.get("leadId"));
  if (!idCheck.ok) return fail("Lead id is required.");
  const leadId = idCheck.data;

  const existing = await prisma.savedLead.findUnique({
    where: { leadId_userId: { leadId, userId: user.id } },
  });

  if (existing) {
    await prisma.savedLead.delete({
      where: { id: existing.id },
    });
    revalidatePath("/dashboard/leads");
    revalidatePath("/dashboard/saved");
    return ok({ saved: false }, "Removed from saved leads.");
  }

  const lead = await prisma.lead.findFirst({
    where: {
      id: leadId,
      availability: { not: "HIDDEN" },
      company: { status: { in: ["AVAILABLE", "RESERVED"] } },
    },
    select: { id: true },
  });
  if (!lead) return fail("This lead is not available to save.");

  await prisma.savedLead.create({ data: { leadId, userId: user.id } });
  revalidatePath("/dashboard/leads");
  revalidatePath("/dashboard/saved");
  return ok({ saved: true }, "Saved.");
}

export async function addTagAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const auth = await authorizeAction("leads:crm:write");
  if (!auth.ok) return auth.result;
  const user = auth.user;

  const v = validateSchema(addTagSchema, {
    leadId: formData.get("leadId"),
    name: formData.get("name"),
    color: formData.get("color"),
  });
  if (!v.ok) return v.result;

  const { leadId, name, color } = v.data;

  const unlocked = await prisma.leadUnlock.findUnique({
    where: { leadId_userId: { leadId, userId: user.id } },
    select: { id: true },
  });
  if (!unlocked) return fail("Unlock this lead before adding tags.");

  try {
    await prisma.leadTag.upsert({
      where: { leadId_userId_name: { leadId, userId: user.id, name } },
      create: { leadId, userId: user.id, name, color },
      update: { color },
    });

    revalidatePath("/dashboard/leads");
    revalidatePath("/dashboard/saved");
    return ok(undefined, "Tag added.");
  } catch (error) {
    return fail(messageOf(error));
  }
}

export async function removeTagAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const auth = await authorizeAction("leads:crm:write");
  if (!auth.ok) return auth.result;
  const user = auth.user;

  const idCheck = validateSchema(idSchema, formData.get("leadId"));
  const name = parseString(formData.get("name"));

  if (!idCheck.ok || !name) return fail("Lead and tag name are required.");
  const leadId = idCheck.data;

  const unlocked = await prisma.leadUnlock.findUnique({
    where: { leadId_userId: { leadId, userId: user.id } },
    select: { id: true },
  });
  if (!unlocked) return fail("Unlock this lead before managing tags.");

  await prisma.leadTag.deleteMany({ where: { leadId, userId: user.id, name } });
  revalidatePath("/dashboard/leads");
  revalidatePath("/dashboard/saved");
  return ok(undefined, "Tag removed.");
}

export async function addNoteAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const auth = await authorizeAction("leads:crm:write");
  if (!auth.ok) return auth.result;
  const user = auth.user;

  const v = validateSchema(addNoteSchema, {
    leadId: formData.get("leadId"),
    body: formData.get("body"),
  });
  if (!v.ok) return v.result;

  const { leadId, body } = v.data;

  const unlocked = await prisma.leadUnlock.findUnique({
    where: { leadId_userId: { leadId, userId: user.id } },
    select: { id: true },
  });
  if (!unlocked) return fail("Unlock this lead before adding notes.");

  await prisma.leadNote.create({ data: { leadId, userId: user.id, body } });
  revalidatePath("/dashboard/leads");
  revalidatePath("/dashboard/saved");
  return ok(undefined, "Note added.");
}

export async function deleteNoteAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const auth = await authorizeAction("leads:crm:write");
  if (!auth.ok) return auth.result;
  const user = auth.user;

  const idCheck = validateSchema(idSchema, formData.get("id"));
  if (!idCheck.ok) return fail("Note id is required.");

  await prisma.leadNote.deleteMany({ where: { id: idCheck.data, userId: user.id } });
  revalidatePath("/dashboard/leads");
  return ok(undefined, "Note deleted.");
}

export async function updateLeadStatusAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const auth = await authorizeAction("leads:crm:write");
  if (!auth.ok) return auth.result;
  const user = auth.user;

  const v = validateSchema(updateLeadStatusSchema, {
    leadId: formData.get("leadId"),
    status: formData.get("status"),
  });
  if (!v.ok) return v.result;

  const { leadId, status } = v.data;

  const lead = await prisma.lead.findFirst({
    where: { id: leadId, unlocks: { some: { userId: user.id } } },
    select: { id: true },
  });

  if (!lead) return fail("Unlock this lead before changing its status.");

  await prisma.lead.update({
    where: { id: leadId },
    data: { status },
  });

  revalidatePath("/dashboard/leads");
  return ok(undefined, "Lead status updated.");
}

/**
 * Generates the AI explanation for an existing lead score.
 */
export async function explainScoreAction(
  _prev: ActionResult<{ explanation: string }> | null,
  formData: FormData
): Promise<ActionResult<{ explanation: string }>> {
  const auth = await authorizeAction<{ explanation: string }>("leads:explore");
  if (!auth.ok) return auth.result;
  const user = auth.user;

  const leadCheck = validateSchema(idSchema, formData.get("leadId"));
  const icpCheck = validateSchema(idSchema, formData.get("icpId"));

  if (!leadCheck.ok || !icpCheck.ok) return fail("Lead and ICP are required.");
  const leadId = leadCheck.data;
  const icpId = icpCheck.data;

  const rl = checkRateLimit(`ai-explain:${user.id}`, {
    limit: 20,
    windowMs: 60_000,
  });
  if (!rl.allowed) {
    return fail(`Rate limit reached. Try again in ${rl.retryAfterSec}s.`);
  }

  const score = await prisma.leadScore.findUnique({
    where: { leadId_icpId: { leadId, icpId } },
    include: {
      lead: { include: { company: true, contact: true } },
      icp: true,
    },
  });

  if (!score || score.icp.userId !== user.id) {
    return fail("This lead has not been scored against that ICP yet.");
  }

  const unlocked = await prisma.leadUnlock.findUnique({
    where: { leadId_userId: { leadId, userId: user.id } },
    select: { id: true },
  });
  if (!unlocked) return fail("Unlock this lead before explaining its score.");

  const criteria = Array.isArray(score.breakdown)
    ? []
    : ((score.breakdown as { matchedCriteria?: string[] } | null)?.matchedCriteria ?? []);

  const company = score.lead.company;

  if (!company) return fail("Company record is missing.");

  const explanation = await explainLeadScore(
    {
      name: score.icp.name,
      industries: score.icp.industries,
      jobTitles: score.icp.jobTitles,
      technologies: score.icp.technologies,
    },
    {
      name: company.name,
      industry: company.industry,
      employeeCount: company.employeeCount,
      country: company.country,
      technologies: company.technologies,
    },
    score.lead.contact
      ? { jobTitle: score.lead.contact.jobTitle }
      : null,
    score.score,
    criteria
  );

  await prisma.leadScore.update({
    where: { id: score.id },
    data: { explanation },
  });

  revalidatePath("/dashboard/leads");
  return ok({ explanation });
}