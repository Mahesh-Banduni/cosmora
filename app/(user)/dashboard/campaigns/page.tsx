import Link from "next/link";
import { Plus, AlertTriangle, Users } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/app/components/dashboard/PageHeader";
import { Card } from "@/app/components/dashboard/Card";
import { CampaignList, type CampaignRow } from "@/app/components/dashboard/CampaignManager";
import Button from "@/app/components/ui/store/Button";
import { formatNumber } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function CampaignsPage() {
  const user = await requireUser();

  const [campaigns, smtpCount, leadCount] = await Promise.all([
    prisma.campaign.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      include: {
        _count: { select: { leads: true } },
        emails: { select: { status: true } },
      },
    }),
    prisma.smtpAccount.count({ where: { userId: user.id } }),
    prisma.contact.count({
      where: {
        company: { leads: { some: { unlocks: { some: { userId: user.id } } } } },
      },
    }),
  ]);

  const rows: CampaignRow[] = campaigns.map((campaign) => ({
    id: campaign.id,
    name: campaign.name,
    status: campaign.status,
    subject: campaign.subject,
    scheduledAt: campaign.scheduledAt,
    createdAt: campaign.createdAt,
    recipientCount: campaign._count.leads,
    queuedCount: campaign.emails.filter((email) => email.status === "QUEUED").length,
    sentCount: campaign.emails.filter((email) =>
      ["SENT", "DELIVERED", "OPENED", "CLICKED", "REPLIED"].includes(email.status)
    ).length,
  }));

  const totalRecipients = rows.reduce((sum, row) => sum + row.recipientCount, 0);
  const totalSent = rows.reduce((sum, row) => sum + row.sentCount, 0);

  return (
    <>
      <PageHeader
        title="Campaigns"
        description="Create, schedule and monitor outreach sent through your own SMTP."
        actions={
          <Link href="/dashboard/campaigns/new">
            <Button variant="primary" icon={<Plus size={15} aria-hidden />}>
              New campaign
            </Button>
          </Link>
        }
      />

      {smtpCount === 0 ? (
        <div
          role="status"
          className="dashboard-alert flex flex-wrap items-center justify-between gap-4 rounded-[var(--radius-lg)] border border-[color-mix(in_srgb,var(--warning)_35%,transparent)] bg-[color-mix(in_srgb,var(--warning)_8%,transparent)] p-4 sm:p-5"
        >
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[color-mix(in_srgb,var(--warning)_16%,transparent)] text-[color-mix(in_srgb,var(--warning)_85%,black)]">
              <AlertTriangle size={16} aria-hidden />
            </span>
            <div className="flex flex-col gap-0.5">
              <span className="text-[13px] font-semibold text-[var(--text-primary)]">
                SMTP account required to send
              </span>
              <p className="max-w-[68ch] text-[13px] leading-[1.45] text-[var(--text-secondary)]">
                Connect an SMTP account before launching outreach. You can still draft campaigns now.
              </p>
            </div>
          </div>
          <Link href="/dashboard/smtp">
            <Button variant="outline" size="sm">Connect SMTP</Button>
          </Link>
        </div>
      ) : null}

      {leadCount === 0 ? (
        <div className="dashboard-alert flex flex-wrap items-center justify-between gap-4 rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--card)] p-4 sm:p-5">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--muted)] text-[var(--text-primary)]">
              <Users size={16} aria-hidden />
            </span>
            <div className="flex flex-col gap-0.5">
              <span className="text-[13px] font-semibold text-[var(--text-primary)]">
                No unlocked recipients yet
              </span>
              <p className="max-w-[68ch] text-[13px] leading-[1.45] text-[var(--text-secondary)]">
                Unlock at least one lead before adding recipients to a campaign.
              </p>
            </div>
          </div>
          <Link href="/dashboard/leads">
            <Button variant="outline" size="sm">Find leads</Button>
          </Link>
        </div>
      ) : null}

      <Card
        title="All campaigns"
        description={`${formatNumber(rows.length)} campaigns · ${formatNumber(totalRecipients)} recipients · ${formatNumber(totalSent)} sent`}
      >
        <CampaignList campaigns={rows} />
      </Card>
    </>
  );
}
