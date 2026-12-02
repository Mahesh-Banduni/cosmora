import type { Metadata } from "next";
import Link from "next/link";
import {
  Database,
  Sparkles,
  Target,
  Mail,
  ShieldCheck,
  BarChart3,
  Lock,
  Gauge,
  Tags,
  ArrowRight,
  Check,
  Code2,
  LayoutGrid,
} from "lucide-react";
import { MarketingShell } from "@/app/components/marketing/MarketingShell";
import {
  PageHero,
  SectionHeading,
  MarketingImage,
  ClosingCta,
} from "@/app/components/marketing/Marketing";

export const metadata: Metadata = {
  title: "Features",
  description:
    "Lead database management, AI ICP matching, credit-based unlocking, three email creation modes, your own SMTP and delivery analytics — everything Cosmora does.",
};

const QUICK_NAV = [
  { href: "#capabilities", label: "Capabilities" },
  { href: "#matching", label: "AI Matching" },
  { href: "#writing", label: "Email Composer" },
  { href: "#delivery", label: "SMTP Delivery" },
  { href: "#analytics", label: "Analytics" },
] as const;

const CAPABILITIES = [
  {
    tag: "Database",
    icon: Database,
    title: "Admin lead database",
    body: "Companies and contacts are managed centrally and imported from CSV or Excel with duplicate detection and field validation. Admins decide which records users may match against.",
  },
  {
    tag: "AI Matching",
    icon: Sparkles,
    title: "Natural-language ICP",
    body: "Describe the customer you want in plain English. AI converts the description into filters for industry, geography, size, revenue, job titles, technologies and keywords.",
  },
  {
    tag: "Scoring",
    icon: Target,
    title: "Scored matches",
    body: "Every candidate is scored with a weighted rubric and the reasons are surfaced, so a rep can see exactly why a lead ranked where it did instead of trusting a black box.",
  },
  {
    tag: "Access",
    icon: Lock,
    title: "Credit-based unlocking",
    body: "Matched leads show a summary. Credits are spent to reveal full contact details, and availability is only set after the transaction succeeds — enforced server-side on every read.",
  },
  {
    tag: "Composer",
    icon: Mail,
    title: "Three ways to write",
    body: "Generate a first draft with AI, compose visually with a block builder, or paste raw HTML. All three support merge tokens and a live preview.",
  },
  {
    tag: "Sending",
    icon: ShieldCheck,
    title: "Your own SMTP",
    body: "Connect multiple sending accounts with credentials encrypted at rest, then schedule, pause and throttle real sends from infrastructure you control.",
  },
];

const EMAIL_MODES = [
  {
    icon: Sparkles,
    title: "AI draft",
    badge: "Fastest start",
    preview: "Hi {{first_name}}, noticed {{company}} scaled...",
    body: "Describe the angle and the tone. AI produces a personalised first draft you can edit before anything is queued.",
  },
  {
    icon: LayoutGrid,
    title: "Visual builder",
    badge: "No-code blocks",
    preview: "[Header] → [Body Copy] → [CTA Button] → [Footer]",
    body: "Assemble the email from blocks — headings, text, buttons, dividers — with live preview and inline editing.",
  },
  {
    icon: Code2,
    title: "Raw HTML",
    badge: "Full control",
    preview: "<table><tr><td>{{company}}</td></tr></table>",
    body: "Paste markup for full control over a template you already maintain elsewhere.",
  },
];

const DELIVERY_GUARDS = [
  {
    icon: Gauge,
    title: "Daily send limits",
    body: "Per-account caps are enforced before a message enters the queue, so a misconfigured campaign cannot flood a domain.",
  },
  {
    icon: Gauge,
    title: "Inter-send delay",
    body: "A configurable gap between sends keeps delivery patterns human rather than bursty.",
  },
  {
    icon: Tags,
    title: "Suppression list",
    body: "Unsubscribes and hard bounces are re-checked at send time, not just at queue time, and auto-suppress the address going forward.",
  },
  {
    icon: BarChart3,
    title: "Per-contact tracking",
    body: "Every message carries an open pixel and a click redirect keyed to a tracking token, plus an unsubscribe footer.",
  },
];

