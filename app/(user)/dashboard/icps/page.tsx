import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/app/components/dashboard/PageHeader";
import { Card, EmptyState } from "@/app/components/dashboard/Card";
import { IcpCards, type IcpCardData } from "@/app/components/dashboard/IcpCards";
import Button from "@/app/components/ui/store/Button";
import { Target, Plus } from "lucide-react";
import { formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function IcpsPage() {
  const user = await requireUser();

  const icps = await prisma.icp.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    include: {
      scores: { select: { id: true } },
    },
  });
  const rows: IcpCardData[] = icps.map((icp) => ({
    id: icp.id,
    name: icp.name,
    description: icp.description,
    isActive: icp.isActive,
    industries: icp.industries.length,
    countries: icp.countries.length,
    jobTitles: icp.jobTitles.length,
    exclusions: icp.exclusions.length,
    matchedLabel: icp.lastMatchedAt ? `Matched ${formatDateTime(icp.lastMatchedAt)}` : "Never matched",
  }));

  return (
    <>
      <PageHeader
        title="My ICPs"
        description="Each ICP is a set of filters that the lead database is matched against."
        actions={
          <Link href="/dashboard/icps/new">
            <Button variant="primary">
              <Plus size={15} aria-hidden />
              New ICP
            </Button>
          </Link>
        }
      />

      {icps.length === 0 ? (
        <Card>
          <EmptyState
            title="No ICPs yet"
            description="Create your first ideal customer profile to start matching leads."
            icon={<Target size={20} />}
            action={
              <Link href="/dashboard/icps/new">
                <Button variant="primary">
                  <Plus size={15} aria-hidden />
                  Create an ICP
                </Button>
              </Link>
            }
          />
        </Card>
      ) : (
        <IcpCards icps={rows} />
      )}
    </>
  );
}
