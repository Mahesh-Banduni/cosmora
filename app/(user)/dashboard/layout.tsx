import type { ReactNode } from "react";
import { requirePermission } from "@/lib/rbac";
import { getCachedCreditBalance } from "@/lib/cache";
import { UserShell } from "@/app/components/dashboard/UserShell";

export const dynamic = "force-dynamic";

export default async function UserLayout({ children }: { children: ReactNode }) {
  const user = await requirePermission("leads:explore");
  const credits = await getCachedCreditBalance(user.id);

  return (
    <UserShell user={user} credits={credits}>
      {children}
    </UserShell>
  );
}