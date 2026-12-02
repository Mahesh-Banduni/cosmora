import type { ReactNode } from "react";
import { requirePermission } from "@/lib/rbac";
import { AdminShell } from "@/app/components/dashboard/AdminShell";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const user = await requirePermission("leads:pool:read");

  return <AdminShell user={user}>{children}</AdminShell>;
}