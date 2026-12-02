"use server";

import { randomBytes } from "crypto";
import { prisma } from "@/lib/prisma";
import {
  hashPassword,
  verifyPassword,
} from "@/lib/auth";
import { authorizeAction } from "@/lib/rbac";
import { checkRateLimit } from "@/lib/rate-limit";
import { invalidateAdminOverview } from "@/lib/cache";
import {
  createOrganizationSchema,
  forgotPasswordSchema,
  formatZodError,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  updateProfileSchema,
  validateSchema,
} from "@/lib/validation";
import { audit, messageOf, slugify, type ActionResult } from "@/lib/utils";

export type AuthState = {
  error?: string;
  success?: string;
  destination?: string;
} | null;

/**
 * Validates credentials and returns the landing route for the account.
 *
 * The NextAuth session cookie is issued client-side via `signIn()` from
 * `next-auth/react`, because v4 exposes no server-side `signIn`. This
 * action is the authoritative credential check that runs first.
 */
export async function loginAction(
  _prev: AuthState,
  formData: FormData
): Promise<AuthState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: formatZodError(parsed.error) };
  }

  const { email, password } = parsed.data;

  const rl = checkRateLimit(`login:${email}`, { limit: 10, windowMs: 60_000 });
  if (!rl.allowed) {
    return {
      error: `Too many login attempts. Try again in ${rl.retryAfterSec}s.`,
    };
  }

  const user = await prisma.user.findUnique({ where: { email } });

  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    return { error: "Invalid email or password." };
  }

  if (user.status !== "ACTIVE") {
    return { error: "This account is not active. Contact your administrator." };
  }

  await audit({
    userId: user.id,
    action: "auth.login",
    entityType: "User",
    entityId: user.id,
  });

  return { destination: user.role === "ADMIN" ? "/admin" : "/dashboard" };
}

export async function registerAction(
  _prev: AuthState,
  formData: FormData
): Promise<AuthState> {
  const parsed = registerSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
    organizationName: formData.get("organizationName"),
  });

  if (!parsed.success) {
    return { error: formatZodError(parsed.error) };
  }

  const { name, email, password, organizationName } = parsed.data;

  const rl = checkRateLimit(`register:${email}`, { limit: 5, windowMs: 300_000 });
  if (!rl.allowed) {
    return {
      error: `Too many registration attempts. Try again in ${rl.retryAfterSec}s.`,
    };
  }

  const existing = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });
  if (existing) {
    return { error: "An account with this email already exists." };
  }

  const passwordHash = await hashPassword(password);

  const user = await prisma.$transaction(async (tx) => {
    const organization = organizationName
      ? await tx.organization.upsert({
          where: { slug: slugify(organizationName) },
          create: { name: organizationName, slug: slugify(organizationName) },
          update: {},
        })
      : null;

    const created = await tx.user.create({
      data: {
        name,
        email,
        passwordHash,
        role: "USER",
        status: "ACTIVE",
        organizationId: organization?.id ?? null,
      },
    });

    await tx.creditTransaction.create({
      data: {
        userId: created.id,
        amount: 100,
        balanceAfter: 100,
        reason: "Welcome credits",
      },
    });

    return created;
  });

  invalidateAdminOverview();

  await audit({
    userId: user.id,
    action: "auth.register",
    entityType: "User",
    entityId: user.id,
  });

  return { destination: "/dashboard" };
}

export async function requestPasswordResetAction(
  _prev: AuthState,
  formData: FormData
): Promise<AuthState> {
  const parsed = forgotPasswordSchema.safeParse({
    email: formData.get("email"),
  });

  if (!parsed.success) {
    return { error: formatZodError(parsed.error) };
  }

  const { email } = parsed.data;
  const rl = checkRateLimit(`reset-req:${email}`, { limit: 5, windowMs: 300_000 });
  if (!rl.allowed) {
    return {
      error: `Too many reset requests. Try again in ${rl.retryAfterSec}s.`,
    };
  }

  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, status: true },
  });

  // Always report success so this form cannot be used to enumerate accounts.
  if (user && user.status === "ACTIVE") {
    await prisma.passwordResetToken.create({
      data: {
        token: randomBytes(32).toString("hex"),
        userId: user.id,
        expiresAt: new Date(Date.now() + 60 * 60 * 1000),
      },
    });
  }

  return { success: "If that email is registered, a reset link has been sent." };
}

