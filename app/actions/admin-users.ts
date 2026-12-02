"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/auth";
import { authorizeAction } from "@/lib/rbac";
import {
  invalidateAdminOverview,
  invalidateCategories,
  invalidateCredits,
} from "@/lib/cache";
import {
  adjustCreditsSchema,
  adminCreateUserSchema,
  assignOrganizationSchema,
  categorySchema,
  idSchema,
  setCompanyCategoriesSchema,
  suppressEmailSchema,
  updateUserRoleSchema,
  updateUserStatusSchema,
  validateSchema,
} from "@/lib/validation";
import {
  audit,
  fail,
  messageOf,
  ok,
  parseString,
  type ActionResult,
} from "@/lib/utils";

export async function createUserAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult<{ id: string }>> {
  const auth = await authorizeAction<{ id: string }>("users:write");
  if (!auth.ok) return auth.result;
  const admin = auth.user;

  const v = validateSchema(adminCreateUserSchema, {
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
    role: parseString(formData.get("role")) === "ADMIN" ? "ADMIN" : "USER",
    organizationId: parseString(formData.get("organizationId")),
    credits: formData.get("credits"),
  });
  if (!v.ok) return v.result;

  const { name, email, password, role, organizationId, credits } = v.data;

  try {
    const existing = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });
    if (existing) return fail("A user with this email already exists.");

    const passwordHash = await hashPassword(password);

    const user = await prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          name,
          email,
          passwordHash,
          role,
          status: "ACTIVE",
          organizationId: organizationId ?? null,
        },
      });

      if (credits > 0) {
        await tx.creditTransaction.create({
          data: {
            userId: created.id,
            amount: credits,
            balanceAfter: credits,
            reason: "Admin allocation",
          },
        });
      }

      return created;
    });

    invalidateAdminOverview();
    invalidateCredits(user.id);

    await audit({
      userId: admin.id,
      action: "user.create",
      entityType: "User",
      entityId: user.id,
    });

    revalidatePath("/admin/users");
    return ok({ id: user.id }, "User created.");
  } catch (error) {
    return fail(messageOf(error));
  }
}

export async function updateUserStatusAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const auth = await authorizeAction("users:write");
  if (!auth.ok) return auth.result;
  const admin = auth.user;

  const v = validateSchema(updateUserStatusSchema, {
    id: formData.get("id"),
    status: formData.get("status"),
  });
  if (!v.ok) return v.result;

  const { id, status } = v.data;

  if (id === admin.id) {
    return fail("You cannot change your own account status.");
  }

  try {
    // JWT sessions are checked against `status` on every request, so a
    // suspended user is rejected as soon as the record flips.
    await prisma.user.update({
      where: { id },
      data: { status },
    });

    invalidateAdminOverview();

    await audit({
      userId: admin.id,
      action: "user.status",
      entityType: "User",
      entityId: id,
      metadata: { status },
    });

    revalidatePath("/admin/users");
    return ok(undefined, "User status updated.");
  } catch (error) {
    return fail(messageOf(error));
  }
}

export async function updateUserRoleAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const auth = await authorizeAction("users:write");
  if (!auth.ok) return auth.result;
  const admin = auth.user;

  const v = validateSchema(updateUserRoleSchema, {
    id: formData.get("id"),
    role: formData.get("role"),
  });
  if (!v.ok) return v.result;

  const { id, role } = v.data;

  if (id === admin.id) {
    return fail("You cannot change your own role.");
  }

  try {
    await prisma.user.update({ where: { id }, data: { role } });

    await audit({
      userId: admin.id,
      action: "user.role",
      entityType: "User",
      entityId: id,
      metadata: { role },
    });

    revalidatePath("/admin/users");
    return ok(undefined, "Role updated.");
  } catch (error) {
    return fail(messageOf(error));
  }
}

export async function assignOrganizationAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const auth = await authorizeAction("users:write");
  if (!auth.ok) return auth.result;
  const admin = auth.user;

  const v = validateSchema(assignOrganizationSchema, {
    id: formData.get("id"),
    organizationId: formData.get("organizationId"),
  });
  if (!v.ok) return v.result;

  const { id, organizationId } = v.data;

  try {
    await prisma.user.update({ where: { id }, data: { organizationId } });

    await audit({
      userId: admin.id,
      action: "user.organization",
      entityType: "User",
      entityId: id,
    });

    revalidatePath("/admin/users");
    return ok(undefined, "Organization assigned.");
  } catch (error) {
    return fail(messageOf(error));
  }
}

