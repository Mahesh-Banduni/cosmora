import { FileSpreadsheet } from "lucide-react";
import { PageHeader } from "@/app/components/dashboard/PageHeader";
import { Card, Badge, EmptyState } from "@/app/components/dashboard/Card";
import ImportLeadsForm from "@/app/components/admin/ImportLeadsForm";
import Button from "@/app/components/ui/store/Button";
import SearchInput from "@/app/components/ui/store/SearchInput";
import { prisma } from "@/lib/prisma";
import { formatDateTime, formatNumber } from "@/lib/utils";
import type { Prisma } from "@/lib/generated/prisma/client";
import { firstSearchParam, type PageSearchParams } from "@/lib/search-params";
import AutoSubmitSelect from "@/app/components/ui/store/AutoSubmitSelect";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 10;

export default async function AdminImportsPage({ searchParams }: { searchParams: PageSearchParams }) {
  const params = await searchParams;
  const q = firstSearchParam(params.q);
  const status = firstSearchParam(params.status);
  const page = firstSearchParam(params.page);
  const query = q?.trim() ?? "";
  const currentPage = Math.max(1, Number.parseInt(page ?? "1", 10) || 1);
  const where: Prisma.ImportJobWhereInput = {
    ...(status ? { status } : {}),
    ...(query ? { fileName: { contains: query, mode: "insensitive" } } : {}),
  };
  const [jobs, total, statuses] = await Promise.all([
    prisma.importJob.findMany({ where, orderBy: { createdAt: "desc" }, skip: (currentPage - 1) * PAGE_SIZE, take: PAGE_SIZE }),
    prisma.importJob.count({ where }),
    prisma.importJob.findMany({ distinct: ["status"], select: { status: true }, orderBy: { status: "asc" } }),
  ]);
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Import leads"
        description="Upload a CSV or Excel export to create companies and contacts. Duplicate domains and emails are skipped automatically."
      />

      <ImportLeadsForm />

      <Card
        title="Import history"
        description={`${formatNumber(total)} import ${total === 1 ? "job" : "jobs"} recorded`}
      >
        <form method="get" className="mb-5 grid gap-3 sm:grid-cols-[minmax(0,1fr)_200px_auto]">
          <SearchInput
            name="q"
            defaultValue={query}
            placeholder="Search by file name..."
            aria-label="Search imports"
          />
          <AutoSubmitSelect
            name="status"
            defaultValue={status ?? ""}
            aria-label="Filter imports by status"
            className="h-10 rounded-[var(--radius-md)] border border-[var(--input)] bg-[var(--surface)] px-3 text-[13px] text-[var(--text-primary)]"
          >
            <option value="">All statuses</option>
            {statuses.map((item) => (
              <option key={item.status} value={item.status}>
                {item.status}
              </option>
            ))}
          </AutoSubmitSelect>
          <Button type="submit" variant="primary" size="md">
            Apply
          </Button>
        </form>
        {jobs.length === 0 ? (
          <EmptyState
            title={total === 0 && !query && !status ? "No imports yet" : "No imports found"}
            description={
              total === 0 && !query && !status
                ? "Upload a CSV or Excel export to populate the database."
                : "Try a different file name or status filter."
            }
          />
        ) : (
          <ul className="divide-y divide-[var(--border)]">
            {jobs.map((job) => (
              <li
                key={job.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3.5 first:pt-0 last:pb-0"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    aria-hidden
                    className="flex size-9 shrink-0 items-center justify-center rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--muted)] text-[var(--text-secondary)]"
                  >
                    <FileSpreadsheet size={16} />
                  </span>
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <span className="truncate text-[14px] font-medium text-[var(--text-primary)]">
                      {job.fileName}
                    </span>
                    <span className="text-[12px] text-[var(--text-muted)]">
                      {formatDateTime(job.createdAt)}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span data-numeric className="text-[12px] text-[var(--text-secondary)]">
                    <span className="font-semibold text-[var(--text-primary)]">
                      {formatNumber(job.importedRows)}
                    </span>
                    /{formatNumber(job.totalRows)} rows · {formatNumber(job.duplicateRows)} duplicates
                  </span>
                  <Badge
                    dot
                    tone={
                      job.status === "COMPLETED"
                        ? "success"
                        : job.status === "PROCESSING"
                          ? "warning"
                          : "neutral"
                    }
                  >
                    {job.status}
                  </Badge>
                </div>
              </li>
            ))}
          </ul>
        )}
        {totalPages > 1 ? (
          <nav
            className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-4"
            aria-label="Import history pagination"
          >
            {currentPage > 1 ? (
              <a
                className="inline-flex h-8 items-center rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] px-3 text-[13px] font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-hover)]"
                href={`/admin/imports?q=${encodeURIComponent(query)}&status=${encodeURIComponent(status ?? "")}&page=${currentPage - 1}`}
              >
                Previous
              </a>
            ) : (
              <span />
            )}
            <span data-numeric className="text-[13px] text-[var(--text-muted)]">
              Page {currentPage} of {totalPages}
            </span>
            {currentPage < totalPages ? (
              <a
                className="inline-flex h-8 items-center rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] px-3 text-[13px] font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-hover)]"
                href={`/admin/imports?q=${encodeURIComponent(query)}&status=${encodeURIComponent(status ?? "")}&page=${currentPage + 1}`}
              >
                Next
              </a>
            ) : (
              <span />
            )}
          </nav>
        ) : null}
      </Card>
    </div>
  );
}
