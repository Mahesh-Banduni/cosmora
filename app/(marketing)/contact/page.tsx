import type { Metadata } from "next";
import Link from "next/link";
import { Mail, MessageSquare, Building2, Clock, ArrowUpRight, ArrowRight } from "lucide-react";
import { MarketingShell } from "@/app/components/marketing/MarketingShell";
import { PageHero, MarketingImage } from "@/app/components/marketing/Marketing";

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Talk to the Cosmora team about lead data, sending setup, credits at volume or anything else — a real person answers.",
};

const REASONS = [
  {
    icon: MessageSquare,
    title: "Product support",
    tag: "Support",
    body: "Stuck on matching, SMTP setup, or a campaign that did not send. Include the campaign name if it is a sending issue.",
    email: "support@cosmora.dev",
  },
  {
    icon: Building2,
    title: "Sales and partnerships",
    tag: "Team & Volume",
    body: "Team plans, volume credits, or bringing your own database. Tell us roughly how many leads you work with.",
    email: "sales@cosmora.dev",
  },
  {
    icon: Mail,
    title: "Privacy and legal",
    tag: "Compliance",
    body: "Data requests, unsubscribe records, or questions about how lead data is handled.",
    email: "privacy@cosmora.dev",
  },
  {
    icon: Clock,
    title: "Everything else",
    tag: "General",
    body: "Bug reports, feature requests and feedback. We read all of it and most of it ships.",
    email: "hello@cosmora.dev",
  },
];

const EXPECTATIONS = [
  "We reply within one business day, usually the same day.",
  "We will ask for your account email if the question is about your workspace — never your password.",
  "We cannot recover contact details you have not unlocked, and we will not share what you have.",
];

