import { Users, Shield, Coins, Building2 } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { PageHeader } from "@/app/components/dashboard/PageHeader";
import { StatCard } from "@/app/components/dashboard/Card";
import { formatNumber } from "@/lib/utils";
import {
  CreateUserForm,
  UsersTable,
  type OrganizationOption,
  type UserRow,
} from "@/app/components/admin/UsersTable";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  const admin = await requireAdmin();

  const [users, organizations] = await Promise.all([
    prisma.user.findMany({
      include: {
        organization: { select: { id: true, name: true } },
        creditLedger: {
          orderBy: [{ createdAt: "desc" }, { id: "desc" }],
          take: 1,
          select: { balanceAfter: true },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.organization.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
  ]);

  const rows: UserRow[] = users.map((user) => ({
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    status: user.status,
    organizationId: user.organizationId,
    organizationName: user.organization?.name ?? null,
    createdAt: user.createdAt,
    credits: user.creditLedger[0]?.balanceAfter ?? 0,
  }));

  const orgs: OrganizationOption[] = organizations.map((org) => ({
    id: org.id,
    name: org.name,
  }));

  const activeCount = rows.filter((row) => row.status === "ACTIVE").length;
  const adminCount = rows.filter((row) => row.role === "ADMIN").length;
  const totalCredits = rows.reduce((sum, row) => sum + row.credits, 0);

  return (
    <>
      <PageHeader
        title="Users & organizations"
        description="Provision team accounts, assign roles, allocate unlock credits, and manage workspace access."
        actions={<CreateUserForm organizations={orgs} />}
      />

      <div className="grid gap-4 sm:grid-cols-2 sm:gap-5 xl:grid-cols-4">
        <StatCard
          label="Total users"
          value={formatNumber(rows.length)}
          hint={`${formatNumber(activeCount)} active`}
          icon={<Users size={16} />}
        />
        <StatCard
          label="Organizations"
          value={formatNumber(orgs.length)}
          hint="Tenant workspaces"
          icon={<Building2 size={16} />}
        />
        <StatCard
          label="Administrators"
          value={formatNumber(adminCount)}
          hint="Console access"
          icon={<Shield size={16} />}
        />
        <StatCard
          label="Allocated credits"
          value={formatNumber(totalCredits)}
          hint="Current user balances"
          icon={<Coins size={16} />}
        />
      </div>

      <UsersTable users={rows} organizations={orgs} currentUserId={admin.id} />
    </>
  );
}