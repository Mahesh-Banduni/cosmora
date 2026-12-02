import { unstable_cache, updateTag } from "next/cache";
import { prisma } from "@/lib/prisma";

export const CACHE_TAGS = {
  credits: (userId: string) => `credits:${userId}`,
  userOverview: (userId: string) => `user-overview:${userId}`,
  adminOverview: "admin-overview",
  categories: "categories",
} as const;

/**
 * Safely expires a cache tag in Server Actions.
 * Wrapped in try/catch so unit tests or non-Next request contexts don't throw.
 */
export function invalidateTag(tag: string) {
  try {
    updateTag(tag);
  } catch {
    // No-op outside Next.js Server Action / request context.
  }
}

export function invalidateCredits(userId: string) {
  invalidateTag(CACHE_TAGS.credits(userId));
  invalidateTag(CACHE_TAGS.userOverview(userId));
}

export function invalidateUserOverview(userId: string) {
  invalidateTag(CACHE_TAGS.userOverview(userId));
}

export function invalidateAdminOverview() {
  invalidateTag(CACHE_TAGS.adminOverview);
}

export function invalidateCategories() {
  invalidateTag(CACHE_TAGS.categories);
}

/**
 * Cached credit balance lookup per user (30s TTL, immediately invalidated on
 * any credit transaction or lead unlock).
 */
export function getCachedCreditBalance(userId: string): Promise<number> {
  return unstable_cache(
    async () => {
      const latest = await prisma.creditTransaction.findFirst({
        where: { userId },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        select: { balanceAfter: true },
      });
      return latest?.balanceAfter ?? 0;
    },
    ["credit-balance", userId],
    {
      revalidate: 30,
      tags: [CACHE_TAGS.credits(userId)],
    }
  )();
}

/**
 * Cached admin overview metrics (60s TTL, invalidated on company/contact/user/import mutations).
 */
export const getCachedAdminOverviewStats = unstable_cache(
  async () => {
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
      prisma.user.count({ where: { status: "ACTIVE" } }),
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
        select: {
          id: true,
          name: true,
          industry: true,
          qualityScore: true,
          isVerified: true,
        },
      }),
    ]);

    return {
      companyCount,
      contactCount,
      userCount,
      verifiedCount,
      unlockedCount,
      campaignCount,
      statusBreakdown,
      recentImports,
      topCompanies,
    };
  },
  ["admin-overview-stats"],
  {
    revalidate: 60,
    tags: [CACHE_TAGS.adminOverview],
  }
);

/**
 * Cached category list (5m TTL, invalidated on category mutations).
 */
export const getCachedCategories = unstable_cache(
  async () => {
    return prisma.category.findMany({
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        description: true,
        color: true,
        _count: { select: { companies: true } },
      },
    });
  },
  ["all-categories"],
  {
    revalidate: 300,
    tags: [CACHE_TAGS.categories],
  }
);
