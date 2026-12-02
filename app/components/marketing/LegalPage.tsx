import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { MarketingShell } from "@/app/components/marketing/MarketingShell";
import { PageHero } from "@/app/components/marketing/Marketing";

const LEGAL_LINKS = [
  { href: "/legal/terms", label: "Terms of Service" },
  { href: "/legal/privacy", label: "Privacy Policy" },
] as const;

/**
 * Shared chrome for the legal documents. A document TOC is rendered beside the
 * clauses so long policies stay navigable.
 */
export function LegalPage({
  title,
  description,
  updated,
  active,
  sections,
}: {
  title: string;
  description: string;
  updated: string;
  active: string;
  sections: { id: string; title: string; body: ReactNode }[];
}) {
  return (
    <MarketingShell active={active}>
      <PageHero
        eyebrow="Legal"
        title={title}
        description={description}
        image={{
          src: "/images/marketing/handshake-agreement.jpg",
          alt: "Two people shaking hands on clear and fair terms",
          badge: "Plain language",
          caption: `Last updated ${updated} · Clear data controls`,
        }}
      />

      <section className="section-container section-padding">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border)] pb-5">
          <span className="rounded-full border border-[var(--border)] bg-[var(--muted)] px-3 py-1 text-[12px] font-medium text-[var(--text-secondary)]">
            Last updated {updated}
          </span>
          <nav aria-label="Legal" className="flex items-center gap-2">
            {LEGAL_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active === link.href ? "page" : undefined}
                className={`rounded-full px-3.5 py-1.5 text-[13px] transition-colors ${
                  active === link.href
                    ? "bg-[var(--bg-2)] font-medium text-[var(--text-neutral)]"
                    : "text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]"
                }`}
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="mt-10 grid gap-12 lg:grid-cols-[240px_1fr]">
          <nav
            aria-label="On this page"
            className="rounded-[var(--radius-xl)] border border-[var(--border)] bg-[var(--card)] p-4 lg:sticky lg:top-24 lg:self-start"
          >
            <h2 className="text-[11px] font-semibold uppercase tracking-widest text-[var(--text-muted)]">
              On this page
            </h2>
            <ul className="mt-3 flex flex-col gap-2">
              {sections.map((section, index) => (
                <li key={section.id}>
                  <a
                    href={`#${section.id}`}
                    className="flex items-baseline gap-2 rounded-[var(--radius-md)] px-2 py-1 text-[13px] text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]"
                  >
                    <span className="font-mono text-[11px] text-[var(--text-muted)]">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span>{section.title}</span>
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="flex max-w-[74ch] flex-col gap-10">
            {sections.map((section, index) => (
              <article
                key={section.id}
                id={section.id}
                className="scroll-mt-24 flex flex-col gap-3 border-b border-[var(--border)] pb-8 last:border-0 last:pb-0"
              >
                <h2 className="flex items-baseline gap-3 text-[19px] font-semibold text-[var(--text-primary)]">
                  <span className="font-mono text-[13px] font-medium text-[var(--text-muted)]">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  {section.title}
                </h2>
                <div className="flex flex-col gap-3 text-[15px] leading-[1.65] text-[var(--text-secondary)]">
                  {section.body}
                </div>
              </article>
            ))}

            <div className="flex flex-wrap items-center justify-between gap-4 rounded-[var(--radius-2xl)] border border-[var(--border)] bg-[var(--muted)]/60 p-6">
              <div className="flex flex-col gap-1">
                <h2 className="text-[16px] font-semibold text-[var(--text-primary)]">
                  Questions about this document?
                </h2>
                <p className="para-text-sm text-[var(--text-secondary)]">
                  Contact us and we will explain it in plain language.
                </p>
              </div>
              <Link
                href="/contact"
                className="inline-flex h-10 items-center justify-center gap-2 rounded-[var(--radius-button)] bg-[var(--brand)] px-4 text-[13px] font-medium text-[var(--brand-foreground)] transition-colors hover:bg-[color-mix(in_srgb,var(--brand)_88%,white)]"
              >
                Contact us
                <ArrowRight size={14} aria-hidden />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </MarketingShell>
  );
}
