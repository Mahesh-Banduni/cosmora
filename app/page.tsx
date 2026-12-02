import Link from "next/link";
import Image from "next/image";
import { getCurrentUser } from "@/lib/auth";
import Button from "@/app/components/ui/store/Button";
import {
  Database,
  Target,
  Mail,
  BarChart3,
  ShieldCheck,
  Sparkles,
  ArrowRight,
  Check,
  Quote,
  Lock,
  Unlock,
  Server,
  Clock,
  Ban,
} from "lucide-react";
import { SiteHeader } from "@/app/components/marketing/SiteHeader";
import { SiteFooter } from "@/app/components/marketing/SiteFooter";
import {
  MarketingImage,
  SectionHeading,
} from "@/app/components/marketing/Marketing";

const FEATURES = [
  {
    tag: "Database",
    icon: Database,
    title: "Admin lead database",
    body: "Companies and contacts managed centrally, imported from CSV or Excel with duplicate detection and validation.",
  },
  {
    tag: "AI Matching",
    icon: Sparkles,
    title: "Natural-language ICP",
    body: "Describe the customer you want in plain English. AI converts it into filters and scores every match.",
  },
  {
    tag: "Credits",
    icon: Target,
    title: "Credit-based unlocking",
    body: "Users see matching leads, then spend credits to reveal full contact details. Permissions are enforced server-side.",
  },
  {
    tag: "Composer",
    icon: Mail,
    title: "Three ways to write",
    body: "Generate with AI, compose visually with blocks, or paste raw HTML — with merge tokens and live preview.",
  },
  {
    tag: "Infrastructure",
    icon: ShieldCheck,
    title: "Your own SMTP",
    body: "Connect multiple accounts with encrypted credentials, then schedule, pause and throttle real sending.",
  },
  {
    tag: "Telemetry",
    icon: BarChart3,
    title: "Delivery analytics",
    body: "Track sent, delivered, bounced, opened, clicked, replied and unsubscribed — per campaign and per contact.",
  },
];

const STEPS = [
  {
    step: "Step 01",
    title: "Admin imports the database",
    body: "Upload a lead file or add companies by hand, then control which of them users may match against.",
  },
  {
    step: "Step 02",
    title: "User defines an ICP",
    body: "Industry, geography, company size, revenue, job titles, technologies, keywords and exclusions.",
  },
  {
    step: "Step 03",
    title: "AI matches and scores",
    body: "Every candidate is filtered, scored, and explained so a rep knows exactly why it surfaced.",
  },
  {
    step: "Step 04",
    title: "User unlocks and campaigns",
    body: "Spend credits to unlock contact details, write the email, and send it through their own SMTP.",
  },
];

const PROOF_POINTS = [
  {
    icon: Database,
    value: "1 database",
    label: "Curated by admins, matched by everyone",
  },
  {
    icon: Mail,
    value: "3 ways to write",
    label: "AI draft, visual blocks, or raw HTML",
  },
  {
    icon: Server,
    value: "0 shared inboxes",
    label: "Every send goes through your own SMTP",
  },
];

const TESTIMONIALS = [
  {
    quote:
      "We replaced a weekly list-buying ritual with an ICP we can edit in a sentence. The scored matches meant we stopped guessing which rows were worth opening.",
    name: "Priya Raman",
    role: "Head of Growth, B2B SaaS",
    avatar: "/images/marketing/avatar-1.jpg",
  },
  {
    quote:
      "Sending from our own SMTP was the deciding factor. Our deliverability recovered within the first week and the suppression list kept things clean.",
    name: "Daniel Okafor",
    role: "Sales Operations Lead",
    avatar: "/images/marketing/avatar-2.jpg",
  },
  {
    quote:
      "The explanations behind each score are what sold the team. Nobody has to take the matching on faith before spending a credit.",
    name: "Elena Fischer",
    role: "Founder, RevOps consultancy",
    avatar: "/images/marketing/avatar-3.jpg",
  },
];

const HERO_PREVIEW_LEADS = [
  {
    company: "Northstar Cloud",
    role: "VP of Sales · 140 employees",
    score: "96%",
    unlocked: true,
  },
  {
    company: "Verve Analytics",
    role: "Head of Revenue · 85 employees",
    score: "91%",
    unlocked: false,
  },
];

