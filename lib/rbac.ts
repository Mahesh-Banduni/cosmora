import { redirect } from "next/navigation";
import { getCurrentUser, type SessionUser } from "@/lib/auth";
import { fail } from "@/lib/action-result";
import type { Role } from "@/lib/generated/prisma/enums";

export type Permission =
  // Admin permissions
  | "users:read"
  | "users:write"
  | "credits:adjust"
  | "organizations:write"
  | "leads:pool:read"
  | "leads:pool:write"
  | "leads:import"
  | "leads:crawl"
  | "categories:write"
  | "compliance:write"
  | "audit:read"
  | "queue:process"
  // User permissions
  | "icps:read"
  | "icps:write"
  | "leads:explore"
  | "leads:unlock"
  | "leads:crm:write"
  | "campaigns:read"
  | "campaigns:write"
  | "smtp:write"
  | "templates:write"
  // Shared authenticated permissions
  | "profile:write";

const ADMIN_PERMISSIONS: ReadonlySet<Permission> = new Set<Permission>([
  "users:read",
  "users:write",
  "credits:adjust",
  "organizations:write",
  "leads:pool:read",
  "leads:pool:write",
  "leads:import",
  "leads:crawl",
  "categories:write",
  "compliance:write",
  "audit:read",
  "queue:process",
  "profile:write",
]);

const USER_PERMISSIONS: ReadonlySet<Permission> = new Set<Permission>([
  "icps:read",
  "icps:write",
  "leads:explore",
  "leads:unlock",
  "leads:crm:write",
  "campaigns:read",
  "campaigns:write",
  "smtp:write",
  "templates:write",
  "profile:write",
]);

export const ROLE_PERMISSIONS: Record<Role, ReadonlySet<Permission>> = {
  ADMIN: ADMIN_PERMISSIONS,
  USER: USER_PERMISSIONS,
};

export function hasPermission(role: Role, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role]?.has(permission) ?? false;
}

/**
 * Guards a Server Component or page by checking authentication and permission.
 * Redirects unauthenticated users to `/login` and unauthorized users to their home dashboard.
 */
export async function requirePermission(permission: Permission): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  if (!hasPermission(user.role, permission)) {
    redirect(user.role === "ADMIN" ? "/admin" : "/dashboard");
  }

  return user;
}

/**
 * Non-redirecting RBAC guard for Server Actions.
 * Returns either `{ ok: true, user }` or `{ ok: false, errorResult }` so
 * actions can return a clean `ActionResult` error instead of throwing.
 */
export async function authorizeAction<T = unknown>(
  permission: Permission
): Promise<
  | { ok: true; user: SessionUser }
  | { ok: false; result: { ok: false; error: string } }
> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      ok: false,
      result: fail<T>("Authentication required. Please sign in again.") as {
        ok: false;
        error: string;
      },
    };
  }

  if (!hasPermission(user.role, permission)) {
    return {
      ok: false,
      result: fail<T>("You do not have permission to perform this action.") as {
        ok: false;
        error: string;
      },
    };
  }

  return { ok: true, user };
}

/**
 * Verifies resource ownership (or shared organization membership when scoped).
 */
export function canAccessOwnedResource(
  user: Pick<SessionUser, "id" | "role" | "organizationId">,
  resource: { userId: string; organizationId?: string | null }
): boolean {
  if (user.role === "ADMIN") return true;
  if (resource.userId === user.id) return true;
  if (
    user.organizationId &&
    resource.organizationId &&
    user.organizationId === resource.organizationId
  ) {
    return true;
  }
  return false;
}
