import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { PageHeader } from "@/app/components/dashboard/PageHeader";
import { Card, Badge, EmptyState } from "@/app/components/dashboard/Card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/app/components/ui/store/Table";
import { ScrollText } from "lucide-react";
import { formatDateTime, formatNumber } from "@/lib/utils";
import type { Prisma } from "@/lib/generated/prisma/client";
import { firstSearchParam, type PageSearchParams } from "@/lib/search-params";
import AutoSubmitSelect from "@/app/components/ui/store/AutoSubmitSelect";
import Button from "@/app/components/ui/store/Button";
import SearchInput from "@/app/components/ui/store/SearchInput";

export const dynamic = "force-dynamic";

export default async function AuditPage({
  searchParams,
}: {
  searchParams: PageSearchParams;
}) {
  await requireAdmin();
  const params = await searchParams;
  const page = firstSearchParam(params.page);
  const q = firstSearchParam(params.q);
  const entity = firstSearchParam(params.entity);
  const currentPage = Math.max(1, Number(page ?? 1) || 1);
  const query = q?.trim() ?? "";
  const PAGE_SIZE = 50;
  const where: Prisma.AuditLogWhereInput = {
    ...(entity ? { entityType: entity } : {}),
    ...(query ? {
      OR: [
        { action: { contains: query, mode: "insensitive" } },
        { entityType: { contains: query, mode: "insensitive" } },
        { entityId: { contains: query, mode: "insensitive" } },
        { user: { name: { contains: query, mode: "insensitive" } } },
        { user: { email: { contains: query, mode: "insensitive" } } },
      ]
    } : {}),
  };

  const [entries, total, entityTypes] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      include: { user: { select: { name: true, email: true } } },
      orderBy: { createdAt: "desc" },
      skip: (currentPage - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.auditLog.count({ where }),
    prisma.auditLog.findMany({ distinct: ["entityType"], select: { entityType: true }, orderBy: { entityType: "asc" } }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <>
      <PageHeader
        title="Audit log"
        description="Immutable ledger of every administrative action, import, and automated event on the platform."
        actions={
          <form method="get" className="grid w-full gap-2 sm:w-auto sm:grid-cols-[minmax(220px,1fr)_180px_auto]">
            <SearchInput
              name="q"
              defaultValue={query}
              placeholder="Search action, actor, entity…"
              aria-label="Search audit log"
            />
            <AutoSubmitSelect
              name="entity"
              defaultValue={entity ?? ""}
              aria-label="Filter by entity type"
              className="h-10 rounded-[var(--radius-md)] border border-[var(--input)] bg-[var(--surface)] px-3 text-[13px] text-[var(--text-primary)]"
            >
              <option value="">All entity types</option>
              {entityTypes.map(({ entityType }) => (
                <option key={entityType} value={entityType}>
                  {entityType}
                </option>
              ))}
            </AutoSubmitSelect>
            <Button type="submit" variant="primary" size="md">
              Apply
            </Button>
          </form>
        }
      />

      <Card
        title="Activity trail"
        description={`${formatNumber(total)} recorded ${total === 1 ? "event" : "events"}`}
      >
        {entries.length === 0 ? (
          <EmptyState
            title={total === 0 && !query && !entity ? "No activity yet" : "No matching activity"}
            description={
              total === 0 && !query && !entity
                ? "Administrative actions will appear here as the platform is used."
                : "Try another search term or entity type."
            }
            icon={<ScrollText size={20} />}
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>When</TableHead>
                <TableHead>Actor</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Entity</TableHead>
                <TableHead>Details</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {entries.map((entry) => (
                <TableRow key={entry.id}>
                  <TableCell className="whitespace-nowrap text-[13px] text-[var(--text-secondary)]">
                    {formatDateTime(entry.createdAt)}
                  </TableCell>
                  <TableCell className="text-[13px] font-medium text-[var(--text-primary)]">
                    {entry.user?.name ?? "System"}
                  </TableCell>
                  <TableCell>
                    <Badge tone="neutral">{entry.action}</Badge>
                  </TableCell>
                  <TableCell className="text-[13px] text-[var(--text-primary)]">
                    {entry.entityType}
                    {entry.entityId ? (
                      <span className="block font-mono text-[11px] text-[var(--text-muted)]">
                        {entry.entityId}
                      </span>
                    ) : null}
                  </TableCell>
                  <TableCell className="max-w-[320px] truncate font-mono text-[12px] text-[var(--text-secondary)]">
                    {entry.metadata ? JSON.stringify(entry.metadata) : "—"}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--card)] px-4 py-3">
        <span data-numeric className="text-[13px] text-[var(--text-muted)]">
          {formatNumber(total)} results · Page {currentPage} of {totalPages}
        </span>

        <nav className="flex items-center gap-2" aria-label="Pagination">
          {currentPage > 1 ? (
            <a
              href={`/admin/audit?q=${encodeURIComponent(query)}&entity=${encodeURIComponent(entity ?? "")}&page=${currentPage - 1}`}
              className="inline-flex h-8 items-center rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] px-3 text-[13px] font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-hover)]"
            >
              Previous
            </a>
          ) : null}

          {currentPage < totalPages ? (
            <a
              href={`/admin/audit?q=${encodeURIComponent(query)}&entity=${encodeURIComponent(entity ?? "")}&page=${currentPage + 1}`}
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
