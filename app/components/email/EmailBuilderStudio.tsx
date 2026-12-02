"use client";

import { useMemo, useState } from "react";
import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useFormStatus } from "react-dom";
import { Loader2, Code2, LayoutTemplate, Check } from "lucide-react";
import { Card } from "@/app/components/dashboard/Card";
import Button from "@/app/components/ui/store/Button";
import Input from "@/app/components/ui/store/Input";
import Label from "@/app/components/ui/store/Label";
import {
  EmailPreview,
  VisualEmailBuilder,
  blocksToHtml,
  starterBlocks,
  type EmailBlock,
} from "@/app/components/email/VisualEmailBuilder";
import { saveEmailTemplateAction } from "@/app/actions/campaigns";
import type { ActionResult } from "@/lib/action-result";

type Mode = "visual" | "html";

const MODE_META: { value: Mode; label: string; icon: React.ReactNode; hint: string }[] = [
  {
    value: "visual",
    label: "Visual builder",
    icon: <LayoutTemplate size={15} aria-hidden />,
    hint: "Compose with blocks and preview on desktop and mobile.",
  },
  {
    value: "html",
    label: "HTML editor",
    icon: <Code2 size={15} aria-hidden />,
    hint: "Paste or edit raw HTML and preview the result.",
  },
];

function SubmitButton({
  children,
  pendingLabel,
  variant = "primary",
  className = "",
  icon,
}: {
  children?: React.ReactNode;
  pendingLabel: string;
  variant?: "primary" | "secondary" | "outline";
  className?: string;
  icon?: React.ReactNode;
}) {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" variant={variant} disabled={pending} className={className}>
      {pending ? <Loader2 className="animate-spin" /> : icon}
      {pending ? pendingLabel : children}
    </Button>
  );
}

