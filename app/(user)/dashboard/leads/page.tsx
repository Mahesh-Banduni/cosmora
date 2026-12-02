import type { Prisma } from "@/lib/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/app/components/dashboard/PageHeader";
import { LeadsExplorer, type LeadRow } from "@/app/components/dashboard/LeadsExplorer";
import { getCreditBalance } from "@/app/actions/leads";
import { firstSearchParam, type PageSearchParams } from "@/lib/search-params";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 10;
const LEAD_STATUSES = ["NEW", "CONTACTED", "QUALIFIED", "UNQUALIFIED", "CONVERTED", "DO_NOT_CONTACT"] as const;

export default async function LeadsPage({
  searchParams,
}: {
  searchParams: PageSearchParams;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const q = firstSearchParam(params.q);
  const status = firstSearchParam(params.status);
  const page = firstSearchParam(params.page);
  const query = q?.trim() ?? "";
  const statusFilter = LEAD_STATUSES.includes(status as (typeof LEAD_STATUSES)[number]) ? status! : "ALL";
  const currentPage = Math.max(1, Number.parseInt(page ?? "1", 10) || 1);

  const where: Prisma.LeadWhereInput = {
    // Only companies the admin has made available are ever visible.
    availability: { not: "HIDDEN" },
    company: {
      status: { in: ["AVAILABLE", "RESERVED"] },
    },
    ...(statusFilter !== "ALL"
      ? { status: statusFilter as Prisma.LeadWhereInput["status"] }
      : {}),
    ...(query
      ? {
          OR: [
            { company: { name: { contains: query, mode: "insensitive" } } },
            { company: { industry: { contains: query, mode: "insensitive" } } },
            { company: { country: { contains: query, mode: "insensitive" } } },
            { company: { city: { contains: query, mode: "insensitive" } } },
            { company: { domain: { contains: query, mode: "insensitive" } } },
            { contact: { jobTitle: { contains: query, mode: "insensitive" } } },
            // Only allow searching by contact PII on leads this user has unlocked.
            {
              AND: [
                { unlocks: { some: { userId: user.id } } },
                {
                  OR: [
                    { contact: { email: { contains: query, mode: "insensitive" } } },
                    { contact: { firstName: { contains: query, mode: "insensitive" } } },
                    { contact: { lastName: { contains: query, mode: "insensitive" } } },
                  ],
                },
              ],
            },
          ],
        }
      : {}),
  };

  const [leads, total, credits] = await Promise.all([
    prisma.lead.findMany({
      where,
      select: {
        id: true,
        availability: true,
        status: true,
        company: {
          select: {
            id: true,
            name: true,
            domain: true,
            industry: true,
            country: true,
            state: true,
            city: true,
            employeeCount: true,
            website: true,
          },
        },
        contact: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            jobTitle: true,
            email: true,
            phone: true,
            linkedinUrl: true,
            department: true,
          },
        },
        unlocks: { where: { userId: user.id }, select: { id: true } },
        scores: {
          where: { icp: { userId: user.id } },
          orderBy: { score: "desc" },
          take: 1,
          select: {
            score: true,
            explanation: true,
            breakdown: true,
            icp: { select: { id: true, name: true } },
          },
        },
        savedBy: { where: { userId: user.id }, select: { id: true } },
        tags: {
          where: { userId: user.id },
          select: { id: true, name: true, color: true },
        },
        notes: {
          where: { userId: user.id },
          orderBy: { createdAt: "desc" },
          select: { id: true, body: true, createdAt: true },
        },
      },
      orderBy: { createdAt: "desc" },
      skip: (currentPage - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.lead.count({ where }),
    getCreditBalance(user.id),
  ]);

  const rows: LeadRow[] = leads.map((lead) => {
    const topScore = lead.scores[0] ?? null;
    const breakdown = topScore?.breakdown as
      | { matchedCriteria?: string[] }
      | null
      | undefined;
    const isUnlocked = lead.unlocks.length > 0;

    return {
      id: lead.id,
      availability: lead.availability,
      isUnlocked,
      status: lead.status,
      company: {
        id: lead.company?.id ?? "",
        name: lead.company?.name ?? "Unknown company",
        domain: lead.company?.domain ?? null,
        industry: lead.company?.industry ?? null,
        country: lead.company?.country ?? null,
        state: lead.company?.state ?? null,
        city: lead.company?.city ?? null,
        employeeCount: lead.company?.employeeCount ?? null,
        website: lead.company?.website ?? null,
      },
      contactPreview: lead.contact
        ? {
            name: `${lead.contact.firstName} ${lead.contact.lastName}`,
            jobTitle: lead.contact.jobTitle,
          }
        : null,
      score: topScore?.score ?? null,
      icpId: topScore?.icp.id ?? null,
      icpName: topScore?.icp.name ?? null,
      explanation: topScore?.explanation ?? null,
      matchedCriteria: breakdown?.matchedCriteria ?? [],
      isSaved: lead.savedBy.length > 0,
      tags: lead.tags.map((tag) => ({ name: tag.name, color: tag.color })),
      notes: lead.notes.map((note) => ({ id: note.id, body: note.body })),
      // Contact details stay hidden until THIS user spends a credit.
      contact:
        isUnlocked && lead.contact
          ? {
              id: lead.contact.id,
              firstName: lead.contact.firstName,
              lastName: lead.contact.lastName,
              jobTitle: lead.contact.jobTitle,
              email: lead.contact.email,
              phone: lead.contact.phone,
              linkedinUrl: lead.contact.linkedinUrl,
            }
          : null,
    };
  });
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <>
      <PageHeader
        title="Match leads"
        description="Every lead here passed your ICP and is available to you. Unlock a lead to reveal full contact details."
      />

      <LeadsExplorer
        leads={rows}
        credits={credits}
        query={query}
        filter={statusFilter}
        page={currentPage}
        totalPages={totalPages}
        totalResults={total}
      />

    </>
  );
}
