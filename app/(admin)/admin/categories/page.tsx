import { PageHeader } from "@/app/components/dashboard/PageHeader";
import { Card } from "@/app/components/dashboard/Card";
import {
  CreateCategoryTrigger,
  CategoriesTable,
  type AdminCategory,
} from "@/app/components/admin/CategoriesManager";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function AdminCategoriesPage() {
  const categories = await prisma.category.findMany({
    include: { _count: { select: { companies: true } } },
    orderBy: { name: "asc" },
  });

  const rows: AdminCategory[] = categories.map((category) => ({
    id: category.id,
    name: category.name,
    description: category.description,
    color: category.color,
    companyCount: category._count.companies,
  }));

  return (
    <>
      <PageHeader
        title="Categories"
        description="Organize companies into segments so leads can be filtered, targeted, and reported on cleanly."
        actions={<CreateCategoryTrigger />}
      />

      <Card
        title="All categories"
        description={`${rows.length} configured ${rows.length === 1 ? "category" : "categories"}`}
      >
        <CategoriesTable categories={rows} />
      </Card>
    </>
  );
}
