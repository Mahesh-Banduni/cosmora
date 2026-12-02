import { z } from "zod";
import { fail, type ActionResult } from "@/lib/action-result";

/* ==========================================================================
   Shared Primitives & Helpers
   ========================================================================== */

export const idSchema = z
  .string()
  .trim()
  .min(1, "ID is required.")
  .max(64, "Invalid ID format.")
  .regex(/^[a-zA-Z0-9_-]+$/, "Invalid ID format.");

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email("Enter a valid email address.")
  .max(254, "Email address is too long.");

export const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters.")
  .max(128, "Password must be at most 128 characters.")
  .refine(
    (val) => /[A-Za-z]/.test(val) && /\d/.test(val),
    "Password must include at least one letter and one number."
  );

export const optionalUrlSchema = z
  .string()
  .trim()
  .max(2048, "URL is too long.")
  .refine((val) => {
    if (!val) return true;
    try {
      const url = new URL(val);
      return url.protocol === "http:" || url.protocol === "https:";
    } catch {
      return false;
    }
  }, "Enter a valid http(s) URL.")
  .optional()
  .nullable();

export const hexColorSchema = z
  .string()
  .trim()
  .regex(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/, "Enter a valid hex color (e.g. #2563eb).")
  .optional()
  .nullable();

export const optionalInt = (min = 0, max = 100_000_000) =>
  z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? null : Number(v)),
    z
      .number()
      .int("Must be a whole number.")
      .min(min, `Must be at least ${min}.`)
      .max(max, `Must be at most ${max}.`)
      .nullable()
  );

export const optionalDecimal = (min = 0, max = 1_000_000_000_000) =>
  z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? null : Number(v)),
    z
      .number()
      .min(min, `Must be at least ${min}.`)
      .max(max, `Must be at most ${max}.`)
      .nullable()
  );

export function optStr(max = 255) {
  return z.preprocess(
    (v) => (typeof v === "string" ? v.trim() || null : null),
    z.string().max(max, `Must be at most ${max} characters.`).nullable()
  );
}

export function strList(maxItems = 50, maxLen = 100) {
  return z.preprocess(
    (v) => {
      if (Array.isArray(v)) {
        return v.map((item) => String(item).trim()).filter(Boolean);
      }
      if (typeof v !== "string") return [];
      return v
        .split(/[;,\n]/)
        .map((entry) => entry.trim())
        .filter(Boolean);
    },
    z
      .array(z.string().max(maxLen, `Each item must be at most ${maxLen} characters.`))
      .max(maxItems, `At most ${maxItems} items are allowed.`)
  );
}

export function formatZodError(error: z.ZodError): string {
  const first = error.issues[0];
  if (!first) return "Invalid input.";
  return first.message;
}

export function validateSchema<T extends z.ZodTypeAny>(
  schema: T,
  input: unknown
): { ok: true; data: z.infer<T> } | { ok: false; result: ActionResult<never> } {
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, result: fail(formatZodError(parsed.error)) };
  }
  return { ok: true, data: parsed.data };
}

/* ==========================================================================
   Auth & Organization Schemas
   ========================================================================== */

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Password is required.").max(128),
});

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters.")
    .max(100, "Name is too long."),
  email: emailSchema,
  password: passwordSchema,
  organizationName: optStr(120),
});

export const forgotPasswordSchema = z.object({
  email: emailSchema,
});

export const resetPasswordSchema = z.object({
  token: z.string().trim().min(16, "Invalid reset token.").max(256),
  password: passwordSchema,
});

export const updateProfileSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Name must be at least 2 characters.")
      .max(100, "Name is too long."),
    email: emailSchema,
    currentPassword: z.string().max(128).optional().default(""),
    newPassword: z.string().max(128).optional().default(""),
  })
  .superRefine((data, ctx) => {
    if (data.newPassword) {
      const check = passwordSchema.safeParse(data.newPassword);
      if (!check.success) {
        ctx.addIssue({
          code: "custom",
          path: ["newPassword"],
          message: formatZodError(check.error),
        });
      }
      if (!data.currentPassword) {
        ctx.addIssue({
          code: "custom",
          path: ["currentPassword"],
          message: "Current password is required to set a new password.",
        });
      }
    }
  });

export const createOrganizationSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Organization name must be at least 2 characters.")
    .max(120, "Organization name is too long."),
});

/* ==========================================================================
   Admin User, Category & Compliance Schemas
   ========================================================================== */

export const adminCreateUserSchema = z.object({
  name: z.string().trim().min(2, "Name is required.").max(100),
  email: emailSchema,
  password: passwordSchema,
  role: z.enum(["ADMIN", "USER"]).default("USER"),
  organizationId: idSchema.nullable().optional(),
  credits: z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? 0 : Number(v)),
    z.number().int().min(0, "Credits cannot be negative.").max(1_000_000)
  ),
});

