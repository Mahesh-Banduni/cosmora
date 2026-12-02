import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/app/components/dashboard/PageHeader";
import { Card, StatCard, EmptyState, Badge } from "@/app/components/dashboard/Card";
import Button from "@/app/components/ui/store/Button";
import {
  Target,
  Users,
  Mail,
  Bookmark,
  ArrowUpRight,
  Coins,
  Plus,
  Search,
  Server,
} from "lucide-react";
import { formatNumber, formatPercent } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function UserOverviewPage() {
  const user = await requireUser();

  const [icpCount, savedCount, campaignCount, ledger, emailStats, recentCampaigns] =
    await Promise.all([
      prisma.icp.count({ where: { userId: user.id } }),
      prisma.savedLead.count({ where: { userId: user.id } }),
      prisma.campaign.count({ where: { userId: user.id } }),
      prisma.creditTransaction.findFirst({
        where: { userId: user.id },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        select: { balanceAfter: true },
      }),
      prisma.emailQueue.groupBy({
        by: ["status"],
        where: { campaign: { userId: user.id } },
        _count: { _all: true },
      }),
      prisma.campaign.findMany({
        where: { userId: user.id },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        take: 5,
        select: {
          id: true,
          name: true,
          status: true,
          createdAt: true,
          _count: { select: { emails: true } },
        },
      }),
    ]);

  const statusCounts = Object.fromEntries(
    emailStats.map((row) => [row.status, row._count._all])
  );

  const sent =
    (statusCounts.SENT ?? 0) +
    (statusCounts.DELIVERED ?? 0) +
    (statusCounts.OPENED ?? 0) +
    (statusCounts.CLICKED ?? 0) +
    (statusCounts.REPLIED ?? 0);

  const delivered = (statusCounts.DELIVERED ?? 0) + (statusCounts.OPENED ?? 0) +
    (statusCounts.CLICKED ?? 0) + (statusCounts.REPLIED ?? 0);
  const opened = (statusCounts.OPENED ?? 0) + (statusCounts.CLICKED ?? 0) +
    (statusCounts.REPLIED ?? 0);
  const clicked = (statusCounts.CLICKED ?? 0) + (statusCounts.REPLIED ?? 0);

  const campaignTone: Record<string, "success" | "warning" | "danger" | "neutral"> = {
    COMPLETED: "success",
    SENDING: "warning",
    PAUSED: "warning",
    CANCELLED: "danger",
    DRAFT: "neutral",
    SCHEDULED: "neutral",
  };

  return (
    <>
      <PageHeader
        title={`Welcome back, ${user.name.split(" ")[0]}`}
        description="Track your unlock credits, ICP match pipeline, and active email outreach in one place."
        actions={
          <>
            <Link href="/dashboard/leads">
              <Button variant="outline" size="sm" icon={<Search size={15} />}>
                Match leads
              </Button>
            </Link>
            <Link href="/dashboard/icps/new">
              <Button variant="primary" size="sm" icon={<Plus size={15} />}>
                New ICP
              </Button>
            </Link>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 sm:gap-5 xl:grid-cols-4">
        <StatCard
          label="Credits"
          value={formatNumber(ledger?.balanceAfter ?? 0)}
          hint="Available to unlock contacts"
          icon={<Coins size={16} />}
        />
        <StatCard
          label="My ICPs"
          value={formatNumber(icpCount)}
          hint="Targeting profiles"
          icon={<Target size={16} />}
        />
        <StatCard
          label="Saved leads"
          value={formatNumber(savedCount)}
          hint="Bookmarked accounts"
          icon={<Bookmark size={16} />}
        />
        <StatCard
          label="Campaigns"
          value={formatNumber(campaignCount)}
          hint="Outreach sequences"
          icon={<Mail size={16} />}
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <Card
          title="Outreach funnel"
          description="Cumulative delivery and engagement across all campaigns."
          actions={
            <Link
              href="/dashboard/analytics"
              className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
            >
              Full analytics <ArrowUpRight size={13} aria-hidden />
            </Link>
          }
          className="lg:col-span-2"
        >
          <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: "Sent", value: sent, barPct: sent > 0 ? 100 : 0 },
              {
                label: "Delivered",
                value: delivered,
                rate: delivered,
                barPct: sent > 0 ? Math.round((delivered / sent) * 100) : 0,
              },
              {
                label: "Opened",
                value: opened,
                rate: opened,
                barPct: sent > 0 ? Math.round((opened / sent) * 100) : 0,
              },
              {
                label: "Clicked",
                value: clicked,
                rate: clicked,
                barPct: sent > 0 ? Math.round((clicked / sent) * 100) : 0,
              },
            ].map((metric) => (
              <div
                key={metric.label}
                className="dashboard-subpanel flex flex-col justify-between gap-3 rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] p-4"
              >
                <div className="flex flex-col gap-1.5">
                  <dt className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[var(--text-muted)]">
                    {metric.label}
                  </dt>
                  <dd
                    data-numeric
                    className="!text-left text-[26px] font-bold leading-none tracking-[-0.03em] text-[var(--text-primary)]"
                  >
                    {formatNumber(metric.value)}
                  </dd>
                </div>
                <div className="flex flex-col gap-1.5">
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--muted)]">
                    <div
                      className="h-full rounded-full bg-[var(--primary)] transition-all"
                      style={{ width: `${Math.max(metric.barPct, metric.value > 0 ? 6 : 0)}%` }}
                    />
                  </div>
                  <dd className="!text-left text-[11px] text-[var(--text-muted)]">
                    {metric.rate !== undefined
                      ? `${formatPercent(metric.rate, sent)} of sent`
                      : "Total attempted"}
                  </dd>
                </div>
              </div>
            ))}
          </dl>
        </Card>

        <Card
          title="Quick-start workflow"
          description="Three steps from ICP to live outreach."
          className="lg:col-span-1"
        >
          <ul className="flex flex-col gap-3">
            {[
              {
                step: "01",
                href: "/dashboard/icps/new",
                title: "Describe your ICP",
                body: "Plain language is enough — AI turns it into filters.",
                icon: <Target size={15} />,
              },
              {
                step: "02",
                href: "/dashboard/leads",
                title: "Match & unlock leads",
                body: "Spend credits to reveal verified contact details.",
                icon: <Search size={15} />,
              },
              {
                step: "03",
                href: "/dashboard/smtp",
                title: "Connect your SMTP",
                body: "Send directly from your own mail infrastructure.",
                icon: <Server size={15} />,
              },
            ].map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="dashboard-subpanel group flex items-start gap-3 rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] p-3.5 transition-all hover:border-[var(--primary)] hover:bg-[var(--muted)]"
                >
                  <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--card)] text-[var(--text-primary)]">
                    {item.icon}
                  </span>
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[13px] font-semibold text-[var(--text-primary)]">
                        {item.title}
                      </span>
                      <span className="font-mono text-[10px] font-semibold text-[var(--text-muted)]">
                        {item.step}
                      </span>
                    </div>
                    <span className="text-[12px] leading-[1.4] text-[var(--text-secondary)]">
                      {item.body}
                    </span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Card
        title="Recent campaigns"
        description="Your latest outreach sequences and their current status."
        actions={
          <Link
            href="/dashboard/campaigns"
            className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
          >
            All campaigns <ArrowUpRight size={13} aria-hidden />
          </Link>
        }
      >
        {recentCampaigns.length === 0 ? (
          <EmptyState
            title="No campaigns yet"
            description="Create a campaign and pick unlocked leads to start reaching out."
            icon={<Users size={20} />}
            action={
              <Link href="/dashboard/campaigns/new">
                <Button variant="primary" size="sm" icon={<Plus size={15} />}>
                  New campaign
                </Button>
              </Link>
            }
          />
        ) : (
          <ul className="divide-y divide-[var(--border)]">
            {recentCampaigns.map((campaign) => (
              <li
                key={campaign.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div className="flex min-w-0 flex-col gap-0.5">
                  <Link
                    href={`/dashboard/campaigns/${campaign.id}`}
                    className="truncate text-[14px] font-medium text-[var(--text-primary)] underline-offset-4 hover:underline"
                  >
                    {campaign.name}
                  </Link>
                  <span data-numeric className="text-[12px] text-[var(--text-muted)]">
                    {formatNumber(campaign._count.emails)} queued emails
                  </span>
                </div>
                <Badge dot tone={campaignTone[campaign.status] ?? "neutral"}>
                  {campaign.status}
                </Badge>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