export async function adjustCreditsAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const auth = await authorizeAction("credits:adjust");
  if (!auth.ok) return auth.result;
  const admin = auth.user;

  const v = validateSchema(adjustCreditsSchema, {
    id: formData.get("id"),
    amount: formData.get("amount"),
    reason: formData.get("reason"),
  });
  if (!v.ok) return v.result;

  const { id, amount, reason } = v.data;

  try {
    const result = await prisma.$transaction<
      ActionResult<{ actualAmount: number; balanceAfter: number }>
    >(async (tx) => {
      const target = await tx.$queryRaw<{ id: string }[]>`
        SELECT id FROM "User" WHERE id = ${id} FOR UPDATE
      `;
      if (target.length === 0) {
        return fail("User not found.");
      }

      const latest = await tx.creditTransaction.findFirst({
        where: { userId: id },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        select: { balanceAfter: true },
      });

      const currentBalance = latest?.balanceAfter ?? 0;
      const actualAmount =
        amount < 0 ? -Math.min(currentBalance, Math.abs(amount)) : amount;

      if (actualAmount === 0) {
        return fail("User already has 0 credits.");
      }

      const balanceAfter = currentBalance + actualAmount;

      await tx.creditTransaction.create({
        data: { userId: id, amount: actualAmount, balanceAfter, reason },
      });

      return ok({ actualAmount, balanceAfter });
    });

    if (!result.ok) {
      return result;
    }

    invalidateCredits(id);

    await audit({
      userId: admin.id,
      action: "credits.adjust",
      entityType: "User",
      entityId: id,
      metadata: {
        amount: result.data.actualAmount,
        balanceAfter: result.data.balanceAfter,
      },
    });

    revalidatePath("/admin/users");
    revalidatePath("/dashboard");
    revalidatePath("/dashboard/leads");
    revalidatePath("/dashboard/settings");
    return ok(undefined, `Balance updated to ${result.data.balanceAfter} credits.`);
  } catch (error) {
    return fail(messageOf(error));
  }
}

export async function createCategoryAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult<{ id: string }>> {
  const auth = await authorizeAction<{ id: string }>("categories:write");
  if (!auth.ok) return auth.result;
  const admin = auth.user;

  const v = validateSchema(categorySchema, {
    name: formData.get("name"),
    description: formData.get("description"),
    color: formData.get("color"),
  });
  if (!v.ok) return v.result;

  try {
    const category = await prisma.category.create({
      data: v.data,
    });

    invalidateCategories();

    await audit({
      userId: admin.id,
      action: "category.create",
      entityType: "Category",
      entityId: category.id,
    });

    revalidatePath("/admin/categories");
    return ok({ id: category.id }, "Category created.");
  } catch (error) {
    return fail(messageOf(error));
  }
}

export async function updateCategoryAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult<{ id: string }>> {
  const auth = await authorizeAction<{ id: string }>("categories:write");
  if (!auth.ok) return auth.result;
  const admin = auth.user;

  const idCheck = validateSchema(idSchema, formData.get("id"));
  if (!idCheck.ok) return fail("Category id is required.");
  const id = idCheck.data;

  const v = validateSchema(categorySchema, {
    name: formData.get("name"),
    description: formData.get("description"),
    color: formData.get("color"),
  });
  if (!v.ok) return v.result;

  try {
    const category = await prisma.category.update({
      where: { id },
      data: v.data,
    });

    invalidateCategories();

    await audit({
      userId: admin.id,
      action: "category.update",
      entityType: "Category",
      entityId: category.id,
    });

    revalidatePath("/admin/categories");
    return ok({ id: category.id }, "Category updated.");
  } catch (error) {
    return fail(messageOf(error));
  }
}

export async function deleteCategoryAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const auth = await authorizeAction("categories:write");
  if (!auth.ok) return auth.result;

  const idCheck = validateSchema(idSchema, formData.get("id"));
  if (!idCheck.ok) return fail("Category id is required.");
  const id = idCheck.data;

  try {
    await prisma.category.delete({ where: { id } });
    invalidateCategories();
    revalidatePath("/admin/categories");
    return ok(undefined, "Category deleted.");
  } catch (error) {
    return fail(messageOf(error));
  }
}

export async function setCompanyCategoriesAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const auth = await authorizeAction("categories:write");
  if (!auth.ok) return auth.result;

  const v = validateSchema(setCompanyCategoriesSchema, {
    companyId: formData.get("companyId"),
    categoryIds: formData.getAll("categoryIds").map(String),
  });
  if (!v.ok) return v.result;

  const { companyId, categoryIds } = v.data;

  try {
    await prisma.$transaction(async (tx) => {
      await tx.companyCategory.deleteMany({ where: { companyId } });

      if (categoryIds.length > 0) {
        await tx.companyCategory.createMany({
          data: categoryIds.map((categoryId) => ({ companyId, categoryId })),
          skipDuplicates: true,
        });
      }
    });

    revalidatePath(`/admin/leads/${companyId}`);
    return ok(undefined, "Categories updated.");
  } catch (error) {
    return fail(messageOf(error));
  }
}

export async function suppressEmailAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const auth = await authorizeAction("compliance:write");
  if (!auth.ok) return auth.result;
  const admin = auth.user;

  const v = validateSchema(suppressEmailSchema, {
    email: formData.get("email"),
    reason: parseString(formData.get("reason")) ?? "DO_NOT_CONTACT",
  });
  if (!v.ok) return v.result;

  const { email, reason } = v.data;

  try {
    await prisma.suppression.upsert({
      where: { email },
      create: {
        email,
        reason,
        source: `admin:${admin.id}`,
      },
      update: { reason },
    });

    await audit({
      userId: admin.id,
      action: "suppression.create",
      entityType: "Suppression",
      metadata: { email, reason },
    });

    revalidatePath("/admin/compliance");
    return ok(undefined, "Address added to the suppression list.");
  } catch (error) {
    return fail(messageOf(error));
  }
}

export async function removeSuppressionAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const auth = await authorizeAction("compliance:write");
  if (!auth.ok) return auth.result;

  const email = parseString(formData.get("email"))?.toLowerCase();
  if (!email) return fail("Email is required.");

  await prisma.suppression.deleteMany({ where: { email } });
  revalidatePath("/admin/compliance");
  return ok(undefined, "Address removed from the suppression list.");
}