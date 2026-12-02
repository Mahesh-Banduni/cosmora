import type { Metadata } from "next";
import Link from "next/link";
import { Target, Users, ShieldCheck, Zap, ArrowRight } from "lucide-react";
import { MarketingShell } from "@/app/components/marketing/MarketingShell";
import {
  PageHero,
  SectionHeading,
  MarketingImage,
} from "@/app/components/marketing/Marketing";

export const metadata: Metadata = {
  title: "About",
  description:
    "Cosmora exists because outbound should not require a shared inbox. Learn how we think about lead data, sending infrastructure and honest matching.",
};

const VALUES = [
  {
    icon: ShieldCheck,
    title: "Your infrastructure stays yours",
    body: "We never ask for a password we can send from. Credentials are encrypted at rest and used only against the account you connect.",
  },
  {
    icon: Target,
    title: "Honest matching",
    body: "Scores are explainable and exclusions are enforced in the query. A lead that should not surface cannot surface.",
  },
  {
    icon: Users,
    title: "Reps first",
    body: "Every screen is designed around the rep who has to hit a number, not the admin who has to approve a tool.",
  },
  {
    icon: Zap,
    title: "Boring where it counts",
    body: "Queueing, retries, suppression and rate limits are the parts nobody demos. We treat them as the product.",
  },
];

const TIMELINE = [
  {
    year: "Day one",
    title: "A spreadsheet and a shared inbox",
    body: "The problem that started it: buying a lead list, pasting it into a mail merge, and hoping the domain survived.",
  },
  {
    year: "V1",
    title: "Matching and sending, properly",
    body: "Admin-managed lead data, natural-language ICPs, scored matches, credit-gated contact access and real sending through user SMTP.",
  },
  {
    year: "Next",
    title: "Closer to the conversation",
    body: "Follow-up sequences, reply handling, and attribution that connects outreach to revenue rather than to opens.",
  },
];

const TEAM = [
  {
    name: "Product and engineering",
    body: "Design, build and ship the product end to end.",
  },
  {
    name: "Data operations",
    body: "Curate the lead database and keep it clean.",
  },
  {
    name: "Support",
    body: "Help reps get their sending setup working.",
  },
];

