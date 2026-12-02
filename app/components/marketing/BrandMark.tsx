/**
 * Geometric Cosmora brand mark. Uses currentColor for the outer frame and
 * the secondary accent (`#ffd60a`) for the focal node.
 */
export function BrandMark({ size = 34 }: { size?: number }) {
  return (
    <span
      aria-hidden
      style={{ width: size, height: size }}
      className="relative flex shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--brand)] text-[var(--brand-foreground)] shadow-[var(--shadow-xs)]"
    >
      <svg
        width={Math.round(size * 0.56)}
        height={Math.round(size * 0.56)}
        viewBox="0 0 20 20"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <circle
          cx="10"
          cy="10"
          r="6.75"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeDasharray="32 10"
          strokeLinecap="round"
        />
        <circle cx="10" cy="10" r="2.75" fill="var(--secondary)" />
      </svg>
    </span>
  );
}
