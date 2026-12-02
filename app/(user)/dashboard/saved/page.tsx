import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/app/components/dashboard/PageHeader";
import { Card, EmptyState } from "@/app/components/dashboard/Card";
import Button from "@/app/components/ui/store/Button";
import { LeadsExplorer, type LeadRow } from "@/app/components/dashboard/LeadsExplorer";
import { getCreditBalance } from "@/app/actions/leads";
import type { Prisma } from "@/lib/generated/prisma/client";
import { firstSearchParam, type PageSearchParams } from "@/lib/search-params";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 10;
const LEAD_STATUSES = ["NEW", "CONTACTED", "QUALIFIED", "UNQUALIFIED", "CONVERTED", "DO_NOT_CONTACT"] as const;

export default async function SavedLeadsPage({ searchParams }: { searchParams: PageSearchParams }) {
  const user = await requireUser();
  const params = await searchParams;
  const q = firstSearchParam(params.q);
  const status = firstSearchParam(params.status);
  const page = firstSearchParam(params.page);
  const query = q?.trim() ?? "";
  const statusFilter = LEAD_STATUSES.includes(status as (typeof LEAD_STATUSES)[number]) ? status! : "ALL";
  const currentPage = Math.max(1, Number.parseInt(page ?? "1", 10) || 1);
  const leadWhere: Prisma.LeadWhereInput = {
    availability: { not: "HIDDEN" },
    company: { status: { in: ["AVAILABLE", "RESERVED"] } },
    ...(statusFilter !== "ALL" ? { status: statusFilter as Prisma.LeadWhereInput["status"] } : {}),
    ...(query ? { OR: [
      { company: { name: { contains: query, mode: "insensitive" } } },
      { company: { industry: { contains: query, mode: "insensitive" } } },
      { company: { city: { contains: query, mode: "insensitive" } } },
      { company: { country: { contains: query, mode: "insensitive" } } },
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
    ] } : {}),
  };
  const where: Prisma.SavedLeadWhereInput = { userId: user.id, lead: leadWhere };

  const [saved, total, credits] = await Promise.all([
    prisma.savedLead.findMany({
      where,
      include: {
        lead: {
          include: {
            company: true,
            contact: true,
            unlocks: { where: { userId: user.id }, select: { id: true } },
            scores: {
              where: { icp: { userId: user.id } },
              orderBy: { score: "desc" },
              take: 1,
              include: { icp: { select: { id: true, name: true } } },
            },
            tags: { where: { userId: user.id } },
            notes: { where: { userId: user.id }, orderBy: { createdAt: "desc" } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
      skip: (currentPage - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.savedLead.count({ where }),
    getCreditBalance(user.id),
  ]);
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const rows: LeadRow[] = saved
    .filter((entry) => entry.lead.company)
    .map((entry) => {
      const lead = entry.lead;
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
          id: lead.company!.id,
          name: lead.company!.name,
          domain: lead.company!.domain,
          industry: lead.company!.industry,
          country: lead.company!.country,
          state: lead.company!.state,
          city: lead.company!.city,
          employeeCount: lead.company!.employeeCount,
          website: lead.company!.website,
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
        isSaved: true,
        tags: lead.tags.map((tag) => ({ name: tag.name, color: tag.color })),
        notes: lead.notes.map((note) => ({ id: note.id, body: note.body })),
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

  return (
    <>
      <PageHeader
        title="Saved leads"
        description="Leads you bookmarked, with their tags, notes and match scores."
      />

      {rows.length === 0 && total === 0 && !query && statusFilter === "ALL" ? (
        <Card>
          <EmptyState
            title="Nothing saved yet"
            description="Save leads from the match list to keep them close."
            action={<Link href="/dashboard/leads"><Button variant="outline">Explore matching leads</Button></Link>}
          />
        </Card>
      ) : (
        <LeadsExplorer leads={rows} credits={credits} query={query} filter={statusFilter} page={currentPage} totalPages={totalPages} totalResults={total} basePath="/dashboard/saved" />
      )}

    </>
  );
}
