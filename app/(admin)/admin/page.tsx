import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/app/components/dashboard/PageHeader";
import { Card, StatCard, EmptyState, Badge } from "@/app/components/dashboard/Card";
import Button from "@/app/components/ui/store/Button";
import {
  Building2,
  Users,
  Database,
  Mail,
  ArrowUpRight,
  Activity,
  FileSpreadsheet,
  FolderUp,
  UserPlus,
  ShieldCheck,
} from "lucide-react";
import { formatNumber, formatDateTime, formatPercent } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminOverviewPage() {
  const [
    companyCount,
    contactCount,
    userCount,
    verifiedCount,
    unlockedCount,
    campaignCount,
    statusBreakdown,
    recentImports,
    topCompanies,
  ] = await Promise.all([
    prisma.company.count(),
    prisma.contact.count(),
    prisma.user.count(),
    prisma.company.count({ where: { isVerified: true } }),
    prisma.leadUnlock.count(),
    prisma.campaign.count(),
    prisma.company.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.importJob.findMany({
      orderBy: { createdAt: "desc" },
      take: 5,
      select: {
        id: true,
        fileName: true,
        status: true,
        importedRows: true,
        totalRows: true,
        createdAt: true,
      },
    }),
    prisma.company.findMany({
      orderBy: { qualityScore: "desc" },
      take: 5,
      select: { id: true, name: true, industry: true, qualityScore: true, isVerified: true },
    }),
  ]);

  const statusTone: Record<string, "success" | "warning" | "danger" | "neutral"> = {
    AVAILABLE: "success",
    RESERVED: "warning",
    LOCKED: "danger",
    ARCHIVED: "neutral",
  };

  return (
    <>
      <PageHeader
        title="Admin overview"
        description="Real-time health of the master lead database, user adoption, and outreach activity."
        actions={
          <>
            <Link href="/admin/leads">
              <Button variant="outline" size="sm">
                Manage companies
              </Button>
            </Link>
            <Link href="/admin/imports">
              <Button variant="primary" size="sm" icon={<FolderUp size={15} />}>
                Import leads
              </Button>
            </Link>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 sm:gap-5 xl:grid-cols-4">
        <StatCard
          label="Companies"
          value={formatNumber(companyCount)}
          hint={`${formatNumber(verifiedCount)} verified (${formatPercent(verifiedCount, companyCount)})`}
          icon={<Building2 size={16} />}
        />
        <StatCard
          label="Contacts"
          value={formatNumber(contactCount)}
          hint={`Across ${formatNumber(companyCount)} companies`}
          icon={<Users size={16} />}
        />
        <StatCard
          label="Lead unlocks"
          value={formatNumber(unlockedCount)}
          hint={`${formatNumber(userCount)} active user accounts`}
          icon={<Database size={16} />}
        />
        <StatCard
          label="Campaigns"
          value={formatNumber(campaignCount)}
          hint="Created across all orgs"
          icon={<Mail size={16} />}
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <Card
          title="Lead availability"
          description="Distribution of companies by visibility status. Only Available and Reserved companies can be matched."
          actions={
            <Link
              href="/admin/leads"
              className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
            >
              Review <ArrowUpRight size={13} aria-hidden />
            </Link>
          }
          className="lg:col-span-1"
        >
          {statusBreakdown.length === 0 ? (
            <EmptyState
              title="No companies yet"
              description="Import a dataset or add a company to see inventory distribution."
            />
          ) : (
            <ul className="flex flex-col gap-4">
              {statusBreakdown.map((row) => {
                const count = row._count._all;
                const pct = companyCount > 0 ? Math.round((count / companyCount) * 100) : 0;
                const barColor =
                  row.status === "AVAILABLE"
                    ? "bg-[var(--success)]"
                    : row.status === "RESERVED"
                      ? "bg-[var(--warning)]"
                      : row.status === "LOCKED"
                        ? "bg-[var(--destructive)]"
                        : "bg-[var(--text-muted)]";

                return (
                  <li key={row.status} className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <Badge dot tone={statusTone[row.status] ?? "neutral"}>
                        {row.status}
                      </Badge>
                      <span data-numeric className="text-[13px] font-semibold text-[var(--text-primary)]">
                        {formatNumber(count)}{" "}
                        <span className="font-normal text-[var(--text-muted)]">({pct}%)</span>
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--muted)]">
                      <div
                        className={`h-full rounded-full transition-all ${barColor}`}
                        style={{ width: `${Math.max(pct, count > 0 ? 4 : 0)}%` }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card
          title="Top rated companies"
          description="Highest quality scores in the master database based on data completeness."
          actions={
            <Link
              href="/admin/leads"
              className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
            >
              View all <ArrowUpRight size={13} aria-hidden />
            </Link>
          }
          className="lg:col-span-2"
        >
          {topCompanies.length === 0 ? (
            <EmptyState
              title="No companies yet"
              description="Import leads or add a company manually to get started."
            />
          ) : (
            <ul className="flex flex-col divide-y divide-[var(--border)]">
              {topCompanies.map((company) => (
                <li
                  key={company.id}
                  className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0"
                >
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <Link
                      href={`/admin/leads/${company.id}`}
                      className="truncate text-[14px] font-medium text-[var(--text-primary)] transition-colors hover:underline"
                    >
                      {company.name}
                    </Link>
                    <span className="truncate text-[12px] text-[var(--text-muted)]">
                      {company.industry ?? "Industry not set"}
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <Badge dot tone={company.isVerified ? "success" : "neutral"}>
                      {company.isVerified ? "Verified" : "Unverified"}
                    </Badge>
                    <div className="flex items-center gap-2">
                      <div className="hidden h-1.5 w-16 overflow-hidden rounded-full bg-[var(--muted)] sm:block">
                        <div
                          className="h-full rounded-full bg-[var(--primary)]"
                          style={{ width: `${Math.min(100, Math.max(0, company.qualityScore))}%` }}
                        />
                      </div>
                      <span
                        data-numeric
                        className="w-7 text-right text-[13px] font-semibold text-[var(--text-primary)]"
                      >
                        {company.qualityScore}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card
        title="Recent imports"
        description="Latest CSV and Excel files processed into the lead database."
        actions={
          <Link
            href="/admin/imports"
            className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
          >
            All imports <ArrowUpRight size={13} aria-hidden />
          </Link>
        }
      >
        {recentImports.length === 0 ? (
          <EmptyState
            title="No imports yet"
            description="Upload a CSV or Excel export to populate the database."
            icon={<Activity size={20} />}
          />
        ) : (
          <ul className="divide-y divide-[var(--border)]">
            {recentImports.map((job) => (
              <li
                key={job.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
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
                  <span data-numeric className="text-[13px] font-medium text-[var(--text-secondary)]">
                    {formatNumber(job.importedRows)}/{formatNumber(job.totalRows)} rows
                  </span>
                  <Badge dot tone={job.status === "COMPLETED" ? "success" : "warning"}>
                    {job.status}
                  </Badge>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card
        title="Quick actions"
        description="Common administrative workflows to keep lead data fresh and teams provisioned."
      >
        <ul className="grid gap-4 sm:grid-cols-3">
          {[
            {
              href: "/admin/imports",
              title: "Import lead data",
              body: "Upload a CSV or Excel export. Duplicates are detected automatically.",
              icon: <FolderUp size={16} />,
            },
            {
              href: "/admin/users",
              title: "Manage user accounts",
              body: "Add reps and allocate the credits they can spend on lead unlocks.",
              icon: <UserPlus size={16} />,
            },
            {
              href: "/admin/leads",
              title: "Review lead availability",
              body: "Lock companies that should not be matched, or verify data quality.",
              icon: <ShieldCheck size={16} />,
            },
          ].map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                className="group flex h-full flex-col justify-between gap-3 rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] p-4 transition-all hover:border-[var(--primary)] hover:bg-[var(--muted)]"
              >
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex size-8 items-center justify-center rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--card)] text-[var(--text-primary)]">
                      {item.icon}
                    </span>
                    <ArrowUpRight
                      size={15}
                      aria-hidden
                      className="text-[var(--text-muted)] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[var(--text-primary)]"
                    />
                  </div>
                  <span className="text-[14px] font-semibold text-[var(--text-primary)]">
                    {item.title}
                  </span>
                  <span className="text-[13px] leading-[1.45] text-[var(--text-secondary)]">
                    {item.body}
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}