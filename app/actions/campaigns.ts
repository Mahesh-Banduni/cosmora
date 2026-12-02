"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { authorizeAction } from "@/lib/rbac";
import { checkRateLimit } from "@/lib/rate-limit";
import { encryptSecret } from "@/lib/crypto";
import { testSmtpConnection, buildTransport } from "@/lib/smtp";
import {
  createCampaignSchema,
  emailTemplateSchema,
  idSchema,
  sendTestEmailSchema,
  smtpAccountSchema,
  updateCampaignStatusSchema,
  validateSchema,
} from "@/lib/validation";
import {
  audit,
  fail,
  messageOf,
  ok,
  parseNumber,
  parseString,
  type ActionResult,
} from "@/lib/utils";
import { htmlToText } from "@/lib/email";

/* ==========================================================================
   SMTP accounts
   ========================================================================== */

export async function createSmtpAccountAction(
  _prev: ActionResult<{ id: string }> | null,
  formData: FormData
): Promise<ActionResult<{ id: string }>> {
  const auth = await authorizeAction<{ id: string }>("smtp:write");
  if (!auth.ok) return auth.result;
  const user = auth.user;

  const v = validateSchema(smtpAccountSchema, {
    name: formData.get("name"),
    host: formData.get("host"),
    port: formData.get("port"),
    username: formData.get("username"),
    password: formData.get("password"),
    fromName: formData.get("fromName"),
    fromEmail: formData.get("fromEmail"),
    replyTo: formData.get("replyTo"),
    secure: formData.get("secure") !== "off",
    isDefault: formData.get("isDefault") === "on",
  });
  if (!v.ok) return v.result;

  const {
    name,
    host,
    port,
    username,
    password,
    fromName,
    fromEmail,
    replyTo,
    secure,
    isDefault,
  } = v.data;

  try {
    const account = await prisma.$transaction(async (tx) => {
      if (isDefault) {
        await tx.smtpAccount.updateMany({
          where: { userId: user.id },
          data: { isDefault: false },
        });
      }

      return tx.smtpAccount.create({
        data: {
          userId: user.id,
          name,
          host,
          port,
          secure,
          username,
          // Credentials are encrypted at rest and never returned to the client.
          encryptedPassword: encryptSecret(password),
          fromName,
          fromEmail,
          replyTo,
          isDefault,
        },
      });
    });

    revalidatePath("/dashboard/smtp");
    return ok({ id: account.id }, "SMTP account saved.");
  } catch (error) {
    return fail(messageOf(error));
  }
}

export async function testSmtpAccountAction(
  _prev: ActionResult<{ result: string }> | null,
  formData: FormData
): Promise<ActionResult<{ result: string }>> {
  const auth = await authorizeAction<{ result: string }>("smtp:write");
  if (!auth.ok) return auth.result;
  const user = auth.user;

  const rl = checkRateLimit(`smtp-test:${user.id}`, { limit: 10, windowMs: 60_000 });
  if (!rl.allowed) {
    return fail(`Too many SMTP tests. Try again in ${rl.retryAfterSec}s.`);
  }

  const accountId = parseString(formData.get("accountId"));
  const liveHost = parseString(formData.get("host"));
  const livePort = parseNumber(formData.get("port"));
  const liveUsername = parseString(formData.get("username"));
  const livePassword = parseString(formData.get("password"));
  const secure = formData.get("secure") !== "off";

  // An unsaved form is tested with the values currently on screen; a saved
  // account is tested with its decrypted credentials.
  let config: {
    host: string;
    port: number;
    secure: boolean;
    username: string;
    password: string;
    fromName: string;
    fromEmail: string;
    replyTo?: string | null;
  } | null = null;

  if (liveHost && livePort !== null && liveUsername && livePassword) {
    config = {
      host: liveHost,
      port: livePort,
      secure,
      username: liveUsername,
      password: livePassword,
      fromName: parseString(formData.get("fromName")) ?? "",
      fromEmail: parseString(formData.get("fromEmail")) ?? "",
            replyTo: parseString(formData.get("replyTo")) ?? null,
    };
  } else if (accountId) {
    const account = await prisma.smtpAccount.findFirst({
      where: { id: accountId, userId: user.id },
    });

    if (!account) return fail("That SMTP account no longer exists.");

    const { decryptSecret } = await import("@/lib/crypto");
    config = {
      host: account.host,
      port: account.port,
      secure: account.secure,
      username: account.username,
      password: decryptSecret(account.encryptedPassword),
      fromName: account.fromName,
      fromEmail: account.fromEmail,
      replyTo: account.replyTo,
    };
  }

  if (!config) return fail("Enter the SMTP details before testing.");

  const outcome = await testSmtpConnection(config);

  if (accountId) {
    await prisma.smtpAccount.updateMany({
      where: { id: accountId, userId: user.id },
      data: {
        isVerified: outcome.ok,
        lastTestedAt: new Date(),
        lastTestResult: outcome.message,
      },
    });
  }

  revalidatePath("/dashboard/smtp");

  return outcome.ok
    ? ok({ result: outcome.message }, "Connection succeeded.")
    : fail(outcome.message);
}