const ANALYTICS_EVENTS = [
  { label: "Sent", tone: "neutral" },
  { label: "Delivered", tone: "success" },
  { label: "Opened", tone: "success" },
  { label: "Clicked", tone: "success" },
  { label: "Replied", tone: "success" },
  { label: "Bounced", tone: "danger" },
  { label: "Unsubscribed", tone: "danger" },
] as const;

export default function FeaturesPage() {
  return (
    <MarketingShell active="/features">
      <PageHero
        eyebrow="Features"
        title="Everything between the spreadsheet and the sent folder"
        description="Cosmora covers the full outbound loop: a curated lead database, AI matching and scoring, credit-gated contact access, email creation, real sending, and the analytics to prove it worked."
        image={{
          src: "/images/marketing/home-analytics-panel.jpg",
          alt: "Cosmora analytics and lead matching interface on a workstation display",
          badge: "Full outbound loop",
          caption: "ICP matching · 3 email modes · Your own SMTP",
        }}
      >
        <Link
          href="/register"
          className="inline-flex h-11 items-center justify-center gap-2 rounded-[var(--radius-button)] bg-[var(--brand)] px-5 text-[14px] font-medium text-[var(--brand-foreground)] shadow-[var(--shadow-xs)] transition-colors hover:bg-[color-mix(in_srgb,var(--brand)_88%,white)]"
        >
          Start matching leads
          <ArrowRight size={16} aria-hidden />
        </Link>
        <Link
          href="/pricing"
          className="inline-flex h-11 items-center justify-center rounded-[var(--radius-button)] border border-[var(--border)] bg-[var(--surface)] px-5 text-[14px] font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-hover)]"
        >
          See pricing
        </Link>
      </PageHero>

      {/* Quick-jump navigation bar */}
      <div className="border-b border-[var(--border)] bg-[var(--card)]">
        <nav
          aria-label="Feature sections"
          className="section-container flex items-center gap-2 overflow-x-auto py-3"
        >
          <span className="mr-2 shrink-0 text-[11px] font-semibold uppercase tracking-widest text-[var(--text-muted)]">
            Jump to
          </span>
          {QUICK_NAV.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="shrink-0 rounded-full border border-[var(--border)] bg-[var(--background)] px-3.5 py-1.5 text-[12px] font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--input)] hover:text-[var(--text-primary)]"
            >
              {item.label}
            </a>
          ))}
        </nav>
      </div>

      {/* Capability grid */}
      <section
        id="capabilities"
        className="border-b border-[var(--border)] bg-[var(--card)] section-padding"
      >
        <div className="section-container flex flex-col gap-12">
          <SectionHeading
            eyebrow="Capabilities"
            title="Built for reps who send real email"
            description="Each capability maps to a screen in the product, with the controls you would expect from a production sending tool."
          />

          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {CAPABILITIES.map((item) => (
              <li
                key={item.title}
                className="mkt-card-elevated group flex flex-col gap-4 bg-[var(--surface)] p-6"
              >
                <div className="flex items-center justify-between gap-3">
                  <span
                    aria-hidden
                    className="flex size-10 items-center justify-center rounded-[var(--radius-lg)] bg-[var(--muted)] text-[var(--text-primary)] transition-colors group-hover:bg-[var(--bg-2)] group-hover:text-[var(--text-neutral)]"
                  >
                    <item.icon size={18} />
                  </span>
                  <span className="rounded-full border border-[var(--border)] bg-[var(--muted)]/70 px-2.5 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
                    {item.tag}
                  </span>
                </div>
                <div className="flex flex-col gap-1.5">
                  <h3 className="text-[16px] font-semibold text-[var(--text-primary)]">
                    {item.title}
                  </h3>
                  <p className="para-text-sm text-[var(--text-secondary)]">
                    {item.body}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Matching, split with image + score breakdown */}
      <section id="matching" className="section-container section-padding">
        <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-14">
          <div className="flex flex-col gap-4">
            <MarketingImage
              src="/images/marketing/matching-analytics.jpg"
              alt="Analytics dashboard showing lead matching performance charts"
              ratio="4/3"
              priority
            />

            {/* Explainable Score Breakdown Preview */}
            <div className="rounded-[var(--radius-2xl)] border border-[var(--border)] bg-[var(--card)] p-5 shadow-[var(--shadow-sm)]">
              <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
                <span className="text-[12px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Explainable rubric
                </span>
                <span
                  data-numeric
                  className="rounded-full bg-[color-mix(in_srgb,var(--success)_14%,transparent)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--success)]"
                >
                  94 / 100 Match
                </span>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {[
                  { label: "Industry", pts: "+35" },
                  { label: "Headcount", pts: "+25" },
                  { label: "Tech Stack", pts: "+20" },
                  { label: "Exclusions", pts: "Passed" },
                ].map((metric) => (
                  <div
                    key={metric.label}
                    className="rounded-[var(--radius-md)] bg-[var(--muted)]/70 px-3 py-2"
                  >
                    <p className="text-[11px] text-[var(--text-muted)]">
                      {metric.label}
                    </p>
                    <p
                      data-numeric
                      className="mt-0.5 text-[13px] font-semibold text-[var(--text-primary)]"
                    >
                      {metric.pts}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-6">
            <SectionHeading
              eyebrow="Matching"
              title="Describe the customer. Get a ranked list."
              description="An ICP in Cosmora is not a static filter set — it is the thing you actually care about, written the way you would brief a colleague."
            />
            <ul className="flex flex-col gap-3.5">
              {[
                "Match on industry, geography, company size, revenue, job titles, technologies and keywords.",
                "Exclusions are applied inside the database query, so no caller can bypass them.",
                "Each result carries a score and the reasons behind it.",
                "Save leads to your own list and unlock contact details when you are ready.",
              ].map((line) => (
                <li key={line} className="flex items-start gap-3">
                  <span
                    aria-hidden
                    className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--success)_14%,transparent)] text-[var(--success)] [&>svg]:size-3"
                  >
                    <Check strokeWidth={2.5} />
                  </span>
                  <span className="para-text-sm text-[var(--text-secondary)]">
                    {line}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Email creation */}
      <section
        id="writing"
        className="border-y border-[var(--border)] bg-[var(--card)] section-padding"
      >
        <div className="section-container flex flex-col gap-12">
          <div className="grid items-center gap-12 lg:grid-cols-2">
            <div className="flex flex-col gap-5 lg:order-2">
              <SectionHeading
                eyebrow="Writing"
                title="Three ways to write the same email"
                description="Start from AI, build visually, or paste the markup you already trust. Merge tokens and live preview work the same in all three."
              />
              <div className="flex flex-wrap gap-2">
                {["{{first_name}}", "{{company}}", "{{job_title}}", "Live preview"].map(
                  (token) => (
                    <span
                      key={token}
                      className="rounded-md border border-[var(--border)] bg-[var(--muted)] px-2.5 py-1 font-mono text-[11px] text-[var(--text-secondary)]"
                    >
                      {token}
                    </span>
                  ),
                )}
              </div>
            </div>

            <MarketingImage
              src="/images/marketing/email-composing.jpg"
              alt="Laptop screen with an email being composed"
              ratio="4/3"
              className="lg:order-1"
            />
          </div>

          <ul className="grid gap-6 md:grid-cols-3">
            {EMAIL_MODES.map((mode) => (
              <li
                key={mode.title}
                className="mkt-card-elevated flex flex-col gap-4 bg-[var(--surface)] p-6"
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    aria-hidden
                    className="flex size-9 items-center justify-center rounded-[var(--radius-md)] bg-[var(--bg-2)] text-[var(--text-neutral)] [&>svg]:size-4"
                  >
                    <mode.icon />
                  </span>
                  <span className="rounded-full border border-[var(--border)] bg-[var(--muted)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
                    {mode.badge}
                  </span>
                </div>
                <div className="flex flex-col gap-1.5">
                  <h3 className="text-[16px] font-semibold text-[var(--text-primary)]">
                    {mode.title}
                  </h3>
                  <p className="para-text-sm text-[var(--text-secondary)]">
                    {mode.body}
                  </p>
                </div>
                <div className="mt-auto rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--muted)]/60 px-3 py-2 font-mono text-[11px] text-[var(--text-secondary)]">
                  {mode.preview}
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Delivery */}
      <section id="delivery" className="section-container section-padding">
        <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-14">
          <div className="flex flex-col gap-6">
            <SectionHeading
              eyebrow="Delivery"
              title="Sending that respects your domain"
              description="Cosmora never sends from a shared inbox. Your credentials, your limits, your reputation — with the guardrails that keep a campaign from going wrong."
            />
            <ul className="grid gap-4 sm:grid-cols-2">
              {DELIVERY_GUARDS.map((guard) => (
                <li
                  key={guard.title}
                  className="flex flex-col gap-2.5 rounded-[var(--radius-xl)] border border-[var(--border)] bg-[var(--card)] p-4"
                >
                  <span
                    aria-hidden
                    className="flex size-8 items-center justify-center rounded-[var(--radius-md)] bg-[var(--muted)] text-[var(--text-primary)] [&>svg]:size-4"
                  >
                    <guard.icon />
                  </span>
                  <h3 className="text-[14px] font-semibold text-[var(--text-primary)]">
                    {guard.title}
                  </h3>
                  <p className="text-[13px] leading-[1.5] text-[var(--text-secondary)]">
                    {guard.body}
                  </p>
                </li>
              ))}
            </ul>
          </div>

          <MarketingImage
            src="/images/marketing/campaign-results.jpg"
            alt="Two colleagues reviewing campaign results together"
            ratio="4/3"
          />
        </div>
      </section>

      {/* Analytics */}
      <section
        id="analytics"
        className="border-y border-[var(--border)] bg-[var(--card)] section-padding"
      >
        <div className="section-container">
          <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-14">
            <MarketingImage
              src="/images/marketing/analytics-monitors.jpg"
              alt="Business analytics charts on a monitor"
              ratio="4/3"
            />

            <div className="flex flex-col gap-6">
              <SectionHeading
                eyebrow="Analytics"
                title="Every event, per campaign and per contact"
                description="Opens and clicks are tracked per message, so you can tell which subject line and which sender actually earned a reply."
              />

              <ul className="flex flex-wrap gap-2.5">
                {ANALYTICS_EVENTS.map((event) => {
                  const dotColor =
                    event.tone === "success"
                      ? "bg-[var(--success)]"
                      : event.tone === "danger"
                        ? "bg-[var(--destructive)]"
                        : "bg-[var(--text-muted)]";

                  return (
                    <li
                      key={event.label}
                      className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3.5 py-1.5 text-[12px] font-medium text-[var(--text-primary)] shadow-[var(--shadow-xs)]"
                    >
                      <span
                        aria-hidden
                        className={`size-1.5 rounded-full ${dotColor}`}
                      />
                      {event.label}
                    </li>
                  );
                })}
              </ul>

              <p className="para-text-sm text-[var(--text-secondary)]">
                Hard bounces are auto-suppressed, and every admin action is
                written to an audit log you can review later.
              </p>
            </div>
          </div>
        </div>
      </section>

      <ClosingCta
        title="See it against your own data"
        description="Create an account, describe your ICP, and match it against the lead database in a few minutes. No sales call required."
        primary={{ href: "/register", label: "Create free account" }}
        secondary={{ href: "/pricing", label: "View pricing" }}
      />
    </MarketingShell>
  );
}
