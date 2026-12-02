import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/app/components/dashboard/PageHeader";
import { Card, StatCard, EmptyState } from "@/app/components/dashboard/Card";
import { CampaignPerformanceTable, type CampaignPerformanceRow } from "@/app/components/dashboard/CampaignPerformanceTable";
import { Send, MailCheck, MailX, Eye, MousePointerClick, Reply, UserMinus } from "lucide-react";
import { formatNumber, formatPercent } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AnalyticsPage() {
  const user = await requireUser();

  const [byStatus, campaigns, replies] = await Promise.all([
    prisma.emailQueue.groupBy({
      by: ["status"],
      where: { campaign: { userId: user.id } },
      _count: { _all: true },
    }),
    prisma.campaign.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      select: { id: true, name: true, status: true },
      take: 20,
    }),
    prisma.emailQueue.count({
      where: { campaign: { userId: user.id }, repliedAt: { not: null } },
    }),
  ]);

  const campaignIds = campaigns.map((c) => c.id);
  const perCampaignCounts =
    campaignIds.length > 0
      ? await prisma.emailQueue.groupBy({
          by: ["campaignId", "status"],
          where: { campaignId: { in: campaignIds } },
          _count: { _all: true },
        })
      : [];

  const statusMapByCampaign = new Map<string, Record<string, number>>();
  for (const row of perCampaignCounts) {
    const map = statusMapByCampaign.get(row.campaignId) ?? {};
    map[row.status] = row._count._all;
    statusMapByCampaign.set(row.campaignId, map);
  }

  const counts = Object.fromEntries(
    byStatus.map((row) => [row.status, row._count._all])
  );

  const sent =
    (counts.SENT ?? 0) +
    (counts.DELIVERED ?? 0) +
    (counts.OPENED ?? 0) +
    (counts.CLICKED ?? 0) +
    (counts.REPLIED ?? 0);

  const delivered =
    (counts.DELIVERED ?? 0) +
    (counts.OPENED ?? 0) +
    (counts.CLICKED ?? 0) +
    (counts.REPLIED ?? 0);
  const opened =
    (counts.OPENED ?? 0) + (counts.CLICKED ?? 0) + (counts.REPLIED ?? 0);
  const clicked = (counts.CLICKED ?? 0) + (counts.REPLIED ?? 0);

  const campaignRows: CampaignPerformanceRow[] = campaigns.map((campaign) => {
    const c = statusMapByCampaign.get(campaign.id) ?? {};
    const campaignSent =
      (c.SENT ?? 0) +
      (c.DELIVERED ?? 0) +
      (c.OPENED ?? 0) +
      (c.CLICKED ?? 0) +
      (c.REPLIED ?? 0);
    const campaignDelivered =
      (c.DELIVERED ?? 0) + (c.OPENED ?? 0) + (c.CLICKED ?? 0) + (c.REPLIED ?? 0);
    const campaignOpened = (c.OPENED ?? 0) + (c.CLICKED ?? 0) + (c.REPLIED ?? 0);
    const campaignClicked = (c.CLICKED ?? 0) + (c.REPLIED ?? 0);
    return {
      id: campaign.id,
      name: campaign.name,
      status: campaign.status,
      sent: campaignSent,
      delivered: campaignDelivered,
      opened: campaignOpened,
      clicked: campaignClicked,
    };
  });

  const metrics = [
    { label: "Sent", value: sent, icon: <Send size={16} />, rate: undefined },
    { label: "Delivered", value: delivered, icon: <MailCheck size={16} />, rate: sent },
    { label: "Opened", value: opened, icon: <Eye size={16} />, rate: sent },
    { label: "Clicked", value: clicked, icon: <MousePointerClick size={16} />, rate: sent },
    { label: "Replied", value: counts.REPLIED ?? 0, icon: <Reply size={16} />, rate: sent },
    { label: "Bounced", value: counts.BOUNCED ?? 0, icon: <MailX size={16} />, rate: sent },
    {
      label: "Unsubscribed",
      value: counts.UNSUBSCRIBED ?? 0,
      icon: <UserMinus size={16} />,
      rate: sent,
    },
  ];

  return (
    <>
      <PageHeader
        title="Analytics"
        description="Delivery funnel, engagement rates, and deliverability health across every campaign."
      />

      <section className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between">
          <h2 className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--text-muted)]">
            Outreach funnel
          </h2>
          <span className="text-[12px] text-[var(--text-muted)]">
            Conversion from sent volume
          </span>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 sm:gap-5 xl:grid-cols-4">
          {metrics.slice(0, 4).map((metric) => (
            <StatCard
              key={metric.label}
              label={metric.label}
              value={formatNumber(metric.value)}
              hint={
                metric.rate !== undefined
                  ? `${formatPercent(metric.value, metric.rate)} of sent`
                  : "Total attempted"
              }
              icon={metric.icon}
            />
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between">
          <h2 className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--text-muted)]">
            Responses & deliverability health
          </h2>
          <span className="text-[12px] text-[var(--text-muted)]">
            {formatNumber(replies)} total reply events
          </span>
        </div>
        <div className="grid gap-4 sm:grid-cols-3 sm:gap-5">
          {metrics.slice(4).map((metric) => (
            <StatCard
              key={metric.label}
              label={metric.label}
              value={formatNumber(metric.value)}
              hint={`${formatPercent(metric.value, metric.rate ?? 0)} of sent`}
              icon={metric.icon}
            />
          ))}
        </div>
      </section>

      <Card
        title="Campaign performance"
        description="Per-campaign delivery and engagement breakdown for your 20 most recent campaigns."
      >
        {campaigns.length === 0 ? (
          <EmptyState
            title="No campaign data"
            description="Send a campaign to start collecting delivery and engagement data."
          />
        ) : (
          <CampaignPerformanceTable campaigns={campaignRows} />
        )}
      </Card>
    </>
  );
}