export async function sendTestEmailAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const auth = await authorizeAction("smtp:write");
  if (!auth.ok) return auth.result;
  const user = auth.user;

  const v = validateSchema(sendTestEmailSchema, {
    accountId: formData.get("accountId"),
    recipient: formData.get("recipient"),
  });
  if (!v.ok) return v.result;

  const rl = checkRateLimit(`smtp-send-test:${user.id}`, {
    limit: 5,
    windowMs: 60_000,
  });
  if (!rl.allowed) {
    return fail(`Too many test emails. Try again in ${rl.retryAfterSec}s.`);
  }

  const { accountId, recipient } = v.data;

  const account = await prisma.smtpAccount.findFirst({
    where: { id: accountId, userId: user.id },
  });

  if (!account) return fail("That SMTP account no longer exists.");

  const { decryptSecret } = await import("@/lib/crypto");

  try {
    const transport = buildTransport({
      host: account.host,
      port: account.port,
      secure: account.secure,
      username: account.username,
      password: decryptSecret(account.encryptedPassword),
      fromName: account.fromName,
      fromEmail: account.fromEmail,
      replyTo: account.replyTo,
    });

    await transport.sendMail({
      from: { name: account.fromName, address: account.fromEmail },
      to: recipient,
      replyTo: account.replyTo ?? account.fromEmail,
      subject: "Cosmora SMTP test",
      text: "Your SMTP connection works. This message was sent from Cosmora.",
      html: "<p>Your SMTP connection works.</p><p>This message was sent from Cosmora.</p>",
    });

    revalidatePath("/dashboard/smtp");
    return ok(undefined, `Test email sent to ${recipient}.`);
  } catch (error) {
    return fail(messageOf(error));
  }
}

export async function deleteSmtpAccountAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const auth = await authorizeAction("smtp:write");
  if (!auth.ok) return auth.result;
  const user = auth.user;

  const idCheck = validateSchema(idSchema, formData.get("id"));
  if (!idCheck.ok) return fail("Account id is required.");
  const id = idCheck.data;

  const account = await prisma.smtpAccount.findFirst({
    where: { id, userId: user.id },
  });
  if (!account) return fail("That SMTP account no longer exists.");

  const inUse = await prisma.campaign.count({ where: { smtpAccountId: id } });

  if (inUse > 0) {
    await prisma.campaign.updateMany({
      where: { smtpAccountId: id },
      data: { smtpAccountId: null },
    });
  }

  await prisma.smtpAccount.delete({ where: { id } });
  revalidatePath("/dashboard/smtp");
  return ok(undefined, "SMTP account removed.");
}

export async function setDefaultSmtpAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const auth = await authorizeAction("smtp:write");
  if (!auth.ok) return auth.result;
  const user = auth.user;

  const idCheck = validateSchema(idSchema, formData.get("id"));
  if (!idCheck.ok) return fail("Account id is required.");
  const id = idCheck.data;

  const account = await prisma.smtpAccount.findFirst({
    where: { id, userId: user.id },
  });
  if (!account) return fail("That SMTP account no longer exists.");

  await prisma.$transaction([
    prisma.smtpAccount.updateMany({
      where: { userId: user.id },
      data: { isDefault: false },
    }),
    prisma.smtpAccount.update({ where: { id }, data: { isDefault: true } }),
  ]);

  revalidatePath("/dashboard/smtp");
  return ok(undefined, "Default sending account updated.");
}