export async function resetPasswordAction(
  _prev: AuthState,
  formData: FormData
): Promise<AuthState> {
  const parsed = resetPasswordSchema.safeParse({
    token: formData.get("token"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: formatZodError(parsed.error) };
  }

  const { token, password } = parsed.data;

  const rl = checkRateLimit(`reset-apply:${token.slice(0, 12)}`, {
    limit: 5,
    windowMs: 300_000,
  });
  if (!rl.allowed) {
    return { error: `Too many attempts. Try again in ${rl.retryAfterSec}s.` };
  }

  const reset = await prisma.passwordResetToken.findUnique({ where: { token } });

  if (!reset || reset.usedAt || reset.expiresAt.getTime() < Date.now()) {
    return { error: "This reset link is invalid or has expired." };
  }

  await prisma.$transaction([
    prisma.user.update({
      where: { id: reset.userId },
      data: { passwordHash: await hashPassword(password) },
    }),
    prisma.passwordResetToken.update({
      where: { id: reset.id },
      data: { usedAt: new Date() },
    }),
  ]);

  return { success: "Your password has been reset. You can now sign in." };
}

export async function updateProfileAction(
  _prev: AuthState,
  formData: FormData
): Promise<AuthState> {
  const auth = await authorizeAction("profile:write");
  if (!auth.ok) {
    return { error: auth.result.error };
  }
  const user = auth.user;

  const parsed = updateProfileSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    currentPassword: formData.get("currentPassword") ?? "",
    newPassword: formData.get("newPassword") ?? "",
  });

  if (!parsed.success) {
    return { error: formatZodError(parsed.error) };
  }

  const { name, email, currentPassword, newPassword } = parsed.data;

  try {
    if (email !== user.email) {
      const conflict = await prisma.user.findUnique({
        where: { email },
        select: { id: true },
      });
      if (conflict && conflict.id !== user.id) {
        return { error: "That email address is already in use." };
      }
    }

    if (newPassword) {
      const fresh = await prisma.user.findUnique({
        where: { id: user.id },
        select: { passwordHash: true },
      });
      if (!fresh) return { error: "Account not found." };

      if (!(await verifyPassword(currentPassword, fresh.passwordHash))) {
        return { error: "Current password is incorrect." };
      }
    }

    await prisma.user.update({
      where: { id: user.id },
      data: {
        name,
        email,
        ...(newPassword ? { passwordHash: await hashPassword(newPassword) } : {}),
      },
    });

    return { success: "Profile updated." };
  } catch (error) {
    return { error: messageOf(error) };
  }
}

export async function createOrganizationAction(
  _prev: AuthState,
  formData: FormData
): Promise<ActionResult<{ id: string }>> {
  const auth = await authorizeAction<{ id: string }>("organizations:write");
  if (!auth.ok) return auth.result;
  const admin = auth.user;

  const v = validateSchema(createOrganizationSchema, {
    name: formData.get("name"),
  });
  if (!v.ok) return v.result;

  try {
    const organization = await prisma.organization.create({
      data: {
        name: v.data.name,
        slug: `${slugify(v.data.name)}-${Date.now().toString(36)}`,
      },
    });

    await audit({
      userId: admin.id,
      action: "organization.create",
      entityType: "Organization",
      entityId: organization.id,
    });

    return {
      ok: true,
      data: { id: organization.id },
      message: "Organization created.",
    };
  } catch (error) {
    return { ok: false, error: messageOf(error) };
  }
}