export const updateUserStatusSchema = z.object({
  id: idSchema,
  status: z.enum(["ACTIVE", "INVITED", "SUSPENDED"]),
});

export const updateUserRoleSchema = z.object({
  id: idSchema,
  role: z.enum(["ADMIN", "USER"]),
});

export const assignOrganizationSchema = z.object({
  id: idSchema,
  organizationId: z.preprocess(
    (v) => (typeof v === "string" && v.trim() === "" ? null : v),
    idSchema.nullable()
  ),
});

export const adjustCreditsSchema = z.object({
  id: idSchema,
  amount: z.preprocess(
    (v) => Number(v),
    z
      .number()
      .int("Credit amount must be a whole number.")
      .refine((n) => n !== 0 && Number.isFinite(n), "Enter a non-zero credit amount.")
      .refine((n) => Math.abs(n) <= 1_000_000, "Adjustment exceeds maximum limit (1,000,000).")
  ),
  reason: z.preprocess(
    (v) => (typeof v === "string" ? v.trim() || "Admin adjustment" : "Admin adjustment"),
    z.string().max(255)
  ),
});

export const categorySchema = z.object({
  name: z.string().trim().min(1, "Category name is required.").max(80),
  description: optStr(500),
  color: z.preprocess(
    (v) => (typeof v === "string" ? v.trim() || null : null),
    hexColorSchema
  ),
});

export const setCompanyCategoriesSchema = z.object({
  companyId: idSchema,
  categoryIds: z.array(idSchema).max(50),
});

export const suppressEmailSchema = z.object({
  email: emailSchema,
  reason: z
    .enum(["UNSUBSCRIBE", "BOUNCE", "DO_NOT_CONTACT", "MANUAL", "INVALID_EMAIL"])
    .default("DO_NOT_CONTACT"),
});

/* ==========================================================================
   Admin Company, Contact, Crawler & Import Schemas
   ========================================================================== */

export const companySchema = z
  .object({
    name: z.string().trim().min(1, "Company name is required.").max(200),
    domain: optStr(253),
    website: z.preprocess(
      (v) => (typeof v === "string" ? v.trim() || null : null),
      optionalUrlSchema
    ),
    industry: optStr(120),
    description: optStr(4000),
    employeeCount: optionalInt(0, 10_000_000),
    revenueMin: optionalDecimal(0),
    revenueMax: optionalDecimal(0),
    country: optStr(100),
    state: optStr(100),
    city: optStr(100),
    technologies: strList(100, 80),
    keywords: strList(100, 80),
    isVerified: z.boolean().default(false),
  })
  .superRefine((data, ctx) => {
    if (
      data.revenueMin !== null &&
      data.revenueMax !== null &&
      data.revenueMin > data.revenueMax
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["revenueMax"],
        message: "Maximum revenue cannot be less than minimum revenue.",
      });
    }
  });

export const setCompanyAvailabilitySchema = z.object({
  id: idSchema,
  status: z.enum(["AVAILABLE", "RESERVED", "LOCKED", "ARCHIVED"]),
});

export const contactSchema = z.object({
  companyId: idSchema,
  firstName: z.string().trim().min(1, "First name is required.").max(80),
  lastName: z.string().trim().min(1, "Last name is required.").max(80),
  email: emailSchema,
  jobTitle: optStr(120),
  department: optStr(120),
  phone: optStr(40),
  linkedinUrl: z.preprocess(
    (v) => (typeof v === "string" ? v.trim() || null : null),
    optionalUrlSchema
  ),
});

export const crawlerSearchSchema = z.object({
  industry: z.string().trim().min(2, "Select an industry.").max(120),
  location: z.string().trim().min(2, "Select a location.").max(120),
});

/* ==========================================================================
   User ICP, Leads & CRM Schemas
   ========================================================================== */

export const parseRequirementsSchema = z.object({
  requirements: z
    .string()
    .trim()
    .min(5, "Describe the customers you want to find (at least 5 characters).")
    .max(2000, "Description must be at most 2,000 characters."),
});