export default async function LandingPage() {
  const user = await getCurrentUser();

  const ctaHref = user
    ? user.role === "ADMIN"
      ? "/admin"
      : "/dashboard"
    : "/register";
  const ctaLabel = user ? "Open your workspace" : "Start matching leads";

  return (
    <div className="flex min-h-screen flex-col bg-[var(--background)]">
      <SiteHeader />

      <main className="flex flex-1 flex-col">
        {/* ============================================================
            Hero — Clear value prop + live product preview
            ============================================================ */}
        <section className="relative overflow-hidden">
          <div
            aria-hidden
            className="mkt-grid-pattern pointer-events-none absolute inset-0 -z-20 opacity-65"
            style={{
              maskImage:
                "radial-gradient(ellipse 85% 75% at 50% 25%, black 35%, transparent 100%)",
              WebkitMaskImage:
                "radial-gradient(ellipse 85% 75% at 50% 25%, black 35%, transparent 100%)",
            }}
          />
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[560px]"
            style={{
              background:
                "radial-gradient(64rem 32rem at 50% -12%, color-mix(in srgb, var(--secondary) 24%, transparent), transparent 72%)",
            }}
          />

          <div className="section-container py-14 sm:py-20 lg:py-24">
            <div className="grid items-center gap-12 lg:grid-cols-[1.05fr_1fr] lg:gap-14">
              {/* Left: Editorial Copy */}
              <div className="flex flex-col gap-6">
                <span className="inline-flex w-fit items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--card)] px-3.5 py-1.5 text-[12px] font-medium text-[var(--text-secondary)] shadow-[var(--shadow-xs)]">
                  <span
                    aria-hidden
                    className="size-2 rounded-full bg-[var(--success)] ring-2 ring-[color-mix(in_srgb,var(--success)_28%,transparent)]"
                  />
                  AI lead matching · outbound campaigns
                </span>

                <h1 className="mkt-display max-w-[15ch]">
                  From ideal customer profile to{" "}
                  <span className="relative inline-block">
                    <span className="relative z-10">inbox.</span>
                    <span
                      aria-hidden
                      className="absolute inset-x-0 bottom-1 -z-0 h-3 rounded-sm bg-[color-mix(in_srgb,var(--secondary)_75%,transparent)]"
                    />
                  </span>
                </h1>

                <p className="max-w-[52ch] text-[16px] leading-[1.6] text-[var(--text-secondary)] sm:text-[17px]">
                  Cosmora matches your ICP against a verified lead database,
                  scores every match with clear reasons, and sends personalised
                  outreach through your own SMTP — never a shared inbox.
                </p>

                <div className="flex flex-wrap items-center gap-3.5 pt-1">
                  <Link href={ctaHref}>
                    <Button
                      variant="primary"
                      size="lg"
                      icon={<ArrowRight size={16} />}
                    >
                      {ctaLabel}
                    </Button>
                  </Link>
                  <Link href="/features">
                    <Button variant="outline" size="lg">
                      Explore features
                    </Button>
                  </Link>
                </div>

                <ul className="flex flex-wrap items-center gap-x-6 gap-y-2.5 pt-1">
                  {[
                    "No credit card",
                    "Free starter plan",
                    "Send from your own SMTP",
                  ].map((point) => (
                    <li
                      key={point}
                      className="flex items-center gap-2 text-[13px] text-[var(--text-secondary)]"
                    >
                      <span
                        aria-hidden
                        className="flex size-4 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--success)_14%,transparent)] text-[var(--success)] [&>svg]:size-2.5"
                      >
                        <Check strokeWidth={2.5} />
                      </span>
                      {point}
                    </li>
                  ))}
                </ul>
              </div>

              {/* Right: Editorial Image + Live ICP Match Card */}
              <div className="relative pb-6 sm:pb-10">
                <MarketingImage
                  src="/images/marketing/home-hero-workspace.jpg"
                  alt="A sales team reviewing lead data and campaign results on screen"
                  ratio="5/4"
                  sizes="(max-width: 1024px) 100vw, 45vw"
                  priority
                />

                {/* Layered Product Preview Card */}
                <div className="mt-4 rounded-[var(--radius-2xl)] border border-[var(--border)] bg-[var(--card)] p-4 shadow-[var(--shadow-lg)] sm:absolute sm:-bottom-2 sm:left-4 sm:right-4 sm:mt-0 sm:p-5">
                  <div className="flex items-center justify-between gap-3 border-b border-[var(--border)] pb-3">
                    <div className="flex min-w-0 items-center gap-2">
                      <Sparkles
                        size={14}
                        className="shrink-0 text-[var(--text-primary)]"
                      />
                      <span className="truncate font-mono text-[12px] text-[var(--text-secondary)]">
                        B2B SaaS · 50–250 employees · VP Sales
                      </span>
                    </div>
                    <span className="shrink-0 rounded-full bg-[color-mix(in_srgb,var(--success)_14%,transparent)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--success)]">
                      248 matched
                    </span>
                  </div>

                  <ul className="mt-3 flex flex-col gap-2">
                    {HERO_PREVIEW_LEADS.map((lead) => (
                      <li
                        key={lead.company}
                        className="flex items-center justify-between gap-3 rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--muted)]/55 px-3 py-2"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-[13px] font-semibold text-[var(--text-primary)]">
                            {lead.company}
                          </p>
                          <p className="truncate text-[11px] text-[var(--text-muted)]">
                            {lead.role}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <span
                            data-numeric
                            className="rounded-md bg-[var(--card)] px-2 py-0.5 text-[11px] font-semibold text-[var(--text-primary)] ring-1 ring-[var(--border)]"
                          >
                            {lead.score} fit
                          </span>
                          {lead.unlocked ? (
                            <span className="inline-flex items-center gap-1 rounded-md bg-[var(--bg-2)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-neutral)]">
                              <Unlock size={10} />
                              Unlocked
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--card)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
                              <Lock size={10} />
                              1 credit
                            </span>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ============================================================
            Proof strip — Architectural 3-column summary
            ============================================================ */}
        <section className="border-y border-[var(--border)] bg-[var(--card)]">
          <div className="section-container">
            <dl className="grid divide-y divide-[var(--border)] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
              {PROOF_POINTS.map((point) => (
                <div
                  key={point.value}
                  className="flex items-start gap-3.5 py-6 sm:px-6 sm:first:pl-0 sm:last:pr-0"
                >
                  <span
                    aria-hidden
                    className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--muted)] text-[var(--text-primary)]"
                  >
                    <point.icon size={17} />
                  </span>
                  <div className="flex flex-col gap-0.5">
                    <dt className="text-[16px] font-semibold tracking-[-0.01em] text-[var(--text-primary)]">
                      {point.value}
                    </dt>
                    <dd className="text-[13px] text-[var(--text-secondary)]">
                      {point.label}
                    </dd>
                  </div>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* ============================================================
            Capabilities — 6-card structured grid
            ============================================================ */}
        <section className="section-padding">
          <div className="section-container flex flex-col gap-12">
            <div className="flex flex-col items-start justify-between gap-5 lg:flex-row lg:items-end">
              <SectionHeading
                eyebrow="Capabilities"
                title="Everything V1 covers"
                description="A focused first release: manage the database, match it with explainable scoring, and send real email from your own infrastructure."
              />
              <Link
                href="/features"
                className="inline-flex shrink-0 items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--card)] px-4 py-2 text-[13px] font-medium text-[var(--text-primary)] shadow-[var(--shadow-xs)] transition-colors hover:bg-[var(--surface-hover)]"
              >
                See all features
                <ArrowRight size={14} aria-hidden />
              </Link>
            </div>

            <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map((feature) => (
                <li
                  key={feature.title}
                  className="mkt-card-elevated group flex flex-col gap-4 p-6"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span
                      aria-hidden
                      className="flex size-10 items-center justify-center rounded-[var(--radius-lg)] bg-[var(--muted)] text-[var(--text-primary)] transition-colors group-hover:bg-[var(--bg-2)] group-hover:text-[var(--text-neutral)]"
                    >
                      <feature.icon size={19} />
                    </span>
                    <span className="rounded-full border border-[var(--border)] bg-[var(--muted)]/70 px-2.5 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
                      {feature.tag}
                    </span>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <h3 className="text-[16px] font-semibold tracking-[-0.01em] text-[var(--text-primary)]">
                      {feature.title}
                    </h3>
                    <p className="para-text-sm text-[var(--text-secondary)]">
                      {feature.body}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ============================================================
            How it works — Visual workflow + 4 connected steps
            ============================================================ */}
        <section className="border-y border-[var(--border)] bg-[var(--card)] section-padding">
          <div className="section-container">
            <div className="grid items-start gap-12 lg:grid-cols-[1fr_1.08fr] lg:gap-14">
              {/* Visual cluster */}
              <div className="flex flex-col gap-5 lg:sticky lg:top-24">
                <MarketingImage
                  src="/images/marketing/home-matching-flow.jpg"
                  alt="Colleagues walking through a lead matching workflow"
                  ratio="4/3"
                  sizes="(max-width: 1024px) 100vw, 45vw"
                />

                <div className="grid grid-cols-2 gap-4">
                  <MarketingImage
                    src="/images/marketing/home-analytics-panel.jpg"
                    alt="Analytics charts for an outreach campaign"
                    ratio="4/3"
                    sizes="(max-width: 1024px) 50vw, 22vw"
                  />
                  <MarketingImage
                    src="/images/marketing/home-team-working.jpg"
                    alt="Two teammates working at a laptop together"
                    ratio="4/3"
                    sizes="(max-width: 1024px) 50vw, 22vw"
                  />
                </div>
              </div>

              {/* Steps */}
              <div className="flex flex-col gap-8">
                <SectionHeading
                  eyebrow="How it works"
                  title="Four steps from a spreadsheet to a running campaign"
                  description="Nothing here needs a data engineer or a deliverability consultant."
                />

                <ol className="flex flex-col">
                  {STEPS.map((item, index) => (
                    <li key={item.step} className="flex gap-4">
                      <div className="flex flex-col items-center">
                        <span
                          aria-hidden
                          className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[var(--bg-2)] text-[12px] font-semibold text-[var(--text-neutral)] shadow-[var(--shadow-xs)]"
                        >
                          {index + 1}
                        </span>
                        {index < STEPS.length - 1 ? (
                          <span
                            aria-hidden
                            className="my-1.5 w-px flex-1 bg-[var(--border)]"
                          />
                        ) : null}
                      </div>
                      <div className="mb-6 flex flex-1 flex-col gap-1.5 rounded-[var(--radius-xl)] border border-[var(--border)] bg-[var(--background)] p-5">
                        <span className="text-[11px] font-semibold uppercase tracking-widest text-[var(--text-muted)]">
                          {item.step}
                        </span>
                        <h3 className="text-[16px] font-semibold text-[var(--text-primary)]">
                          {item.title}
                        </h3>
                        <p className="para-text-sm text-[var(--text-secondary)]">
                          {item.body}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </div>
        </section>

        {/* ============================================================
            Own SMTP — Infrastructure & Deliverability Guardrails
            ============================================================ */}
        <section className="section-padding">
          <div className="section-container">
            <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-14">
              {/* Visual: Image + Live SMTP Guardrails Card */}
              <div className="flex flex-col gap-4">
                <MarketingImage
                  src="/images/marketing/home-modern-office.jpg"
                  alt="A modern office where a sales team works"
                  ratio="16/10"
                  sizes="(max-width: 1024px) 100vw, 45vw"
                />

                <div className="rounded-[var(--radius-2xl)] border border-[var(--border)] bg-[var(--card)] p-5 shadow-[var(--shadow-sm)]">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
                    <div className="flex items-center gap-2">
                      <Server size={15} className="text-[var(--text-primary)]" />
                      <span className="font-mono text-[12px] font-medium text-[var(--text-primary)]">
                        outreach@yourcompany.com
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[color-mix(in_srgb,var(--success)_14%,transparent)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--success)]">
                      <ShieldCheck size={12} />
                      AES-256 Encrypted
                    </span>
                  </div>

                  <div className="mt-3.5 grid grid-cols-3 gap-3">
                    <div className="rounded-[var(--radius-lg)] bg-[var(--muted)]/60 p-3">
                      <span className="flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
                        <Server size={11} /> Daily cap
                      </span>
                      <p
                        data-numeric
                        className="mt-1 text-[15px] font-semibold text-[var(--text-primary)]"
                      >
                        120 / 200
                      </p>
                    </div>
                    <div className="rounded-[var(--radius-lg)] bg-[var(--muted)]/60 p-3">
                      <span className="flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
                        <Clock size={11} /> Send delay
                      </span>
                      <p
                        data-numeric
                        className="mt-1 text-[15px] font-semibold text-[var(--text-primary)]"
                      >
                        45s gap
                      </p>
                    </div>
                    <div className="rounded-[var(--radius-lg)] bg-[var(--muted)]/60 p-3">
                      <span className="flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
                        <Ban size={11} /> Suppression
                      </span>
                      <p className="mt-1 text-[15px] font-semibold text-[var(--success)]">
                        Send-time
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Copy */}
              <div className="flex flex-col gap-6">
                <SectionHeading
                  eyebrow="Your infrastructure"
                  title="Send from your own SMTP, not ours"
                  description="Shared sending infrastructure is where deliverability goes to die. Cosmora keeps your credentials encrypted at rest, your limits yours, and your reputation yours."
                />

                <ul className="flex flex-col gap-3.5">
                  {[
                    "Encrypted credentials, never exposed in the interface.",
                    "Daily send limits and inter-send delays enforced before queuing.",
                    "Transient failures retried; hard bounces auto-suppressed.",
                    "Suppression re-checked at send time, not just at queue time.",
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
                  href="/features"
                  className="inline-flex w-fit items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--card)] px-4 py-2 text-[13px] font-medium text-[var(--text-primary)] shadow-[var(--shadow-xs)] transition-colors hover:bg-[var(--surface-hover)]"
                >
                  How delivery works
                  <ArrowRight size={14} aria-hidden />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* ============================================================
            Testimonials
            ============================================================ */}
        <section className="border-y border-[var(--border)] bg-[var(--card)] section-padding">
          <div className="section-container flex flex-col gap-12">
            <SectionHeading
              eyebrow="Teams"
              title="What reps say after the first campaign"
              description="Built for revenue teams that care about match quality and domain reputation."
              align="center"
            />

            <ul className="grid gap-6 md:grid-cols-3">
              {TESTIMONIALS.map((item) => (
                <li
                  key={item.name}
                  className="mkt-card-elevated flex flex-col gap-5 bg-[var(--surface)] p-6"
                >
                  <span
                    aria-hidden
                    className="flex size-9 items-center justify-center rounded-[var(--radius-md)] bg-[var(--muted)] text-[var(--text-primary)] [&>svg]:size-4"
                  >
                    <Quote />
                  </span>

                  <p className="text-[14px] leading-[1.65] text-[var(--text-secondary)]">
                    &ldquo;{item.quote}&rdquo;
                  </p>

                  <div className="mt-auto flex items-center gap-3 border-t border-[var(--border)] pt-4">
                    <span className="relative size-10 shrink-0 overflow-hidden rounded-full bg-[var(--muted)] ring-1 ring-[var(--border)]">
                      <Image
                        src={item.avatar}
                        alt=""
                        fill
                        sizes="40px"
                        className="object-cover"
                      />
                    </span>
                    <span className="flex min-w-0 flex-col">
                      <span className="text-[13px] font-semibold text-[var(--text-primary)]">
                        {item.name}
                      </span>
                      <span className="text-[12px] text-[var(--text-muted)]">
                        {item.role}
                      </span>
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ============================================================
            Closing CTA
            ============================================================ */}
        <section className="section-padding">
          <div className="section-container">
            <div className="relative overflow-hidden rounded-[var(--radius-3xl)] bg-[var(--bg-2)] shadow-[var(--shadow-lg)]">
              <div
                aria-hidden
                className="absolute inset-0"
                style={{
                  backgroundImage: "url(/images/marketing/home-cta-band.jpg)",
                  backgroundSize: "cover",
                  backgroundPosition: "center",
                  opacity: 0.18,
                }}
              />
              <div
                aria-hidden
                className="mkt-grid-pattern-dark absolute inset-0 opacity-50"
              />
              <div
                aria-hidden
                className="absolute inset-0"
                style={{
                  background:
                    "linear-gradient(180deg, color-mix(in srgb, var(--bg-2) 68%, transparent) 0%, var(--bg-2) 82%)",
                }}
              />

              <div className="relative flex flex-col items-center gap-6 px-6 py-14 text-center sm:px-12 sm:py-20">
                <h2 className="mkt-h2 max-w-[22ch] text-[var(--text-neutral)]">
                  Ready to build your pipeline?
                </h2>
                <p
                  className="max-w-[54ch] text-[15px] leading-[1.6] sm:text-[16px]"
                  style={{
                    color:
                      "color-mix(in srgb, var(--text-neutral) 76%, transparent)",
                  }}
                >
                  Create an account to describe your ICP and start matching
                  against the lead database. Administrators can import leads and
                  manage users from the admin console.
                </p>

                <div className="flex flex-wrap items-center justify-center gap-3.5">
                  <Link href={ctaHref}>
                    <Button
                      variant="secondary"
                      size="lg"
                      icon={<ArrowRight size={16} />}
                    >
                      {ctaLabel}
                    </Button>
                  </Link>
                  <Link
                    href="/pricing"
                    className="inline-flex h-11 items-center justify-center rounded-[var(--radius-button)] border px-5 text-[14px] font-medium transition-colors hover:bg-white/10"
                    style={{
                      borderColor:
                        "color-mix(in srgb, var(--text-neutral) 30%, transparent)",
                      color: "var(--text-neutral)",
                    }}
                  >
                    View pricing
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
