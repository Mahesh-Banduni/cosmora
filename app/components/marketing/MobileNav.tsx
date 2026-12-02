"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Menu, X, ArrowRight } from "lucide-react";

export type NavLinkItem = {
  readonly href: string;
  readonly label: string;
};

/**
 * Responsive mobile navigation drawer for the public marketing header.
 */
export function MobileNav({
  links,
  active,
  isSignedIn,
  ctaHref,
  ctaLabel,
}: {
  links: readonly NavLinkItem[];
  active?: string;
  isSignedIn: boolean;
  ctaHref: string;
  ctaLabel: string;
}) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <div className="md:hidden">
      <button
        type="button"
        aria-label={open ? "Close navigation menu" : "Open navigation menu"}
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex size-9 items-center justify-center rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-hover)]"
      >
        {open ? <X size={18} /> : <Menu size={18} />}
      </button>

      {open ? (
        <div className="absolute inset-x-0 top-full z-40 border-b border-[var(--border)] bg-[var(--background)] shadow-[var(--shadow-lg)]">
          <nav aria-label="Mobile navigation" className="section-container py-5">
            <ul className="flex flex-col gap-1">
              {links.map((link) => {
                const isActive = active === link.href;
                return (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      onClick={() => setOpen(false)}
                      aria-current={isActive ? "page" : undefined}
                      className={`flex h-11 items-center justify-between rounded-[var(--radius-md)] px-3.5 text-[15px] transition-colors ${
                        isActive
                          ? "bg-[var(--muted)] font-semibold text-[var(--text-primary)]"
                          : "text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      <span>{link.label}</span>
                      <ArrowRight size={14} className="text-[var(--text-muted)]" />
                    </Link>
                  </li>
                );
              })}
            </ul>

            <div className="mt-4 flex flex-col gap-2.5 border-t border-[var(--border)] pt-4">
              {!isSignedIn ? (
                <Link
                  href="/login"
                  onClick={() => setOpen(false)}
                  className="inline-flex h-10 w-full items-center justify-center rounded-[var(--radius-button)] border border-[var(--border)] bg-[var(--surface)] text-[14px] font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-hover)]"
                >
                  Sign in
                </Link>
              ) : null}
              <Link
                href={ctaHref}
                onClick={() => setOpen(false)}
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-[var(--radius-button)] bg-[var(--brand)] text-[14px] font-medium text-[var(--brand-foreground)] transition-colors hover:bg-[color-mix(in_srgb,var(--brand)_88%,white)]"
              >
                {ctaLabel}
                <ArrowRight size={15} />
              </Link>
            </div>
          </nav>
        </div>
      ) : null}
    </div>
  );
}