/* ==========================================================================
   Email composition
   ========================================================================== */

export async function saveEmailTemplateAction(
  _prev: ActionResult<{ id: string }> | null,
  formData: FormData
): Promise<ActionResult<{ id: string }>> {
  const auth = await authorizeAction<{ id: string }>("templates:write");
  if (!auth.ok) return auth.result;
  const user = auth.user;

  const v = validateSchema(emailTemplateSchema, {
    name: formData.get("name"),
    subject: formData.get("subject"),
    htmlBody: formData.get("htmlBody"),
    mode: parseString(formData.get("mode")) ?? "HTML",
  });
  if (!v.ok) return v.result;

  const blocks = parseString(formData.get("blocks"));

  try {
    let parsedBlocks: unknown = undefined;
    if (blocks) {
      try {
        parsedBlocks = JSON.parse(blocks);
      } catch {
        parsedBlocks = blocks;
      }
    }

    const template = await prisma.emailTemplate.create({
      data: {
        name: v.data.name,
        mode: v.data.mode,
        subject: v.data.subject,
        htmlBody: v.data.htmlBody,
        blocks: parsedBlocks as never,
      },
    });

    await audit({
      userId: user.id,
      action: "template.create",
      entityType: "EmailTemplate",
      entityId: template.id,
    });

    revalidatePath("/dashboard/builder");
    return ok({ id: template.id }, "Template saved.");
  } catch (error) {
    return fail(messageOf(error));
  }
}

/* ==========================================================================
   Campaigns
   ========================================================================== */

export async function createCampaignAction(
  _prev: ActionResult<{ id: string }> | null,
  formData: FormData
): Promise<ActionResult<{ id: string }>> {
  const auth = await authorizeAction<{ id: string }>("campaigns:write");
  if (!auth.ok) return auth.result;
  const user = auth.user;

  const v = validateSchema(createCampaignSchema, {
    name: formData.get("name"),
    description: formData.get("description"),
    subject: formData.get("subject"),
    htmlBody: formData.get("htmlBody"),
    mode: parseString(formData.get("mode")) ?? "HTML",
    smtpAccountId: formData.get("smtpAccountId"),
    meetingLink: formData.get("meetingLink"),
    aiInstructions: formData.get("aiInstructions"),
    tokens: formData.get("tokens"),
    contactIds: formData.getAll("contactIds").map(String).filter(Boolean),
    dailyLimit: formData.get("dailyLimit"),
    sendDelaySec: formData.get("sendDelaySec"),
    maxRetries: formData.get("maxRetries"),
  });
  if (!v.ok) return v.result;

  const {
    name,
    description,
    subject,
    htmlBody,
    mode,
    smtpAccountId,
    meetingLink,
    aiInstructions,
    tokens,
    contactIds,
    dailyLimit,
    sendDelaySec,
    maxRetries,
  } = v.data;

  // The chosen sending account must belong to this user.
  if (smtpAccountId) {
    const account = await prisma.smtpAccount.findFirst({
      where: { id: smtpAccountId, userId: user.id },
      select: { id: true },
    });

    if (!account) {
      return fail("That sending account no longer exists.");
    }
  }

  try {
    const campaign = await prisma.campaign.create({
      data: {
        name,
        description,
        subject,
        htmlBody,
        textBody: htmlToText(htmlBody),
        templateMode: mode,
        userId: user.id,
        organizationId: user.organizationId,
        smtpAccountId,
        aiInstructions,
        personalization: {
          meetingLink,
          tokens,
        } as never,
        dailyLimit,
        sendDelaySec,
        maxRetries,
      },
    });

    // Only contacts the user has unlocked may be added to a campaign.
    const contacts =
      contactIds.length > 0
        ? await prisma.contact.findMany({
            where: {
              id: { in: contactIds },
              company: {
                leads: { some: { unlocks: { some: { userId: user.id } } } },
              },
            },
            select: { id: true },
          })
        : [];

    if (contacts.length > 0) {
      await prisma.campaignLead.createMany({
        data: contacts.map((contact) => ({
          campaignId: campaign.id,
          contactId: contact.id,
        })),
        skipDuplicates: true,
      });
    }

    revalidatePath("/dashboard/campaigns");

    if (contacts.length === 0) {
      return ok(
        { id: campaign.id },
        "Campaign created with no recipients. Add leads before sending."
      );
    }

    const skipped = contactIds.length - contacts.length;
    const plural = contacts.length === 1 ? "" : "s";

    return ok(
      { id: campaign.id },
      skipped > 0
        ? `Campaign created with ${contacts.length} recipient${plural}. ${skipped} skipped because they are not unlocked.`
        : `Campaign created with ${contacts.length} recipient${plural}.`
    );
  } catch (error) {
    return fail(messageOf(error));
  }
}

