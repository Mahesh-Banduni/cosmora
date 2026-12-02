import { PageHeader } from "@/app/components/dashboard/PageHeader";
import { Card, EmptyState } from "@/app/components/dashboard/Card";
import Button from "@/app/components/ui/store/Button";
import SearchInput from "@/app/components/ui/store/SearchInput";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/app/components/ui/store/Table";
import { prisma } from "@/lib/prisma";
import { formatNumber } from "@/lib/utils";
import type { Prisma } from "@/lib/generated/prisma/client";
import { firstSearchParam, type PageSearchParams } from "@/lib/search-params";
import AutoSubmitSelect from "@/app/components/ui/store/AutoSubmitSelect";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 25;
const COMPANY_STATUSES = ["AVAILABLE", "RESERVED", "LOCKED", "ARCHIVED"] as const;

export default async function AdminContactsPage({
  searchParams,
}: {
  searchParams: PageSearchParams;
}) {
  const params = await searchParams;
  const q = firstSearchParam(params.q);
  const page = firstSearchParam(params.page);
  const companyStatus = firstSearchParam(params.companyStatus);
  const query = q?.trim() ?? "";
  const statusFilter = COMPANY_STATUSES.includes(companyStatus as (typeof COMPANY_STATUSES)[number]) ? companyStatus! : "";
  const currentPage = Math.max(1, Number.parseInt(page ?? "1", 10) || 1);
  const skip = (currentPage - 1) * PAGE_SIZE;

  const where: Prisma.ContactWhereInput = {
    ...(statusFilter ? { company: { is: { status: statusFilter as Prisma.CompanyWhereInput["status"] } } } : {}),
    ...(query ? {
      OR: [
        { email: { contains: query, mode: "insensitive" } },
        { firstName: { contains: query, mode: "insensitive" } },
        { lastName: { contains: query, mode: "insensitive" } },
        { jobTitle: { contains: query, mode: "insensitive" } },
        { company: { name: { contains: query, mode: "insensitive" } } },
      ],
    } : {}),
  };

  const [contacts, total] = await Promise.all([
    prisma.contact.findMany({
      where,
      include: { company: { select: { id: true, name: true } } },
      orderBy: { createdAt: "desc" },
      skip,
      take: PAGE_SIZE,
    }),
    prisma.contact.count({ where }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const previousHref = `/admin/contacts?q=${encodeURIComponent(query)}&companyStatus=${encodeURIComponent(statusFilter)}&page=${currentPage - 1}`;
  const nextHref = `/admin/contacts?q=${encodeURIComponent(query)}&companyStatus=${encodeURIComponent(statusFilter)}&page=${currentPage + 1}`;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Contacts"
        description="Decision makers and points of contact linked to companies in the master database."
        actions={
          <form method="get" className="grid w-full gap-2 sm:w-auto sm:grid-cols-[minmax(200px,1fr)_190px_auto]">
            <SearchInput name="q" defaultValue={query} placeholder="Search name, email, company..." />
            <AutoSubmitSelect
              name="companyStatus"
              defaultValue={statusFilter}
              aria-label="Filter contacts by company availability"
              className="h-10 rounded-[var(--radius-md)] border border-[var(--input)] bg-[var(--surface)] px-3 text-[13px] text-[var(--text-primary)]"
            >
              <option value="">All company statuses</option>
              <option value="AVAILABLE">Available</option>
              <option value="RESERVED">Reserved</option>
              <option value="LOCKED">Locked</option>
              <option value="ARCHIVED">Archived</option>
            </AutoSubmitSelect>
            <Button type="submit" variant="primary" size="md">
              Search
            </Button>
          </form>
        }
      />

      <Card
        title="Contact directory"
        description={`${formatNumber(total)} ${total === 1 ? "contact" : "contacts"} matching current filters`}
      >
        {contacts.length === 0 ? (
          <EmptyState
            title="No contacts found"
            description={
              query
                ? "No contacts match your search. Try a different term."
                : "Import a lead file or add a contact from a company page."
            }
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Job title</TableHead>
                <TableHead>Company</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Phone</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {contacts.map((contact) => (
                <TableRow key={contact.id}>
                  <TableCell>
                    <span className="text-[13px] font-medium text-[var(--text-primary)]">
                      {[contact.firstName, contact.lastName]
                        .filter(Boolean)
                        .join(" ") || "—"}
                    </span>
                  </TableCell>
                  <TableCell className="text-[13px] text-[var(--text-secondary)]">
                    {contact.jobTitle || "—"}
                  </TableCell>
                  <TableCell>
                    {contact.company?.id ? (
                      <a
                        href={`/admin/leads/${contact.company.id}`}
                        className="text-[13px] font-medium text-[var(--text-primary)] underline decoration-[var(--border)] underline-offset-4 transition-colors hover:decoration-[var(--primary)]"
                      >
                        {contact.company.name}
                      </a>
                    ) : (
                      <span className="text-[13px] text-[var(--text-muted)]">—</span>
                    )}
                  </TableCell>
                  <TableCell className="font-mono text-[12px] text-[var(--text-secondary)]">
                    {contact.email || "—"}
                  </TableCell>
                  <TableCell className="font-mono text-[12px] text-[var(--text-secondary)]">
                    {contact.phone || "—"}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--card)] px-4 py-3">
        <span data-numeric className="text-[13px] text-[var(--text-muted)]">
          {formatNumber(total)} contact{total === 1 ? "" : "s"} · Page {currentPage} of {totalPages}
        </span>
        <nav className="flex items-center gap-2" aria-label="Contacts pagination">
          {currentPage > 1 ? (
            <a
              href={previousHref}
              className="inline-flex h-8 items-center rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] px-3 text-[13px] font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-hover)]"
            >
              Previous
            </a>
          ) : null}
          {currentPage < totalPages ? (
            <a
              href={nextHref}
              className="inline-flex h-8 items-center rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] px-3 text-[13px] font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-hover)]"
            >
              Next
            </a>
          ) : null}
        </nav>
      </div>
    </div>
  );
}
