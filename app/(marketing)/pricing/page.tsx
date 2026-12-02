import type { Metadata } from "next";
import Link from "next/link";
import { Check, Minus, ArrowRight, Sparkles } from "lucide-react";
import { MarketingShell } from "@/app/components/marketing/MarketingShell";
import {
  PageHero,
  SectionHeading,
  MarketingImage,
  ClosingCta,
} from "@/app/components/marketing/Marketing";

export const metadata: Metadata = {
  title: "Pricing",
  description:
    "Cosmora pricing — a free plan to get started, credit packs for unlocking leads, and a team plan with shared SMTP and compliance controls.",
};

type Plan = {
  name: string;
  tagline: string;
  price: string;
  period: string;
  featured?: boolean;
  cta: { href: string; label: string };
  features: string[];
};

const PLANS: Plan[] = [
  {
    name: "Starter",
    tagline: "For one rep validating a segment.",
    price: "$0",
    period: "forever",
    cta: { href: "/register", label: "Create free account" },
    features: [
      "1 active ICP",
      "25 saved leads",
      "1 connected SMTP account",
      "AI email drafts",
      "Basic delivery analytics",
      "Community support",
    ],
  },
  {
    name: "Growth",
    tagline: "For reps running live outbound.",
    price: "$49",
    period: "per seat / month",
    featured: true,
    cta: { href: "/register", label: "Start with Growth" },
    features: [
      "Unlimited ICPs",
      "Unlimited saved leads",
      "5 connected SMTP accounts",
      "Full email builder and raw HTML",
      "Advanced analytics and per-contact tracking",
      "Priority support",
    ],
  },
  {
    name: "Team",
    tagline: "For teams sharing a sending setup.",
    price: "Custom",
    period: "annual agreement",
    cta: { href: "/contact", label: "Talk to us" },
    features: [
      "Everything in Growth",
      "Unlimited SMTP accounts",
      "Shared suppression list",
      "Admin compliance controls",
      "Audit log access",
      "Onboarding and migration help",
    ],
  },
];

const CREDIT_PACKS = [
  {
    name: "Starter pack",
    credits: "100 credits",
    price: "$19",
    rate: "$0.19 / credit",
  },
  {
    name: "Growth pack",
    credits: "500 credits",
    price: "$79",
    rate: "$0.16 / credit",
    badge: "Popular",
  },
  {
    name: "Scale pack",
    credits: "2,500 credits",
    price: "$299",
    rate: "$0.12 / credit",
  },
];

const COMPARISON: {
  feature: string;
  starter: boolean;
  growth: boolean;
  team: boolean;
}[] = [
  { feature: "Active ICPs", starter: true, growth: true, team: true },
  { feature: "Saved leads", starter: false, growth: true, team: true },
  { feature: "Connected SMTP accounts", starter: false, growth: true, team: true },
  { feature: "AI email drafts", starter: true, growth: true, team: true },
  { feature: "Visual email builder", starter: false, growth: true, team: true },
  { feature: "Raw HTML import", starter: false, growth: true, team: true },
  { feature: "Per-contact open and click tracking", starter: false, growth: true, team: true },
  { feature: "Shared suppression list", starter: false, growth: false, team: true },
  { feature: "Admin compliance controls", starter: false, growth: false, team: true },
  { feature: "Audit log", starter: false, growth: false, team: true },
];

function Cell({ on }: { on: boolean }) {
  return on ? (
    <span className="inline-flex size-6 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--success)_14%,transparent)] text-[var(--success)]">
      <Check size={14} strokeWidth={2.5} aria-label="Included" />
    </span>
  ) : (
    <span className="inline-flex size-6 items-center justify-center rounded-full bg-[var(--muted)] text-[var(--text-muted)]">
      <Minus size={14} aria-label="Not included" />
    </span>
  );
}

