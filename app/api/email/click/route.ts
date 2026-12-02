import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";

const TOKEN_RE = /^[a-f0-9]{16,64}$/i;

function isDisallowedHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  if (host === "localhost" || host === "0.0.0.0" || host === "::1" || host === "[::1]") {
    return true;
  }
  if (/^(127\.|10\.|192\.168\.|169\.254\.)/.test(host)) return true;
  const match172 = host.match(/^172\.(\d+)\./);
  if (match172 && Number(match172[1]) >= 16 && Number(match172[1]) <= 31) {
    return true;
  }
  return false;
}

/**
 * Records a click then forwards the recipient to the destination.
 */
export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token");
  const destination = request.nextUrl.searchParams.get("url");
  const userAgent = request.headers.get("user-agent") ?? undefined;
  const ipAddress =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? undefined;

  if (!token || !TOKEN_RE.test(token) || !destination) {
    return new NextResponse("Missing or invalid parameters", { status: 400 });
  }

  // Only public http(s) destinations are ever redirected to.
  let target: URL;
  try {
    target = new URL(destination);
    if (
      (target.protocol !== "http:" && target.protocol !== "https:") ||
      isDisallowedHost(target.hostname)
    ) {
      return new NextResponse("Unsupported destination", { status: 400 });
    }
  } catch {
    return new NextResponse("Invalid destination", { status: 400 });
  }

  const rl = checkRateLimit(`click:${ipAddress ?? "unknown"}:${token}`, {
    limit: 20,
    windowMs: 60_000,
  });

  if (rl.allowed) {
    try {
      const email = await prisma.emailQueue.findUnique({
        where: { trackingToken: token },
        select: { id: true, campaignId: true, contactId: true },
      });

      if (email) {
        await prisma.$transaction([
          prisma.emailQueue.update({
            where: { id: email.id },
            data: { status: "CLICKED", clickedAt: new Date() },
          }),
          prisma.emailEvent.create({
            data: {
              emailId: email.id,
              type: "CLICK",
              url: target.toString(),
              userAgent,
              ipAddress,
            },
          }),
          prisma.campaignLead.updateMany({
            where: { campaignId: email.campaignId, contactId: email.contactId },
            data: { status: "CLICKED" },
          }),
        ]);
      }
    } catch (error) {
      console.error("Click tracking failed", error);
    }
  }

  return NextResponse.redirect(target.toString());
}