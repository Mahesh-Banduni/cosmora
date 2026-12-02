import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/lib/generated/prisma/client";
import { firstSearchParam, type PageSearchParams } from "@/lib/search-params";
import { requireAdmin } from "@/lib/auth";
import { PageHeader } from "@/app/components/dashboard/PageHeader";
import {
  SuppressionManager,
  type SuppressionRow,
} from "@/app/components/admin/SuppressionManager";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 25;
const SUPPRESSION_REASONS = ["UNSUBSCRIBE", "BOUNCE", "DO_NOT_CONTACT", "MANUAL", "INVALID_EMAIL"] as const;

export default async function CompliancePage({ searchParams }: { searchParams: PageSearchParams }) {
  await requireAdmin();
  const params = await searchParams;
  const q = firstSearchParam(params.q);
  const reason = firstSearchParam(params.reason);
  const page = firstSearchParam(params.page);
  const query = q?.trim() ?? "";
  const reasonFilter = SUPPRESSION_REASONS.includes(reason as (typeof SUPPRESSION_REASONS)[number]) ? reason! : "";
  const currentPage = Math.max(1, Number.parseInt(page ?? "1", 10) || 1);
  const where: Prisma.SuppressionWhereInput = {
    ...(reasonFilter ? { reason: reasonFilter as Prisma.SuppressionWhereInput["reason"] } : {}),
    ...(query ? { OR: [
      { email: { contains: query, mode: "insensitive" } },
      { source: { contains: query, mode: "insensitive" } },
    ] } : {}),
  };

  const [entries, total] = await Promise.all([
    prisma.suppression.findMany({ where, orderBy: { createdAt: "desc" }, skip: (currentPage - 1) * PAGE_SIZE, take: PAGE_SIZE }),
    prisma.suppression.count({ where }),
  ]);

  const rows: SuppressionRow[] = entries.map((entry) => ({
    email: entry.email,
    reason: entry.reason,
    source: entry.source,
    createdAt: entry.createdAt,
  }));

  return (
    <>
      <PageHeader
        title="Compliance"
        description="The suppression list is checked before every send, so these addresses can never be contacted again."
      />

      <SuppressionManager entries={rows} query={query} reasonFilter={reasonFilter} page={currentPage} total={total} totalPages={Math.max(1, Math.ceil(total / PAGE_SIZE))} />
    </>
  );
}