export const icpSchema = z
  .object({
    name: z.string().trim().min(1, "Give your ICP a name.").max(120),
    description: optStr(1000),
    naturalLanguageRequirements: optStr(2000),
    industries: strList(50, 100),
    countries: strList(50, 100),
    states: strList(50, 100),
    cities: strList(50, 100),
    jobTitles: strList(50, 100),
    technologies: strList(50, 100),
    keywords: strList(50, 100),
    exclusions: strList(50, 100),
    sizeMin: optionalInt(0, 10_000_000),
    sizeMax: optionalInt(0, 10_000_000),
    revenueMin: optionalDecimal(0),
    revenueMax: optionalDecimal(0),
  })
  .superRefine((data, ctx) => {
    if (
      data.sizeMin !== null &&
      data.sizeMax !== null &&
      data.sizeMin > data.sizeMax
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["sizeMax"],
        message: "Maximum company size cannot be less than minimum size.",
      });
    }
    if (
      data.revenueMin !== null &&
      data.revenueMax !== null &&
      data.revenueMin > data.revenueMax
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["revenueMax"],
        message: "Maximum revenue cannot be less than minimum revenue.",
      });
    }
  });

export const addTagSchema = z.object({
  leadId: idSchema,
  name: z.string().trim().min(1, "Tag name is required.").max(40),
  color: z.preprocess(
    (v) => (typeof v === "string" ? v.trim() || null : null),
    hexColorSchema
  ),
});

export const addNoteSchema = z.object({
  leadId: idSchema,
  body: z
    .string()
    .trim()
    .min(1, "Note text is required.")
    .max(4000, "Note must be at most 4,000 characters."),
});

export const updateLeadStatusSchema = z.object({
  leadId: idSchema,
  status: z.enum([
    "NEW",
    "CONTACTED",
    "QUALIFIED",
    "UNQUALIFIED",
    "CONVERTED",
    "DO_NOT_CONTACT",
  ]),
});

/* ==========================================================================
   Campaign, SMTP & Email Template Schemas
   ========================================================================== */

export const smtpAccountSchema = z.object({
  name: z.string().trim().min(1, "Give this account a label.").max(100),
  host: z
    .string()
    .trim()
    .min(1, "SMTP host is required.")
    .max(253)
    .regex(/^[a-zA-Z0-9.-]+$/, "Enter a valid SMTP hostname."),
  port: z.preprocess(
    (v) => Number(v),
    z.number().int().min(1, "Invalid port.").max(65535, "Port must be <= 65535.")
  ),
  username: z.string().trim().min(1, "SMTP username is required.").max(254),
  password: z.string().min(1, "SMTP password is required.").max(512),
  fromName: z.string().trim().min(1, "From name is required.").max(120),
  fromEmail: emailSchema,
  replyTo: z.preprocess(
    (v) => (typeof v === "string" ? v.trim().toLowerCase() || null : null),
    emailSchema.nullable()
  ),
  secure: z.boolean().default(true),
  isDefault: z.boolean().default(false),
});

export const sendTestEmailSchema = z.object({
  accountId: idSchema,
  recipient: emailSchema,
});

export const emailTemplateSchema = z.object({
  name: z.string().trim().min(1, "Give the template a name.").max(120),
  subject: z.string().trim().min(1, "A subject line is required.").max(255),
  htmlBody: z
    .string()
    .trim()
    .min(1, "The email body cannot be empty.")
    .max(200_000, "Email body exceeds 200KB limit."),
  mode: z.enum(["AI", "VISUAL", "HTML"]).default("HTML"),
});

export const createCampaignSchema = z.object({
  name: z.string().trim().min(1, "Give the campaign a name.").max(120),
  description: optStr(1000),
  subject: z.string().trim().min(1, "A subject line is required.").max(255),
  htmlBody: z
    .string()
    .trim()
    .min(1, "The email body cannot be empty.")
    .max(200_000, "Email body exceeds 200KB limit."),
  mode: z.enum(["AI", "VISUAL", "HTML"]).default("HTML"),
  smtpAccountId: z.preprocess(
    (v) => (typeof v === "string" && v.trim() === "" ? null : v),
    idSchema.nullable()
  ),
  meetingLink: z.preprocess(
    (v) => (typeof v === "string" ? v.trim() || null : null),
    optionalUrlSchema
  ),
  aiInstructions: optStr(2000),
  tokens: strList(30, 80),
  contactIds: z.array(idSchema).max(5000, "Maximum 5,000 recipients per campaign."),
  dailyLimit: z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? 100 : Number(v)),
    z.number().int().min(1, "Daily limit must be at least 1.").max(10_000)
  ),
  sendDelaySec: z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? 2 : Number(v)),
    z.number().int().min(0, "Delay cannot be negative.").max(300)
  ),
  maxRetries: z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? 2 : Number(v)),
    z.number().int().min(0).max(10)
  ),
});

export const updateCampaignStatusSchema = z.object({
  campaignId: idSchema,
  action: z.enum(["pause", "resume", "schedule", "start", "cancel"]),
  scheduledAt: optStr(64),
});