export async function updateCampaignStatusAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const auth = await authorizeAction("campaigns:write");
  if (!auth.ok) return auth.result;
  const user = auth.user;

  const v = validateSchema(updateCampaignStatusSchema, {
    campaignId: formData.get("campaignId"),
    action: formData.get("action"),
    scheduledAt: formData.get("scheduledAt"),
  });
  if (!v.ok) return v.result;

  const { campaignId, action, scheduledAt } = v.data;

  const campaign = await prisma.campaign.findFirst({
    where: { id: campaignId, userId: user.id },
  });
  if (!campaign) return fail("You do not have access to that campaign.");

  try {
    if (action === "pause") {
      if (campaign.status !== "SENDING") {
        return fail("Only a sending campaign can be paused.");
      }
      await prisma.campaign.update({
        where: { id: campaignId },
        data: { status: "PAUSED", pausedAt: new Date() },
      });
      revalidatePath(`/dashboard/campaigns/${campaignId}`);
      return ok(undefined, "Campaign paused.");
    }

    if (action === "resume") {
      if (campaign.status !== "PAUSED") {
        return fail("Only a paused campaign can be resumed.");
      }
      await prisma.campaign.update({
        where: { id: campaignId },
        data: { status: "SENDING", pausedAt: null },
      });
      revalidatePath(`/dashboard/campaigns/${campaignId}`);
      return ok(undefined, "Campaign resumed.");
    }

    if (action === "schedule") {
      if (campaign.status !== "DRAFT" && campaign.status !== "SCHEDULED") {
        return fail("Only a draft or scheduled campaign can be scheduled.");
      }
      if (!campaign.smtpAccountId) {
        return fail("Connect an SMTP account before scheduling.");
      }

      if (!scheduledAt) return fail("Choose a send time.");
      if (Number.isNaN(new Date(scheduledAt).getTime())) {
        return fail("That send time is not valid.");
      }

      const date = new Date(scheduledAt);
      if (date.getTime() <= Date.now()) {
        return fail("Choose a time in the future.");
      }

      const recipientCount = await prisma.campaignLead.count({
        where: { campaignId },
      });
      if (recipientCount === 0) {
        return fail("Add at least one lead before scheduling.");
      }

      const queued = await prisma.emailQueue.count({
        where: { campaignId, status: "QUEUED" },
      });

      if (queued === 0) {
        await queueCampaignRecipients(campaignId, user.id, date);
      } else {
        await prisma.emailQueue.updateMany({
          where: { campaignId, status: "QUEUED" },
          data: { scheduledFor: date },
        });
      }

      await prisma.campaign.update({
        where: { id: campaignId },
        data: { status: "SCHEDULED", scheduledAt: date },
      });

      revalidatePath(`/dashboard/campaigns/${campaignId}`);
      revalidatePath("/dashboard/campaigns");
      return ok(undefined, "Campaign scheduled.");
    }

    if (action === "start") {
      if (campaign.status === "SENDING") {
        return fail("This campaign is already sending.");
      }
      if (campaign.status === "COMPLETED" || campaign.status === "CANCELLED") {
        return fail("This campaign has already finished and cannot be started.");
      }
      if (!campaign.smtpAccountId) {
        return fail("Connect an SMTP account before sending.");
      }

      const recipientCount = await prisma.campaignLead.count({
        where: { campaignId },
      });

      if (recipientCount === 0) {
        return fail("Add at least one lead before sending.");
      }

      const queued = await prisma.emailQueue.count({
        where: { campaignId, status: "QUEUED" },
      });

      if (queued === 0) {
        await queueCampaignRecipients(campaignId, user.id);
      } else {
        await prisma.emailQueue.updateMany({
          where: { campaignId, status: "QUEUED" },
          data: { scheduledFor: new Date() },
        });
      }

      await prisma.campaign.update({
        where: { id: campaignId },
        data: { status: "SENDING", startedAt: campaign.startedAt ?? new Date(), pausedAt: null },
      });

      revalidatePath(`/dashboard/campaigns/${campaignId}`);
      revalidatePath("/dashboard/campaigns");
      return ok(undefined, "Campaign started.");
    }

    if (action === "cancel") {
      if (campaign.status === "COMPLETED" || campaign.status === "CANCELLED") {
        return fail("This campaign is already finished.");
      }
      await prisma.campaign.update({
        where: { id: campaignId },
        data: { status: "CANCELLED" },
      });
      await prisma.emailQueue.updateMany({
        where: { campaignId, status: "QUEUED" },
        data: { status: "FAILED", lastError: "Campaign cancelled" },
      });

      revalidatePath(`/dashboard/campaigns/${campaignId}`);
      revalidatePath("/dashboard/campaigns");
      return ok(undefined, "Campaign cancelled.");
    }

    return fail("Unsupported campaign action.");
  } catch (error) {
    return fail(messageOf(error));
  }
}

