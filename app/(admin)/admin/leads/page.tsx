import type { Prisma } from "@/lib/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/app/components/dashboard/PageHeader";
import { Card } from "@/app/components/dashboard/Card";
import {
  CreateCompanyForm,
  LeadsTable,
  type CompanyRow,
} from "@/app/components/admin/LeadsTable";
import { formatNumber } from "@/lib/utils";
import { firstSearchParam, type PageSearchParams } from "@/lib/search-params";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 25;
const COMPANY_STATUSES = ["AVAILABLE", "RESERVED", "LOCKED", "ARCHIVED"] as const;

export default async function AdminLeadsPage({
  searchParams,
}: {
  searchParams: PageSearchParams;
}) {
  const params = await searchParams;
  const q = firstSearchParam(params.q);
  const page = firstSearchParam(params.page);
  const status = firstSearchParam(params.status);
  const query = q?.trim() ?? "";
  const statusFilter = COMPANY_STATUSES.includes(status as (typeof COMPANY_STATUSES)[number]) ? status! : "ALL";
  const currentPage = Math.max(1, Number(page ?? 1) || 1);

  const where: Prisma.CompanyWhereInput = {
    ...(statusFilter !== "ALL" ? { status: statusFilter as Prisma.CompanyWhereInput["status"] } : {}),
    ...(query ? {
      OR: [
        { name: { contains: query, mode: "insensitive" } },
        { domain: { contains: query, mode: "insensitive" } },
        { industry: { contains: query, mode: "insensitive" } },
        { country: { contains: query, mode: "insensitive" } },
        { city: { contains: query, mode: "insensitive" } },
      ],
    } : {}),
  };

  const [companies, total] = await Promise.all([
    prisma.company.findMany({
      where,
      include: { _count: { select: { contacts: true } } },
      orderBy: { createdAt: "desc" },
      skip: (currentPage - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.company.count({ where }),
  ]);

  const rows: CompanyRow[] = companies.map((company) => ({
    id: company.id,
    name: company.name,
    domain: company.domain,
    industry: company.industry,
    country: company.country,
    employeeCount: company.employeeCount,
    status: company.status,
    isVerified: company.isVerified,
    qualityScore: company.qualityScore,
    contactCount: company._count.contacts,
  }));

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <>
      <PageHeader
        title="Companies"
        description="Master directory of companies in Cosmora. Visibility status determines which records users can discover and match."
        actions={<CreateCompanyForm />}
      />

      <Card
        title="Company directory"
        description={`${formatNumber(total)} matching ${total === 1 ? "company" : "companies"}`}
      >
        <LeadsTable companies={rows} query={query} statusFilter={statusFilter} />
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--card)] px-4 py-3">
        <span data-numeric className="text-[13px] text-[var(--text-muted)]">
          Showing <span className="font-medium text-[var(--text-primary)]">{rows.length}</span> of{" "}
          <span className="font-medium text-[var(--text-primary)]">{formatNumber(total)}</span> companies
        </span>

        <nav className="flex items-center gap-2" aria-label="Pagination">
          {currentPage > 1 ? (
            <a
              href={`/admin/leads?q=${encodeURIComponent(query)}&status=${encodeURIComponent(statusFilter)}&page=${currentPage - 1}`}
              className="inline-flex h-8 items-center rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] px-3 text-[13px] font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-hover)]"
            >
              Previous
            </a>
          ) : null}

          <span data-numeric className="px-2 text-[13px] text-[var(--text-secondary)]">
            Page {currentPage} of {totalPages}
          </span>

          {currentPage < totalPages ? (
            <a
              href={`/admin/leads?q=${encodeURIComponent(query)}&status=${encodeURIComponent(statusFilter)}&page=${currentPage + 1}`}
              className="inline-flex h-8 items-center rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] px-3 text-[13px] font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-hover)]"
            >
              Next
            </a>
          ) : null}
        </nav>
      </div>
    </>
  );
}
