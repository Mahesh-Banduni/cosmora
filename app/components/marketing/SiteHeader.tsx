import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import Button from "@/app/components/ui/store/Button";
import { BrandMark } from "@/app/components/marketing/BrandMark";
import { MobileNav } from "@/app/components/marketing/MobileNav";

/** Primary navigation shared by every marketing page. */
const NAV_LINKS = [
  { href: "/features", label: "Features" },
  { href: "/pricing", label: "Pricing" },
  { href: "/about", label: "About" },
  { href: "/faq", label: "FAQ" },
  { href: "/contact", label: "Contact" },
] as const;

export async function SiteHeader({ active }: { active?: string }) {
  const user = await getCurrentUser();

  const ctaHref = user
    ? user.role === "ADMIN"
      ? "/admin"
      : "/dashboard"
    : "/register";
  const ctaLabel = user ? "Open workspace" : "Start free";

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[color-mix(in_srgb,var(--background)_88%,transparent)] backdrop-blur-md">
      <div className="section-container relative flex h-16 items-center justify-between gap-4">
        <Link
          href="/"
          aria-label="Cosmora home"
          className="flex items-center gap-2.5 transition-opacity hover:opacity-90"
        >
          <BrandMark size={32} />
          <span className="font-heading text-[17px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
            Cosmora
          </span>
        </Link>

        <nav
          aria-label="Main"
          className="hidden rounded-full border border-[var(--border)] bg-[color-mix(in_srgb,var(--muted)_65%,transparent)] p-1 md:block"
        >
          <ul className="flex items-center gap-0.5">
            {NAV_LINKS.map((link) => {
              const isActive = active === link.href;
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    aria-current={isActive ? "page" : undefined}
                    className={`inline-flex h-8 items-center rounded-full px-3.5 text-[13px] transition-all ${
                      isActive
                        ? "bg-[var(--card)] font-semibold text-[var(--text-primary)] shadow-[var(--shadow-xs)]"
                        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    {link.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="flex shrink-0 items-center gap-2.5">
          {user ? null : (
            <Link href="/login" className="hidden sm:block">
              <Button variant="ghost" size="md">
                Sign in
              </Button>
            </Link>
          )}
          <Link href={ctaHref} className="hidden sm:block">
            <Button
              variant="primary"
              size="md"
              icon={<ArrowRight size={14} />}
            >
              {ctaLabel}
            </Button>
          </Link>

          <MobileNav
            links={NAV_LINKS}
            active={active}
            isSignedIn={Boolean(user)}
            ctaHref={ctaHref}
            ctaLabel={ctaLabel}
          />
        </div>
      </div>
    </header>
  );
}