/**
 * Creates one queue row per campaign recipient, skipping suppressed addresses.
 */
async function queueCampaignRecipients(
  campaignId: string,
  userId: string,
  scheduledFor: Date = new Date()
) {
  const { randomBytes } = await import("crypto");

  const recipients = await prisma.campaignLead.findMany({
    where: { campaignId },
    select: {
      contactId: true,
      contact: { select: { email: true } },
    },
  });

  if (recipients.length === 0) return;

  const emails = Array.from(
    new Set(recipients.map((r) => r.contact.email.toLowerCase()))
  );

  // Batch-fetch suppressions and already-queued emails in 2 queries instead of 2N.
  const [suppressions, existingQueued] = await Promise.all([
    prisma.suppression.findMany({
      where: { email: { in: emails } },
      select: { email: true },
    }),
    prisma.emailQueue.findMany({
      where: { campaignId, emailAddress: { in: emails } },
      select: { emailAddress: true },
    }),
  ]);

  const blocked = new Set([
    ...suppressions.map((s) => s.email.toLowerCase()),
    ...existingQueued.map((e) => e.emailAddress.toLowerCase()),
  ]);

  const toCreate = recipients
    .filter((r) => !blocked.has(r.contact.email.toLowerCase()))
    .map((r) => ({
      campaignId,
      contactId: r.contactId,
      emailAddress: r.contact.email.toLowerCase(),
      scheduledFor,
      trackingToken: randomBytes(16).toString("hex"),
    }));

  if (toCreate.length > 0) {
    await prisma.emailQueue.createMany({
      data: toCreate,
      skipDuplicates: true,
    });
  }

  await prisma.auditLog.create({
    data: {
      userId,
      action: "campaign.queue",
      entityType: "Campaign",
      entityId: campaignId,
      metadata: { queuedCount: toCreate.length },
    },
  });
}

export async function deleteCampaignAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const auth = await authorizeAction("campaigns:write");
  if (!auth.ok) return auth.result;
  const user = auth.user;

  const idCheck = validateSchema(idSchema, formData.get("id"));
  if (!idCheck.ok) return fail("Campaign id is required.");
  const id = idCheck.data;

  const campaign = await prisma.campaign.findFirst({
    where: { id, userId: user.id },
    select: { id: true },
  });
  if (!campaign) return fail("You do not have access to that campaign.");

  await prisma.campaign.delete({ where: { id } });
  revalidatePath("/dashboard/campaigns");
  return ok(undefined, "Campaign deleted.");
}