export default function PricingPage() {
  return (
    <MarketingShell active="/pricing">
      <PageHero
        eyebrow="Pricing"
        title="Credits for leads, seats for people"
        description="Cosmora is free to start. Pay for credits when you want to unlock contact details, and add seats as more people start sending."
        image={{
          src: "/images/marketing/home-team-working.jpg",
          alt: "Two teammates reviewing lead segments and campaign budgets together",
          badge: "Transparent pricing",
          caption: "Unlimited free matching · Pay only to unlock",
        }}
      >
        <Link
          href="/register"
          className="inline-flex h-11 items-center justify-center gap-2 rounded-[var(--radius-button)] bg-[var(--brand)] px-5 text-[14px] font-medium text-[var(--brand-foreground)] shadow-[var(--shadow-xs)] transition-colors hover:bg-[color-mix(in_srgb,var(--brand)_88%,white)]"
        >
          Create free account
          <ArrowRight size={16} aria-hidden />
        </Link>
        <Link
          href="/contact"
          className="inline-flex h-11 items-center justify-center rounded-[var(--radius-button)] border border-[var(--border)] bg-[var(--surface)] px-5 text-[14px] font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-hover)]"
        >
          Talk to sales
        </Link>
      </PageHero>

      {/* Plans */}
      <section className="section-container section-padding">
        <div className="grid items-stretch gap-6 lg:grid-cols-3">
          {PLANS.map((plan) => (
            <div
              key={plan.name}
              className={`relative flex flex-col gap-6 rounded-[var(--radius-2xl)] border p-7 transition-shadow ${
                plan.featured
                  ? "border-[var(--brand)] bg-[var(--card)] shadow-[var(--shadow-lg)] ring-1 ring-[var(--brand)]"
                  : "border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-xs)]"
              }`}
            >
              {plan.featured ? (
                <div
                  aria-hidden
                  className="absolute inset-x-0 top-0 h-1 rounded-t-[var(--radius-2xl)] bg-[var(--secondary)]"
                />
              ) : null}

              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-[19px] font-semibold text-[var(--text-primary)]">
                    {plan.name}
                  </h2>
                  {plan.featured ? (
                    <span className="rounded-full bg-[var(--secondary)] px-3 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--secondary-foreground)]">
                      Most popular
                    </span>
                  ) : null}
                </div>
                <p className="para-text-sm text-[var(--text-secondary)]">
                  {plan.tagline}
                </p>
              </div>

              <div className="flex items-baseline gap-2">
                <span
                  data-numeric
                  className="text-[42px] font-bold leading-none tracking-[-0.03em] text-[var(--text-primary)]"
                >
                  {plan.price}
                </span>
                <span className="text-[13px] text-[var(--text-muted)]">
                  {plan.period}
                </span>
              </div>

              <Link
                href={plan.cta.href}
                className={`inline-flex h-11 w-full items-center justify-center gap-2 rounded-[var(--radius-button)] text-[14px] font-medium transition-colors ${
                  plan.featured
                    ? "bg-[var(--brand)] text-[var(--brand-foreground)] shadow-[var(--shadow-xs)] hover:bg-[color-mix(in_srgb,var(--brand)_88%,white)]"
                    : "border border-[var(--border)] bg-[var(--surface)] text-[var(--text-primary)] hover:bg-[var(--surface-hover)]"
                }`}
              >
                {plan.cta.label}
                <ArrowRight size={14} aria-hidden />
              </Link>

              <ul className="flex flex-col gap-3 border-t border-[var(--border)] pt-6">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-3">
                    <span
                      aria-hidden
                      className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--success)_14%,transparent)] text-[var(--success)] [&>svg]:size-3"
                    >
                      <Check strokeWidth={2.5} />
                    </span>
                    <span className="para-text-sm text-[var(--text-secondary)]">
                      {feature}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <p className="para-text-xs mt-6 text-center text-[var(--text-muted)]">
          Prices are in USD and exclude applicable taxes. Annual billing is
          available on Growth and Team.
        </p>
      </section>

      {/* Credits */}
      <section className="border-y border-[var(--border)] bg-[var(--card)] section-padding">
        <div className="section-container flex flex-col gap-12">
          <div className="grid items-center gap-10 lg:grid-cols-2">
            <SectionHeading
              eyebrow="Credits"
              title="Credits unlock contact details"
              description="Matching is always free, so you can qualify a whole segment before spending anything. A credit is only spent when you reveal a lead's contact details, and every transaction is recorded in your ledger."
            />

            <MarketingImage
              src="/images/marketing/credits-planning.jpg"
              alt="Business planning with budget notes and documents"
              ratio="16/10"
            />
          </div>

          <ul className="grid gap-6 md:grid-cols-3">
            {CREDIT_PACKS.map((pack) => (
              <li
                key={pack.name}
                className={`mkt-card-elevated flex flex-col gap-4 bg-[var(--surface)] p-6 ${
                  pack.badge ? "border-[var(--brand)] ring-1 ring-[var(--brand)]" : ""
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-[16px] font-semibold text-[var(--text-primary)]">
                    {pack.name}
                  </h3>
                  {pack.badge ? (
                    <span className="rounded-full bg-[var(--secondary)] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--secondary-foreground)]">
                      {pack.badge}
                    </span>
                  ) : null}
                </div>

                <div className="flex items-baseline justify-between gap-2">
                  <span
                    data-numeric
                    className="text-[32px] font-bold leading-none tracking-[-0.02em] text-[var(--text-primary)]"
                  >
                    {pack.price}
                  </span>
                  <span className="rounded-md bg-[var(--muted)] px-2 py-1 font-mono text-[11px] font-medium text-[var(--text-secondary)]">
                    {pack.rate}
                  </span>
                </div>

                <div className="flex flex-col gap-1 border-t border-[var(--border)] pt-3.5">
                  <span className="text-[14px] font-medium text-[var(--text-primary)]">
                    {pack.credits}
                  </span>
                  <span className="text-[12px] text-[var(--text-muted)]">
                    One-time purchase — credits never expire
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Comparison */}
      <section className="section-container section-padding">
        <div className="flex flex-col gap-10">
          <SectionHeading
            eyebrow="Compare"
            title="What is included in each plan"
            description="The short version. Anything not listed here is the same product and the same behaviour across plans."
          />

          <div className="overflow-x-auto rounded-[var(--radius-2xl)] border border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-xs)]">
            <table className="w-full min-w-[640px] border-collapse text-left">
              <thead>
                <tr className="border-b border-[var(--border)] bg-[var(--muted)]/60">
                  <th
                    scope="col"
                    className="px-6 py-4 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]"
                  >
                    Feature
                  </th>
                  <th
                    scope="col"
                    className="px-6 py-4 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]"
                  >
                    Starter
                  </th>
                  <th
                    scope="col"
                    className="px-6 py-4 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-primary)]"
                  >
                    Growth
                  </th>
                  <th
                    scope="col"
                    className="px-6 py-4 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]"
                  >
                    Team
                  </th>
                </tr>
              </thead>
              <tbody>
                {COMPARISON.map((row) => (
                  <tr
                    key={row.feature}
                    className="border-b border-[var(--border)] transition-colors last:border-0 hover:bg-[var(--surface-hover)]"
                  >
                    <th
                      scope="row"
                      className="px-6 py-3.5 text-[14px] font-medium text-[var(--text-primary)]"
                    >
                      {row.feature}
                    </th>
                    <td className="px-6 py-3.5">
                      <Cell on={row.starter} />
                    </td>
                    <td className="px-6 py-3.5">
                      <Cell on={row.growth} />
                    </td>
                    <td className="px-6 py-3.5">
                      <Cell on={row.team} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 rounded-[var(--radius-2xl)] border border-[var(--border)] bg-[var(--muted)] px-6 py-4">
            <div className="flex items-center gap-3">
              <Sparkles
                size={18}
                aria-hidden
                className="shrink-0 text-[var(--text-primary)]"
              />
              <p className="para-text-sm text-[var(--text-secondary)]">
                Need credits at volume, or an on-premise deployment?
              </p>
            </div>
            <Link
              href="/contact"
              className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[var(--text-primary)] underline underline-offset-4"
            >
              Talk to us
              <ArrowRight size={14} aria-hidden />
            </Link>
          </div>
        </div>
      </section>

      {/* Guarantee */}
      <section className="border-t border-[var(--border)] bg-[var(--card)] section-padding">
        <div className="section-container">
          <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-14">
            <MarketingImage
              src="/images/marketing/handshake-agreement.jpg"
              alt="Two people shaking hands in agreement"
              ratio="4/3"
            />

            <div className="flex flex-col gap-6">
              <SectionHeading
                eyebrow="Fair use"
                title="Your credits, your sending reputation"
                description="We do not resell your contact data, we do not send on your behalf from shared infrastructure, and we do not lock you out of the leads you have paid to unlock."
              />
              <ul className="flex flex-col gap-3.5">
                {[
                  "Credits are spent only when you choose to unlock a lead.",
                  "Matching and scoring are never rate-limited by credits.",
                  "Changing plan never removes data you have already unlocked.",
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
              <Link
                href="/register"
                className="inline-flex w-fit items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-[13px] font-medium text-[var(--text-primary)] shadow-[var(--shadow-xs)] transition-colors hover:bg-[var(--surface-hover)]"
              >
                Start free, upgrade later
                <ArrowRight size={14} aria-hidden />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <ClosingCta
        title="Start on the free plan"
        description="Match a segment, see the quality of the results, and only then decide whether to spend credits."
        primary={{ href: "/register", label: "Create free account" }}
        secondary={{ href: "/faq", label: "Read the FAQ" }}
      />
    </MarketingShell>
  );
}
