import { timingSafeEqual } from "crypto";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { hasPermission } from "@/lib/rbac";
import { checkRateLimit } from "@/lib/rate-limit";
import { processDueCampaigns } from "@/lib/queue";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

function matchesSecret(provided: string, expected: string): boolean {
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

/**
 * Drains queued campaign emails.
 *
 * Guarded by `QUEUE_SECRET` (for cron/worker calls) or an authenticated
 * ADMIN session with `queue:process` permission.
 */
export async function POST(request: Request) {
  const rl = checkRateLimit("queue:process", { limit: 12, windowMs: 60_000 });
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded" },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  const secret = process.env.QUEUE_SECRET;
  const provided =
    request.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim() ?? "";

  let authorized = false;

  if (secret && provided && matchesSecret(provided, secret)) {
    authorized = true;
  } else {
    const user = await getCurrentUser();
    if (user && hasPermission(user.role, "queue:process")) {
      authorized = true;
    }
  }

  if (!authorized) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const summaries = await processDueCampaigns();

    return NextResponse.json({
      campaigns: summaries.length,
      totals: summaries.reduce(
        (acc, summary) => ({
          sent: acc.sent + summary.sent,
          failed: acc.failed + summary.failed,
          bounced: acc.bounced + summary.bounced,
          skipped: acc.skipped + summary.skipped,
        }),
        { sent: 0, failed: 0, bounced: 0, skipped: 0 }
      ),
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Processing failed." },
      { status: 500 }
    );
  }
}
