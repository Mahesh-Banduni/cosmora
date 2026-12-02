import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/app/components/dashboard/PageHeader";
import { Card, Badge } from "@/app/components/dashboard/Card";
import { ProfileSettingsForm } from "@/app/components/dashboard/ProfileSettingsForm";
import Button from "@/app/components/ui/store/Button";
import SearchInput from "@/app/components/ui/store/SearchInput";
import { formatDateTime, formatNumber } from "@/lib/utils";
import type { Prisma } from "@/lib/generated/prisma/client";
import { firstSearchParam, type PageSearchParams } from "@/lib/search-params";
import AutoSubmitSelect from "@/app/components/ui/store/AutoSubmitSelect";

export const dynamic = "force-dynamic";

const LEDGER_PAGE_SIZE = 10;

export default async function SettingsPage({ searchParams }: { searchParams: PageSearchParams }) {
  const user = await requireUser();
  const params = await searchParams;
  const q = firstSearchParam(params.q);
  const kind = firstSearchParam(params.kind);
  const page = firstSearchParam(params.page);
  const query = q?.trim() ?? "";
  const currentPage = Math.max(1, Number.parseInt(page ?? "1", 10) || 1);
  const ledgerWhere: Prisma.CreditTransactionWhereInput = {
    userId: user.id,
    ...(query ? { reason: { contains: query, mode: "insensitive" } } : {}),
    ...(kind === "earned" ? { amount: { gt: 0 } } : kind === "spent" ? { amount: { lt: 0 } } : {}),
  };

  const [organization, ledger, creditCount, allCreditCount] = await Promise.all([
    user.organizationId
      ? prisma.organization.findUnique({
          where: { id: user.organizationId },
          select: { name: true },
        })
      : null,
    prisma.creditTransaction.findMany({
      where: ledgerWhere,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: (currentPage - 1) * LEDGER_PAGE_SIZE,
      take: LEDGER_PAGE_SIZE,
    }),
    prisma.creditTransaction.count({ where: ledgerWhere }),
    prisma.creditTransaction.count({ where: { userId: user.id } }),
  ]);
  const ledgerPages = Math.max(1, Math.ceil(creditCount / LEDGER_PAGE_SIZE));

  return (
    <>
      <PageHeader title="Settings" description="Your account details and credit history." />

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <ProfileSettingsForm name={user.name} email={user.email} />
        </div>

        <div className="flex flex-col gap-5">
          <Card title="Account summary" description="Role, organization, and workspace status." className="lg:col-span-1">
            <dl className="flex flex-col gap-3">
              {[
                { label: "Role", value: user.role === "ADMIN" ? "Administrator" : "Member" },
                { label: "Organization", value: organization?.name ?? "Personal workspace" },
              ].map((item) => (
                <div
                  key={item.label}
                  className="flex items-center justify-between gap-3 border-b border-[var(--border)] pb-3"
                >
                  <dt className="text-[13px] text-[var(--text-secondary)]">{item.label}</dt>
                  <dd className="text-[13px] font-medium text-[var(--text-primary)]">
                    {item.value}
                  </dd>
                </div>
              ))}
              <div className="flex items-center justify-between gap-3">
                <dt className="text-[13px] text-[var(--text-secondary)]">Status</dt>
                <dd>
                  <Badge dot tone="success">
                    Active
                  </Badge>
                </dd>
              </div>
            </dl>
          </Card>
        </div>
      </div>

      <Card
        title="Credit history"
        description={`${formatNumber(creditCount)} recorded ${creditCount === 1 ? "transaction" : "transactions"}`}
      >
        <form method="get" className="mb-5 grid gap-3 sm:grid-cols-[minmax(0,1fr)_180px_auto]">
          <SearchInput
            name="q"
            defaultValue={query}
            placeholder="Search transaction reason..."
            aria-label="Search credit history"
          />
          <AutoSubmitSelect
            name="kind"
            defaultValue={kind ?? ""}
            aria-label="Filter credit transaction type"
            className="h-10 rounded-[var(--radius-md)] border border-[var(--input)] bg-[var(--surface)] px-3 text-[13px] text-[var(--text-primary)]"
          >
            <option value="">All activity</option>
            <option value="earned">Credits added</option>
            <option value="spent">Credits used</option>
          </AutoSubmitSelect>
          <Button type="submit" variant="primary" size="md">
            Apply
          </Button>
        </form>
        {ledger.length === 0 ? (
          <p className="py-6 text-center text-sm text-[var(--text-muted)]">
            {allCreditCount === 0 ? "No credit activity yet." : "No transactions match these filters."}
          </p>
        ) : (
          <ul className="divide-y divide-[var(--border)]">
            {ledger.map((entry) => (
              <li
                key={entry.id}
                className="flex flex-wrap items-center justify-between gap-scale-sm-3 px-1 py-4"
              >
                <div className="flex min-w-0 flex-col gap-scale-sm-1">
                  <span className="truncate para-text-sm text-[var(--text-primary)]">
                    {entry.reason}
                  </span>
                  <span className="para-text-xxs text-[var(--text-muted)]">
                    {formatDateTime(entry.createdAt)}
                  </span>
                </div>
                <div className="flex items-center gap-scale-sm-4">
                  <span
                    className={`para-text-sm font-medium ${
                      entry.amount >= 0 ? "text-[var(--success)]" : "text-[var(--text-secondary)]"
                    }`}
                  >
                    {entry.amount >= 0 ? "+" : ""}
                    {entry.amount}
                  </span>
                  <span className="para-text-xs text-[var(--text-muted)]">
                    Balance {entry.balanceAfter}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
        {ledgerPages > 1 ? (
          <nav className="mt-4 flex flex-wrap items-center justify-between gap-3" aria-label="Credit history pagination">
            {currentPage > 1 ? <a className="rounded-lg border border-[var(--border)] px-3 py-2 text-sm" href={`/dashboard/settings?q=${encodeURIComponent(query)}&kind=${encodeURIComponent(kind ?? "")}&page=${currentPage - 1}`}>Previous</a> : <span />}
            <span className="text-sm text-[var(--text-muted)]">Page {currentPage} of {ledgerPages}</span>
            {currentPage < ledgerPages ? <a className="rounded-lg border border-[var(--border)] px-3 py-2 text-sm" href={`/dashboard/settings?q=${encodeURIComponent(query)}&kind=${encodeURIComponent(kind ?? "")}&page=${currentPage + 1}`}>Next</a> : <span />}
          </nav>
        ) : null}
      </Card>
    </>
  );
}