export default function ContactPage() {
  return (
    <MarketingShell active="/contact">
      <PageHero
        eyebrow="Contact"
        title="Talk to a person, not a funnel"
        description="Pick the channel that fits. Everything reaches the same small team, and support questions get answered by someone who has actually used the product."
        image={{
          src: "/images/marketing/team-collaboration.jpg",
          alt: "Cosmora team members collaborating around a table",
          badge: "Real people",
          caption: "Replies within 1 business day · 09:00–18:00 UTC",
        }}
      >
        <a
          href="mailto:hello@cosmora.dev"
          className="inline-flex h-11 items-center justify-center gap-2 rounded-[var(--radius-button)] bg-[var(--brand)] px-5 text-[14px] font-medium text-[var(--brand-foreground)] shadow-[var(--shadow-xs)] transition-colors hover:bg-[color-mix(in_srgb,var(--brand)_88%,white)]"
        >
          Email hello@cosmora.dev
          <ArrowUpRight size={16} aria-hidden />
        </a>
        <Link
          href="/faq"
          className="inline-flex h-11 items-center justify-center rounded-[var(--radius-button)] border border-[var(--border)] bg-[var(--surface)] px-5 text-[14px] font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-hover)]"
        >
          Browse FAQ
        </Link>
      </PageHero>

      <section className="section-container section-padding">
        <div className="grid gap-12 lg:grid-cols-[1.35fr_1fr]">
          <div className="flex flex-col gap-6">
            <ul className="grid gap-5 sm:grid-cols-2">
              {REASONS.map((reason) => (
                <li
                  key={reason.title}
                  className="mkt-card-elevated flex flex-col gap-4 p-6"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      aria-hidden
                      className="flex size-10 items-center justify-center rounded-[var(--radius-lg)] bg-[var(--muted)] text-[var(--text-primary)] [&>svg]:size-[18px]"
                    >
                      <reason.icon />
                    </span>
                    <span className="rounded-full border border-[var(--border)] bg-[var(--muted)]/70 px-2.5 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
                      {reason.tag}
                    </span>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <h2 className="text-[16px] font-semibold text-[var(--text-primary)]">
                      {reason.title}
                    </h2>
                    <p className="para-text-sm text-[var(--text-secondary)]">
                      {reason.body}
                    </p>
                  </div>
                  <a
                    href={`mailto:${reason.email}`}
                    className="mt-auto inline-flex w-fit items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--muted)]/50 px-3 py-1.5 font-mono text-[12px] font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-2)] hover:text-[var(--text-neutral)]"
                  >
                    {reason.email}
                    <ArrowUpRight size={13} aria-hidden />
                  </a>
                </li>
              ))}
            </ul>

            <div className="rounded-[var(--radius-2xl)] border border-[var(--border)] bg-[var(--muted)]/60 p-6">
              <h2
                className="text-[16px] font-semibold text-[var(--text-primary)]"
                id="support"
              >
                What to expect
              </h2>
              <ul className="mt-3.5 flex flex-col gap-2.5">
                {EXPECTATIONS.map((line) => (
                  <li key={line} className="flex items-start gap-3">
                    <span
                      aria-hidden
                      className="mt-2 size-1.5 shrink-0 rounded-full bg-[var(--text-primary)]"
                    />
                    <span className="para-text-sm text-[var(--text-secondary)]">
                      {line}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 rounded-[var(--radius-2xl)] border border-[var(--border)] bg-[var(--card)] p-6 shadow-[var(--shadow-xs)]">
              <div className="flex max-w-[44ch] flex-col gap-1">
                <h2 className="text-[16px] font-semibold text-[var(--text-primary)]">
                  Looking for quick answers?
                </h2>
                <p className="para-text-sm text-[var(--text-secondary)]">
                  Many questions are answered faster in the FAQ — especially
                  around credits, matching rules and what happens when a send
                  fails.
                </p>
              </div>
              <Link
                href="/faq"
                className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-[var(--radius-button)] border border-[var(--border)] bg-[var(--surface)] px-4 text-[13px] font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-hover)]"
              >
                Read the FAQ
                <ArrowRight size={14} aria-hidden />
              </Link>
            </div>
          </div>

          <aside className="flex flex-col gap-6 lg:sticky lg:top-24 lg:self-start">
            <MarketingImage
              src="/images/marketing/office-conversation.jpg"
              alt="Colleagues talking at a desk in a bright office"
              ratio="4/3"
              priority
            />

            <div className="relative overflow-hidden rounded-[var(--radius-2xl)] bg-[var(--bg-2)] p-7 shadow-[var(--shadow-md)]">
              <div
                aria-hidden
                className="mkt-grid-pattern-dark pointer-events-none absolute inset-0 opacity-45"
              />
              <div className="relative">
                <h2 className="text-[16px] font-semibold text-[var(--text-neutral)]">
                  Company
                </h2>
                <dl className="mt-5 flex flex-col gap-4 border-t border-white/10 pt-4">
                  <div className="flex flex-col gap-0.5">
                    <dt
                      className="text-[11px] font-semibold uppercase tracking-widest"
                      style={{
                        color:
                          "color-mix(in srgb, var(--text-neutral) 58%, transparent)",
                      }}
                    >
                      Product
                    </dt>
                    <dd className="text-[14px] text-[var(--text-neutral)]">
                      Cosmora — AI lead matching and outbound campaigns
                    </dd>
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <dt
                      className="text-[11px] font-semibold uppercase tracking-widest"
                      style={{
                        color:
                          "color-mix(in srgb, var(--text-neutral) 58%, transparent)",
                      }}
                    >
                      Email
                    </dt>
                    <dd className="font-mono text-[13px] text-[var(--text-neutral)]">
                      hello@cosmora.dev
                    </dd>
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <dt
                      className="text-[11px] font-semibold uppercase tracking-widest"
                      style={{
                        color:
                          "color-mix(in srgb, var(--text-neutral) 58%, transparent)",
                      }}
                    >
                      Hours
                    </dt>
                    <dd className="text-[14px] text-[var(--text-neutral)]">
                      Monday to Friday, 09:00–18:00 UTC
                    </dd>
                  </div>
                </dl>
              </div>
            </div>
          </aside>
        </div>
      </section>
    </MarketingShell>
  );
}