export function EmailBuilderStudio() {
  const [mode, setMode] = useState<Mode>("visual");

  const [subject, setSubject] = useState("");
  const [previewText, setPreviewText] = useState("");
  const [html, setHtml] = useState("");
  const [blocks, setBlocks] = useState<EmailBlock[]>(() => starterBlocks());

  const visualHtml = useMemo(() => blocksToHtml(blocks), [blocks]);
  const effectiveHtml = mode === "visual" ? visualHtml : html;
  const templateMode = mode === "visual" ? "VISUAL" : "HTML";

  return (
    <div className="flex min-w-0 flex-col gap-5 sm:gap-6 lg:gap-8">
      <Card
        title="How do you want to create this email?"
        description="Choose the editor that fits your workflow. You can switch at any time."
      >
        <div className="grid gap-3 sm:grid-cols-2">
          {MODE_META.map((item) => (
            <button
              key={item.value}
              type="button"
              onClick={() => setMode(item.value)}
              aria-pressed={mode === item.value}
              className={`dashboard-subpanel group relative flex min-h-[132px] min-w-0 flex-col items-start gap-3 rounded-xl border p-4 text-left transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand)] sm:p-5 ${mode === item.value ? "border-[var(--brand)] bg-[var(--surface-hover)] ring-1 ring-[var(--brand)] shadow-sm" : "border-[var(--border)] hover:border-[var(--brand)] hover:bg-[var(--surface-hover)]"}`}
            >
              <span className="flex w-full items-start justify-between gap-3">
                <span className={`flex size-9 shrink-0 items-center justify-center rounded-lg border ${mode === item.value ? "border-[var(--brand)] bg-white text-[var(--brand)]" : "border-[var(--border)] bg-[var(--muted)] text-[var(--text-secondary)]"}`}>
                  {item.icon}
                </span>
                {mode === item.value ? <span className="inline-flex items-center gap-1 rounded-full bg-[var(--brand)] px-2 py-1 text-[10px] font-semibold text-[var(--brand-foreground)]"><Check size={12} aria-hidden />Selected</span> : null}
              </span>
              <span className="text-sm font-semibold text-[var(--text-primary)]">{item.label}</span>
              <span className="text-xs leading-5 text-[var(--text-secondary)]">
                {item.hint}
              </span>
            </button>
          ))}
        </div>
      </Card>

      <div className="grid min-w-0 items-start gap-5 sm:gap-6 xl:grid-cols-[minmax(0,1.05fr)_minmax(360px,0.95fr)] xl:gap-7 2xl:gap-8">
        <div className="flex min-w-0 flex-col gap-5 sm:gap-6">
          {mode === "visual" ? (
            <Card
              title="Compose"
              description="Add blocks, then reorder or remove them."
            >
              <VisualEmailBuilder blocks={blocks} onChange={setBlocks} />
            </Card>
          ) : null}

          {mode === "html" ? (
            <Card title="HTML" description="Paste or edit your markup directly.">
              <div className="flex flex-col gap-scale-sm-3">
                <textarea
                  value={html}
                  onChange={(event) => setHtml(event.target.value)}
                  rows={18}
                  spellCheck={false}
                  placeholder="<!doctype html>…"
                  aria-label="Email HTML"
                  className="min-h-[360px] w-full resize-y rounded-xl border border-[var(--border)] bg-[var(--background)] px-4 py-3 font-mono text-[12px] leading-6 text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--brand)] focus:outline-none sm:min-h-[480px]"
                />
                <p className="para-text-xxs text-[var(--text-muted)]">
                  Use merge tokens such as {"{{firstName}}"} or {"{{company}}"} to
                  personalise per recipient.
                </p>
              </div>
            </Card>
          ) : null}

          <Card
            title="Subject and preview"
            description="Shown in the recipient's inbox."
          >
            <div className="flex flex-col gap-scale-sm-4">
              <div className="flex flex-col gap-scale-sm-2">
                <Label htmlFor="subject">Subject line</Label>
                <Input
                  id="subject"
                  value={subject}
                  onChange={(event) => setSubject(event.target.value)}
                  placeholder="A quick idea for {{company}}"
                />
              </div>
              <div className="flex flex-col gap-scale-sm-2">
                <Label htmlFor="previewText">Preview text</Label>
                <Input
                  id="previewText"
                  value={previewText}
                  onChange={(event) => setPreviewText(event.target.value)}
                  placeholder="Optional text shown after the subject."
                />
              </div>
            </div>
          </Card>

          <SaveTemplateCard
            name={subject.slice(0, 40)}
            subject={subject}
            html={effectiveHtml}
            mode={templateMode}
            blocks={mode === "visual" ? JSON.stringify(blocks) : ""}
          />
        </div>

        <EmailPreview html={effectiveHtml} subject={subject} previewText={previewText} />
      </div>
    </div>
  );
}

function SaveTemplateCard({
  name,
  subject,
  html,
  mode,
  blocks,
}: {
  name: string;
  subject: string;
  html: string;
  mode: string;
  blocks: string;
}) {
  const router = useRouter();
  const [state, action] = useActionState<
    ActionResult<{ id: string }> | null,
    FormData
  >(saveEmailTemplateAction, null);

  useEffect(() => {
    if (state?.ok) router.refresh();
  }, [state, router]);

  return (
    <Card
      title="Save as template"
      description="Reuse this design in future campaigns."
    >
      <form action={action} className="flex flex-col gap-scale-sm-4">
        <input type="hidden" name="subject" value={subject} />
        <input type="hidden" name="htmlBody" value={html} />
        <input type="hidden" name="mode" value={mode} />
        <input type="hidden" name="blocks" value={blocks} />

        <div className="flex flex-col gap-scale-sm-2">
          <Label htmlFor="templateName">Template name</Label>
          <Input
            id="templateName"
            name="name"
            required
            defaultValue={name || "Untitled template"}
          />
        </div>

        {state && !state.ok ? (
          <p role="alert" className="para-text-sm text-[var(--destructive)]">
            {state.error}
          </p>
        ) : null}

        {state?.ok ? (
          <p role="status" className="para-text-sm text-[var(--success)]">
            {state.message}
          </p>
        ) : null}

        <SubmitButton pendingLabel="Saving…" variant="outline" className="w-fit">
          Save template
        </SubmitButton>
      </form>
    </Card>
  );
}
