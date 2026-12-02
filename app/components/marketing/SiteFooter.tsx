import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { BrandMark } from "@/app/components/marketing/BrandMark";

const FOOTER_SECTIONS = [
  {
    title: "Product",
    links: [
      { href: "/features", label: "Features" },
      { href: "/pricing", label: "Pricing" },
      { href: "/about", label: "About" },
    ],
  },
  {
    title: "Resources",
    links: [
      { href: "/faq", label: "FAQ" },
      { href: "/contact", label: "Contact" },
      { href: "/contact#support", label: "Support" },
    ],
  },
  {
    title: "Legal",
    links: [
      { href: "/legal/terms", label: "Terms of Service" },
      { href: "/legal/privacy", label: "Privacy Policy" },
    ],
  },
] as const;

export function SiteFooter() {
  return (
    <footer className="border-t border-[var(--border)] bg-[var(--card)]">
      <div className="section-container flex flex-col gap-10 py-12 lg:py-16">
        <div className="grid gap-10 md:grid-cols-[1.5fr_repeat(3,minmax(0,1fr))]">
          <div className="flex max-w-[36ch] flex-col gap-4">
            <Link href="/" className="flex w-fit items-center gap-2.5">
              <BrandMark size={32} />
              <span className="font-heading text-[17px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
                Cosmora
              </span>
            </Link>
            <p className="para-text-sm text-[var(--text-secondary)]">
              AI lead matching and outbound campaigns, sent directly from your
              own SMTP infrastructure.
            </p>
            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--muted)] px-3 py-1.5 text-[12px] font-medium text-[var(--text-secondary)]">
              <ShieldCheck size={14} className="text-[var(--success)]" />
              <span>Encrypted SMTP · Server-side exclusions</span>
            </div>
          </div>

          {FOOTER_SECTIONS.map((section) => (
            <nav key={section.title} aria-label={section.title}>
              <h3 className="text-[12px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                {section.title}
              </h3>
              <ul className="mt-4 flex flex-col gap-2.5">
                {section.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="para-text-sm text-[var(--text-secondary)] underline-offset-4 transition-colors hover:text-[var(--text-primary)] hover:underline"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border)] pt-6">
          <span className="para-text-xs text-[var(--text-muted)]">
            &copy; {new Date().getFullYear()} Cosmora. All rights reserved.
          </span>
          <span className="para-text-xs text-[var(--text-muted)]">
            Built for teams who send real email.
          </span>
        </div>
      </div>
    </footer>
  );
}