export default function AboutPage() {
  return (
    <MarketingShell active="/about">
      <PageHero
        eyebrow="About"
        title="Outbound should not need a shared inbox"
        description="Cosmora is a focused first release: a curated lead database, matching that explains itself, and email you send from your own SMTP. We would rather do a few things properly than claim everything."
        image={{
          src: "/images/marketing/home-modern-office.jpg",
          alt: "A bright modern workspace where the Cosmora team collaborates",
          badge: "Our boundary",
          caption: "We handle matching & writing · You keep sending",
        }}
      >
        <Link
          href="/features"
          className="inline-flex h-11 items-center justify-center gap-2 rounded-[var(--radius-button)] bg-[var(--brand)] px-5 text-[14px] font-medium text-[var(--brand-foreground)] shadow-[var(--shadow-xs)] transition-colors hover:bg-[color-mix(in_srgb,var(--brand)_88%,white)]"
        >
          Explore features
          <ArrowRight size={16} aria-hidden />
        </Link>
        <Link
          href="/contact"
          className="inline-flex h-11 items-center justify-center rounded-[var(--radius-button)] border border-[var(--border)] bg-[var(--surface)] px-5 text-[14px] font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-hover)]"
        >
          Get in touch
        </Link>
      </PageHero>

      {/* Story */}
      <section className="border-b border-[var(--border)] bg-[var(--card)] section-padding">
        <div className="section-container">
          <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-14">
            <div className="flex flex-col gap-6">
              <SectionHeading
                eyebrow="Why we built it"
                title="Lead tools got complicated. Sending got risky."
                description="Most of the category splits into two halves: a database tool that tells you who to contact, and a sending tool that asks for your credentials and starts delivering from somewhere you cannot see."
              />
              <div className="flex flex-col gap-4 text-[15px] leading-[1.65] text-[var(--text-secondary)]">
                <p>
                  The first half is fine. The second half is where teams lose
                  control — shared sending infrastructure, sudden throttling, and
                  no clear answer about what happened to a specific contact.
                </p>
                <p>
                  Cosmora joins the two but keeps the boundary firm: we help you
                  find and write the right email, and you keep the sending.
                </p>
              </div>

              <div className="grid gap-3 rounded-[var(--radius-xl)] border border-[var(--border)] bg-[var(--muted)]/60 p-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    Cosmora handles
                  </span>
                  <span className="text-[13px] font-medium text-[var(--text-primary)]">
                    ICP matching, scoring &amp; composer
                  </span>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    Stays yours
                  </span>
                  <span className="text-[13px] font-medium text-[var(--text-primary)]">
                    SMTP servers, limits &amp; reputation
                  </span>
                </div>
              </div>
            </div>

            <MarketingImage
              src="/images/marketing/team-collaboration.jpg"
              alt="A team collaborating around a table"
              ratio="4/3"
              priority
            />
          </div>
        </div>
      </section>

      {/* Values */}
      <section className="section-container section-padding">
        <div className="flex flex-col gap-12">
          <SectionHeading
            eyebrow="Principles"
            title="Four things we will not trade away"
            description="These are the constraints that shaped the product, stated plainly so you can hold us to them."
          />

          <ul className="grid gap-6 sm:grid-cols-2">
            {VALUES.map((value, index) => (
              <li
                key={value.title}
                className="mkt-card-elevated flex flex-col gap-4 p-6"
              >
                <div className="flex items-center justify-between gap-3">
                  <span
                    aria-hidden
                    className="flex size-10 items-center justify-center rounded-[var(--radius-lg)] bg-[var(--muted)] text-[var(--text-primary)] [&>svg]:size-[18px]"
                  >
                    <value.icon />
                  </span>
                  <span
                    data-numeric
                    className="font-mono text-[12px] font-semibold text-[var(--text-muted)]"
                  >
                    {String(index + 1).padStart(2, "0")}
                  </span>
                </div>
                <div className="flex flex-col gap-1.5">
                  <h3 className="text-[16px] font-semibold text-[var(--text-primary)]">
                    {value.title}
                  </h3>
                  <p className="para-text-sm text-[var(--text-secondary)]">
                    {value.body}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Journey */}
      <section className="border-y border-[var(--border)] bg-[var(--card)] section-padding">
        <div className="section-container">
          <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-14">
            <MarketingImage
              src="/images/marketing/planning-whiteboard.jpg"
              alt="A team reviewing a plan on a whiteboard"
              ratio="4/3"
            />

            <div className="flex flex-col gap-8">
              <SectionHeading
                eyebrow="Trajectory"
                title="Where this is going"
                description="V1 is deliberately narrow. These are the next pieces of the loop, in the order we intend to build them."
              />

              <ol className="flex flex-col">
                {TIMELINE.map((entry, index) => (
                  <li key={entry.year} className="flex gap-4">
                    <div className="flex flex-col items-center">
                      <span
                        aria-hidden
                        className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[var(--bg-2)] text-[11px] font-semibold text-[var(--text-neutral)]"
                      >
                        {index + 1}
                      </span>
                      {index < TIMELINE.length - 1 ? (
                        <span
                          aria-hidden
                          className="my-1.5 w-px flex-1 bg-[var(--border)]"
                        />
                      ) : null}
                    </div>
                    <div className="mb-5 flex flex-1 flex-col gap-1 rounded-[var(--radius-xl)] border border-[var(--border)] bg-[var(--background)] p-4">
                      <span className="text-[11px] font-semibold uppercase tracking-widest text-[var(--text-muted)]">
                        {entry.year}
                      </span>
                      <h3 className="text-[15px] font-semibold text-[var(--text-primary)]">
                        {entry.title}
                      </h3>
                      <p className="para-text-sm text-[var(--text-secondary)]">
                        {entry.body}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </section>

      {/* Team */}
      <section className="section-container section-padding">
        <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-14">
          <div className="flex flex-col gap-6">
            <SectionHeading
              eyebrow="Team"
              title="A small team, close to the work"
              description="We keep the team small and the feedback loop short. If something in the product does not help a rep send better email, it should not be there."
            />
            <ul className="flex flex-col gap-3">
              {TEAM.map((member) => (
                <li
                  key={member.name}
                  className="flex flex-col gap-1 rounded-[var(--radius-xl)] border border-[var(--border)] bg-[var(--card)] p-4 shadow-[var(--shadow-xs)]"
                >
                  <span className="text-[14px] font-semibold text-[var(--text-primary)]">
                    {member.name}
                  </span>
                  <span className="text-[13px] text-[var(--text-secondary)]">
                    {member.body}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <MarketingImage
            src="/images/marketing/office-colleagues.jpg"
            alt="Colleagues working together in a bright office"
            ratio="4/3"
          />
        </div>
      </section>

      {/* CTA */}
      <section className="border-t border-[var(--border)] bg-[var(--card)] section-padding">
        <div className="section-container">
          <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-14">
            <div className="flex flex-col gap-5">
              <h2 className="mkt-h2 max-w-[20ch]">
                Judge us on the leads you actually send to
              </h2>
              <p className="max-w-[52ch] text-[15px] leading-[1.6] text-[var(--text-secondary)]">
                Create an account, describe your ICP, and look at the results
                before you spend a single credit.
              </p>
              <div className="flex flex-wrap items-center gap-3.5 pt-1">
                <Link
                  href="/register"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-[var(--radius-button)] bg-[var(--brand)] px-5 text-[14px] font-medium text-[var(--brand-foreground)] shadow-[var(--shadow-xs)] transition-colors hover:bg-[color-mix(in_srgb,var(--brand)_88%,white)]"
                >
                  Start free
                  <ArrowRight size={15} aria-hidden />
                </Link>
                <Link
                  href="/contact"
                  className="inline-flex h-11 items-center justify-center rounded-[var(--radius-button)] border border-[var(--border)] bg-[var(--surface)] px-5 text-[14px] font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-hover)]"
                >
                  Contact us
                </Link>
              </div>
            </div>

            <MarketingImage
              src="/images/marketing/business-handshake.jpg"
              alt="Business team shaking hands after a meeting"
              ratio="16/9"
            />
          </div>
        </div>
      </section>
    </MarketingShell>
  );
}
