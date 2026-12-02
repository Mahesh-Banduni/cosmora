import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

/**
 * Full-width page banner with subtle architectural dot-grid and radial wash.
 * When `image` is provided, renders a 2-column editorial split hero with a
 * framed visual and optional floating context card.
 */
export function PageHero({
  eyebrow,
  title,
  description,
  align = "center",
  image,
  children,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  align?: "center" | "left";
  image?: {
    src: string;
    alt: string;
    badge?: string;
    caption?: string;
  };
  children?: ReactNode;
}) {
  const hasImage = Boolean(image);
  const centered = !hasImage && align === "center";

  return (
    <section className="relative overflow-hidden border-b border-[var(--border)]">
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
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[420px]"
        style={{
          background:
            "radial-gradient(56rem 24rem at 50% -15%, color-mix(in srgb, var(--secondary) 24%, transparent), transparent 72%)",
        }}
      />

      <div className="section-container py-14 sm:py-20 lg:py-24">
        <div
          className={
            hasImage
              ? "grid items-center gap-10 lg:grid-cols-[1.06fr_0.94fr] lg:gap-14"
              : ""
          }
        >
          <div
            className={`flex flex-col gap-5 ${
              centered
                ? "mx-auto max-w-[780px] items-center text-center"
                : "max-w-[660px]"
            }`}
          >
            {eyebrow ? (
              <span className="inline-flex w-fit items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--card)] px-3.5 py-1 text-[12px] font-medium text-[var(--text-secondary)] shadow-[var(--shadow-xs)]">
                <span
                  aria-hidden
                  className="size-1.5 rounded-full bg-[var(--secondary)] ring-2 ring-[color-mix(in_srgb,var(--secondary)_35%,transparent)]"
                />
                {eyebrow}
              </span>
            ) : null}

            <h1 className="mkt-h1 max-w-[19ch]">{title}</h1>

            {description ? (
              <p className="max-w-[58ch] text-[16px] leading-[1.6] text-[var(--text-secondary)] sm:text-[17px]">
                {description}
              </p>
            ) : null}

            {children ? (
              <div className="mt-2 flex flex-wrap items-center gap-3.5">
                {children}
              </div>
            ) : null}
          </div>

          {image ? (
            <div className="relative">
              <MarketingImage
                src={image.src}
                alt={image.alt}
                ratio="4/3"
                sizes="(max-width: 1024px) 100vw, 45vw"
                className="shadow-[var(--shadow-lg)]"
                priority
              />

              {image.badge || image.caption ? (
                <div className="mt-3 flex items-center justify-between gap-3 rounded-[var(--radius-xl)] border border-[var(--border)] bg-[color-mix(in_srgb,var(--card)_94%,transparent)] px-4 py-3 shadow-[var(--shadow-md)] backdrop-blur-md sm:absolute sm:bottom-4 sm:left-4 sm:right-4 sm:mt-0">
                  <div className="flex min-w-0 flex-col gap-0.5">
                    {image.badge ? (
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                        {image.badge}
                      </span>
                    ) : null}
                    {image.caption ? (
                      <span className="truncate text-[13px] font-medium text-[var(--text-primary)]">
                        {image.caption}
                      </span>
                    ) : null}
                  </div>
                  <span
                    aria-hidden
                    className="size-2 shrink-0 rounded-full bg-[var(--success)] ring-4 ring-[color-mix(in_srgb,var(--success)_18%,transparent)]"
                  />
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}

/**
 * Section heading block reused by every marketing section so vertical rhythm
 * stays consistent between pages.
 */
export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "left",
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  align?: "left" | "center";
}) {
  const centered = align === "center";

  return (
    <div
      className={`flex max-w-[60ch] flex-col gap-3 ${
        centered ? "mx-auto items-center text-center" : ""
      }`}
    >
      {eyebrow ? (
        <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--muted)] px-3 py-0.5 text-[11px] font-semibold uppercase tracking-widest text-[var(--text-secondary)]">
          {eyebrow}
        </span>
      ) : null}
      <h2 className="mkt-h2">{title}</h2>
      {description ? (
        <p className="text-[15px] leading-[1.6] text-[var(--text-secondary)] sm:text-[16px]">
          {description}
        </p>
      ) : null}
    </div>
  );
}

/** Bordered surface used for cards, quotes and callouts across marketing pages. */
export function Panel({
  children,
  className = "",
  tone = "card",
}: {
  children: ReactNode;
  className?: string;
  tone?: "card" | "muted" | "dark";
}) {
  const tones = {
    card: "border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-xs)]",
    muted: "border-[var(--border)] bg-[var(--muted)]",
    dark: "border-transparent bg-[var(--bg-2)]",
  } as const;

  return (
    <div
      className={`rounded-[var(--radius-2xl)] border p-6 sm:p-7 ${tones[tone]} ${className}`}
    >
      {children}
    </div>
  );
}

/**
 * Marketing image with a consistent aspect ratio, rounded frame, and subtle
 * inner ring for crisp editorial presentation.
 */
export function MarketingImage({
  src,
  alt,
  ratio = "16/10",
  className = "",
  sizes = "(max-width: 1024px) 100vw, 50vw",
  priority = false,
}: {
  src: string;
  alt: string;
  ratio?: `${number}/${number}`;
  className?: string;
  sizes?: string;
  priority?: boolean;
}) {
  return (
    <div
      className={`relative overflow-hidden rounded-[var(--radius-2xl)] border border-[var(--border)] bg-[var(--muted)] shadow-[var(--shadow-sm)] ${className}`}
      style={{ aspectRatio: ratio }}
    >
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        priority={priority}
        className="object-cover"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 rounded-[var(--radius-2xl)] ring-1 ring-inset ring-black/5"
      />
    </div>
  );
}

/** Dark banner with a single call to action, reused to close every page. */
export function ClosingCta({
  title,
  description,
  primary,
  secondary,
}: {
  title: string;
  description: string;
  primary: { href: string; label: string };
  secondary?: { href: string; label: string };
}) {
  return (
    <section className="section-container section-padding">
      <div className="relative overflow-hidden rounded-[var(--radius-3xl)] bg-[var(--bg-2)] px-6 py-14 text-center shadow-[var(--shadow-lg)] sm:px-12 sm:py-20">
        <div
          aria-hidden
          className="mkt-grid-pattern-dark pointer-events-none absolute inset-0 opacity-60"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-[280px]"
          style={{
            background:
              "radial-gradient(42rem 18rem at 50% -10%, color-mix(in srgb, var(--secondary) 24%, transparent), transparent 72%)",
          }}
        />

        <div className="relative mx-auto flex max-w-[620px] flex-col items-center gap-5">
          <h2 className="mkt-h2 text-[var(--text-neutral)]">{title}</h2>
          <p
            className="max-w-[54ch] text-[15px] leading-[1.6] sm:text-[16px]"
            style={{
              color: "color-mix(in srgb, var(--text-neutral) 76%, transparent)",
            }}
          >
            {description}
          </p>
          <div className="mt-2 flex flex-wrap items-center justify-center gap-3.5">
            <Link
              href={primary.href}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-[var(--radius-button)] bg-[var(--secondary)] px-5 text-[14px] font-semibold text-[var(--secondary-foreground)] shadow-[var(--shadow-sm)] transition-colors hover:bg-[color-mix(in_srgb,var(--secondary)_88%,white)]"
            >
              {primary.label}
              <ArrowRight size={15} aria-hidden />
            </Link>
            {secondary ? (
              <Link
                href={secondary.href}
                className="inline-flex h-11 items-center justify-center rounded-[var(--radius-button)] border px-5 text-[14px] font-medium transition-colors hover:bg-white/10"
                style={{
                  borderColor:
                    "color-mix(in srgb, var(--text-neutral) 28%, transparent)",
                  color: "var(--text-neutral)",
                }}
              >
                {secondary.label}
              </Link>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
