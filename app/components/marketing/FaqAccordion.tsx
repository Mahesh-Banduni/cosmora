"use client";

import { useState } from "react";
import { Plus, Minus } from "lucide-react";

export type FaqItem = {
  q: string;
  a: string;
};

export type FaqGroup = {
  id: string;
  title: string;
  items: FaqItem[];
};

/**
 * Disclosure list for the FAQ. Kept as a client component so only the
 * accordion hydrates; the surrounding page stays a server component.
 */
export function FaqAccordion({ groups }: { groups: FaqGroup[] }) {
  const [open, setOpen] = useState<string | null>(groups[0]?.items[0]?.q ?? null);

  return (
    <div className="flex flex-col gap-10">
      {groups.map((group) => (
        <div key={group.id} id={group.id} className="scroll-mt-24 flex flex-col gap-4">
          <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
            <h2 className="text-[19px] font-semibold tracking-[-0.012em] text-[var(--text-primary)]">
              {group.title}
            </h2>
            <span className="text-[12px] text-[var(--text-muted)]">
              {group.items.length} questions
            </span>
          </div>

          <ul className="flex flex-col gap-3">
            {group.items.map((item) => {
              const isOpen = open === item.q;
              const panelId = `faq-panel-${group.id}-${item.q.replace(/\W+/g, "-").toLowerCase()}`;

              return (
                <li
                  key={item.q}
                  className={`overflow-hidden rounded-[var(--radius-xl)] border bg-[var(--card)] transition-all ${
                    isOpen
                      ? "border-[var(--input)] shadow-[var(--shadow-sm)]"
                      : "border-[var(--border)] hover:border-[var(--input)]"
                  }`}
                >
                  <h3>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => setOpen(isOpen ? null : item.q)}
                      className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-[var(--surface-hover)]"
                    >
                      <span className="text-[14px] font-semibold text-[var(--text-primary)]">
                        {item.q}
                      </span>
                      <span
                        aria-hidden
                        className={`flex size-7 shrink-0 items-center justify-center rounded-full transition-colors ${
                          isOpen
                            ? "bg-[var(--bg-2)] text-[var(--text-neutral)]"
                            : "bg-[var(--muted)] text-[var(--text-secondary)]"
                        }`}
                      >
                        {isOpen ? <Minus size={14} /> : <Plus size={14} />}
                      </span>
                    </button>
                  </h3>

                  {isOpen ? (
                    <div
                      id={panelId}
                      className="border-t border-[var(--border)] bg-[var(--muted)]/35 px-5 py-4"
                    >
                      <p className="text-[14px] leading-[1.65] text-[var(--text-secondary)]">
                        {item.a}
                      </p>
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}
