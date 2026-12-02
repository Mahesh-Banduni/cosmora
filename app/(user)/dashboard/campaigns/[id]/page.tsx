import Link from "next/link";
import { notFound } from "next/navigation";
import type { Prisma } from "@/lib/generated/prisma/client";
import { firstSearchParam, type PageSearchParams } from "@/lib/search-params";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/app/components/dashboard/PageHeader";
import { Card, StatCard, Badge, EmptyState } from "@/app/components/dashboard/Card";
import { CampaignControls, CampaignEmailLog } from "@/app/components/dashboard/CampaignManager";
import { Mail, Send, MousePointerClick, Reply } from "lucide-react";
import { formatNumber, formatPercent } from "@/lib/utils";

export const dynamic = "force-dynamic";
const EMAIL_STATUSES = ["QUEUED", "SENDING", "SENT", "DELIVERED", "BOUNCED", "OPENED", "CLICKED", "REPLIED", "UNSUBSCRIBED", "FAILED"] as const;

export default async function CampaignDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: PageSearchParams;
}) {
  const user = await requireUser();
  const { id } = await params;
  const resolvedSearchParams = await searchParams;
  const q = firstSearchParam(resolvedSearchParams.q);
  const status = firstSearchParam(resolvedSearchParams.status);
  const page = firstSearchParam(resolvedSearchParams.page);
  const query = q?.trim() ?? "";
  const statusFilter = EMAIL_STATUSES.includes(status as (typeof EMAIL_STATUSES)[number]) ? status! : "";
  const currentPage = Math.max(1, Number.parseInt(page ?? "1", 10) || 1);
  const pageSize = 25;

  const campaign = await prisma.campaign.findFirst({
    where: { id, userId: user.id },
    include: {
      smtpAccount: { select: { name: true, fromEmail: true, isVerified: true } },
      _count: { select: { leads: true, emails: true } },
    },
  });

  if (!campaign) notFound();

  const emailWhere: Prisma.EmailQueueWhereInput = {
    campaignId: campaign.id,
    ...(statusFilter ? { status: statusFilter as Prisma.EmailQueueWhereInput["status"] } : {}),
    ...(query ? {
      OR: [
        { emailAddress: { contains: query, mode: "insensitive" } },
        { lastError: { contains: query, mode: "insensitive" } },
      ]
    } : {}),
  };
  const [emails, filteredEmailCount, groupedStatuses] = await Promise.all([
    prisma.emailQueue.findMany({ where: emailWhere, orderBy: { createdAt: "desc" }, skip: (currentPage - 1) * pageSize, take: pageSize }),
    prisma.emailQueue.count({ where: emailWhere }),
    prisma.emailQueue.groupBy({ by: ["status"], where: { campaignId: campaign.id }, _count: { _all: true } }),
  ]);
  const statusCounts = Object.fromEntries(groupedStatuses.map((row) => [row.status, row._count._all]));
  const countStatus = (value: string) => statusCounts[value] ?? 0;
  const sent = countStatus("SENT") + countStatus("DELIVERED") + countStatus("OPENED") + countStatus("CLICKED") + countStatus("REPLIED");
  const delivered = countStatus("DELIVERED") + countStatus("OPENED") + countStatus("CLICKED") + countStatus("REPLIED");
  const opened = countStatus("OPENED") + countStatus("CLICKED") + countStatus("REPLIED");
  const clicked = countStatus("CLICKED") + countStatus("REPLIED");
  const bounced = countStatus("BOUNCED");
  const emailTotalPages = Math.max(1, Math.ceil(filteredEmailCount / pageSize));

  return (
    <>
      <PageHeader
        title={campaign.name}
        description={campaign.description ?? "Outreach campaign"}
        breadcrumb={[
          { label: "Campaigns", href: "/dashboard/campaigns" },
          { label: campaign.name },
        ]}
      />

      <div className="flex flex-wrap items-center gap-scale-sm-3">
        <Badge
          tone={
            campaign.status === "COMPLETED"
              ? "success"
              : campaign.status === "SENDING" || campaign.status === "PAUSED"
                ? "warning"
                : "neutral"
          }
        >
          {campaign.status}
        </Badge>
        {campaign.smtpAccount ? (
          <Badge tone={campaign.smtpAccount.isVerified ? "success" : "warning"}>
            {campaign.smtpAccount.name} · {campaign.smtpAccount.fromEmail}
          </Badge>
        ) : (
          <Badge tone="danger">No SMTP connected</Badge>
        )}
      </div>

      <Card title="Sending controls" description="Start, pause, schedule or cancel this campaign.">
        <CampaignControls campaignId={campaign.id} status={campaign.status} />
      </Card>

      <div className="grid gap-scale-md-5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Recipients"
          value={formatNumber(campaign._count.leads)}
          hint="Leads selected"
          icon={<Mail size={16} />}
        />
        <StatCard
          label="Sent"
          value={formatNumber(sent)}
          hint={`${formatPercent(delivered, sent)} delivered`}
          icon={<Send size={16} />}
        />
        <StatCard
          label="Opened"
          value={formatNumber(opened)}
          hint={`${formatPercent(opened, sent)} open rate`}
          icon={<MousePointerClick size={16} />}
        />
        <StatCard
          label="Bounced"
          value={formatNumber(bounced)}
          hint={bounced > 0 ? "Auto-suppressed" : "Clean"}
          icon={<Reply size={16} />}
        />
      </div>

      <Card
        title="Email log"
        description={`${campaign._count.emails.toLocaleString()} recipient events · Search and filter delivery activity.`}
        padded={true}
      >
        {emails.length === 0 ? (
          <EmptyState
            title={campaign._count.emails === 0 ? "No emails queued" : "No messages match"}
            description={campaign._count.emails === 0 ? "Start the campaign to queue messages for each selected lead." : "Try another recipient, error or status filter."}
          />
        ) : (
          <CampaignEmailLog emails={emails} campaignId={campaign.id} query={query} statusFilter={statusFilter} page={currentPage} totalPages={emailTotalPages} totalResults={filteredEmailCount} />
        )}
      </Card>

      {campaign.htmlBody ? (
        <Card
          title="Email preview"
          description="Personalized with merge tokens in place."
          actions={
            <Link
              href="/dashboard/builder"
              className="para-text-xs underline-offset-2 hover:underline"
            >
              Open in builder
            </Link>
          }
        >
          <div
            className="dashboard-subpanel overflow-hidden rounded-xl border border-[var(--border)]"
            style={{ height: "460px" }}
          >
            <iframe
              title="Campaign email preview"
              srcDoc={campaign.htmlBody}
              className="h-full w-full border-0 bg-white"
            />
          </div>
        </Card>
      ) : null}
    </>
  );
}
