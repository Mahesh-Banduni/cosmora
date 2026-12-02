"use client";

import { useState } from "react";
import { Monitor, Smartphone, Plus, Trash2, ArrowUp, ArrowDown } from "lucide-react";
import { Card, Badge } from "@/app/components/dashboard/Card";
import Button from "@/app/components/ui/store/Button";
import Input from "@/app/components/ui/store/Input";
import Label from "@/app/components/ui/store/Label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/app/components/ui/store/Select";
import { MERGE_TOKENS } from "@/lib/merge-tokens";

/* ==========================================================================
   Block model
   ========================================================================== */

export type BlockType =
  | "heading"
  | "text"
  | "image"
  | "button"
  | "divider"
  | "spacer"
  | "columns"
  | "signature";

export type EmailBlock = {
  id: string;
  type: BlockType;
  content: string;
  url?: string;
  align?: "left" | "center" | "right";
};

const BLOCK_LIBRARY: { type: BlockType; label: string }[] = [
  { type: "heading", label: "Heading" },
  { type: "text", label: "Text" },
  { type: "image", label: "Image" },
  { type: "button", label: "Button" },
  { type: "divider", label: "Divider" },
  { type: "spacer", label: "Spacer" },
  { type: "columns", label: "Columns" },
  { type: "signature", label: "Signature" },
];

const uid = () => Math.random().toString(36).slice(2, 10);

const starterBlocks = (): EmailBlock[] => [
  { id: uid(), type: "heading", content: "A quick idea for {{company}}", align: "left" },
  {
    id: uid(),
    type: "text",
    content:
      "Hi {{firstName}},\n\nWe built something that helps {{jobTitle}} teams cut manual work. Would a 15-minute look be useful?",
    align: "left",
  },
  { id: uid(), type: "button", content: "Book a quick call", url: "{{meetingLink}}", align: "left" },
  { id: uid(), type: "divider", content: "" },
  { id: uid(), type: "signature", content: "{{senderName}}\n{{senderCompany}}" },
];

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Renders the block tree to email-safe, inline-styled HTML.
 */
export function blocksToHtml(blocks: EmailBlock[]): string {
  const rows = blocks
    .map((block) => {
      const text = escapeHtml(block.content).replace(/\n/g, "<br />");

      switch (block.type) {
        case "heading":
          return `<tr><td style="padding:0 0 16px 0;"><h1 style="margin:0;font-family:Arial,Helvetica,sans-serif;font-size:26px;line-height:1.25;color:#191500;font-weight:700;">${text}</h1></td></tr>`;

        case "text":
          return `<tr><td style="padding:0 0 16px 0;"><p style="margin:0;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.6;color:#3b3b3b;">${text}</p></td></tr>`;

        case "image":
          return `<tr><td style="padding:0 0 16px 0;" align="${block.align ?? "left"}"><img src="${escapeHtml(block.content)}" alt="" style="max-width:100%;height:auto;display:block;border:0;" /></td></tr>`;

        case "button":
          return `<tr><td style="padding:0 0 20px 0;" align="${block.align ?? "left"}"><table role="presentation" cellpadding="0" cellspacing="0"><tr><td style="background:#191500;border-radius:999px;"><a href="${escapeHtml(block.url ?? "")}" style="display:inline-block;padding:13px 28px;font-family:Arial,Helvetica,sans-serif;font-size:15px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:999px;">${text}</a></td></tr></table></td></tr>`;

        case "divider":
          return `<tr><td style="padding:4px 0 20px 0;"><div style="border-top:1px solid #e5e5e5;font-size:0;line-height:0;">&nbsp;</div></td></tr>`;

        case "spacer":
          return `<tr><td style="height:24px;line-height:24px;font-size:0;">&nbsp;</td></tr>`;

        case "columns":
          return `<tr><td style="padding:0 0 16px 0;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
              <td width="50%" style="padding-right:8px;vertical-align:top;"><p style="margin:0;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.6;color:#3b3b3b;">Column one<br />{{company}}</p></td>
              <td width="50%" style="padding-left:8px;vertical-align:top;"><p style="margin:0;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.6;color:#3b3b3b;">Column two<br />{{industry}}</p></td>
            </tr></table></td></tr>`;

        case "signature":
          return `<tr><td style="padding:8px 0 0 0;"><p style="margin:0;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.6;color:#5d5d55;">${text}</p></td></tr>`;

        default:
          return "";
      }
    })
    .join("\n");

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>Email</title>
</head>
<body style="margin:0;padding:0;background:#f5f5f5;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f5f5f5;">
    <tr>
      <td align="center" style="padding:32px 16px;">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:600px;max-width:100%;background:#ffffff;border-radius:16px;border:1px solid #e5e5e5;">
          <tr><td style="padding:32px;">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
              ${rows}
            </table>
          </td></tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

/* ==========================================================================
   Visual builder
   ========================================================================== */

export function VisualEmailBuilder({
  blocks,
  onChange,
}: {
  blocks: EmailBlock[];
  onChange: (blocks: EmailBlock[]) => void;
}) {
  const [blockToAdd, setBlockToAdd] = useState<BlockType>("text");

  function update(id: string, patch: Partial<EmailBlock>) {
    onChange(blocks.map((block) => (block.id === id ? { ...block, ...patch } : block)));
  }

  function remove(id: string) {
    onChange(blocks.filter((block) => block.id !== id));
  }

  function move(id: string, direction: -1 | 1) {
    const index = blocks.findIndex((block) => block.id === id);
    const target = index + direction;
    if (index === -1 || target < 0 || target >= blocks.length) return;

    const next = [...blocks];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  }

  function addBlock() {
    onChange([...blocks, { id: uid(), type: blockToAdd, content: "", align: "left" }]);
  }

  return (
    <div className="flex min-w-0 flex-col gap-4 sm:gap-5">
      <div className="rounded-xl border border-[var(--border)] bg-[var(--muted)] p-3 sm:p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-col gap-1">
            <Label htmlFor="add-email-block">Add content</Label>
            <p className="text-xs leading-5 text-[var(--text-muted)]">Choose a block, then add it to your email.</p>
          </div>
          <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] gap-2 sm:w-[min(100%,360px)]">
            <select
              id="add-email-block"
              value={blockToAdd}
              onChange={(event) => setBlockToAdd(event.target.value as BlockType)}
              className="h-10 min-w-0 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--text-primary)]"
            >
              {BLOCK_LIBRARY.map((item) => <option key={item.type} value={item.type}>{item.label}</option>)}
            </select>
            <Button type="button" onClick={addBlock} icon={<Plus size={15} aria-hidden />}>Add block</Button>
          </div>
        </div>
      </div>

      <details className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3">
        <summary className="cursor-pointer text-sm font-medium text-[var(--text-primary)]">
          Personalization tokens <span className="ml-1 text-xs font-normal text-[var(--text-muted)]">Optional</span>
        </summary>
        <div className="mt-3 flex flex-col gap-2">
          <ul className="flex flex-wrap gap-2">
            {MERGE_TOKENS.map((merge) => <li key={merge.token}><Badge tone="neutral" className="cursor-default">{merge.token}</Badge></li>)}
          </ul>
          <p className="text-xs leading-5 text-[var(--text-muted)]">Add these tokens to a block. They are replaced for each recipient when the campaign is sent.</p>
        </div>
      </details>

      <section className="flex min-w-0 flex-col gap-3" aria-labelledby="email-content-heading">
        <div className="flex items-center justify-between gap-3">
          <h4 id="email-content-heading" className="text-sm font-semibold text-[var(--text-primary)]">Email content</h4>
          <span className="text-xs text-[var(--text-muted)]">{blocks.length} {blocks.length === 1 ? "block" : "blocks"}</span>
        </div>
        {blocks.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--border)] px-5 py-10 text-center">
            <p className="text-sm font-medium text-[var(--text-primary)]">Your email is empty</p>
            <p className="mt-1 text-xs text-[var(--text-muted)]">Choose a content type above to add your first block.</p>
          </div>
        ) : (
          <ol className="flex min-w-0 flex-col gap-3">
            {blocks.map((block, index) => (
              <li
                key={block.id}
                className="dashboard-subpanel flex min-w-0 flex-col gap-4 rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 sm:p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[var(--muted)] text-xs font-semibold text-[var(--text-secondary)]">{index + 1}</span>
                    <span className="text-sm font-semibold capitalize text-[var(--text-primary)]">
                      {BLOCK_LIBRARY.find((item) => item.type === block.type)?.label ?? block.type}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button type="button" variant="ghost" className="size-8 p-0" onClick={() => move(block.id, -1)} disabled={index === 0} aria-label={`Move block ${index + 1} up`} title="Move up">
                      <ArrowUp size={15} aria-hidden />
                    </Button>
                    <Button type="button" variant="ghost" className="size-8 p-0" onClick={() => move(block.id, 1)} disabled={index === blocks.length - 1} aria-label={`Move block ${index + 1} down`} title="Move down">
                      <ArrowDown size={15} aria-hidden />
                    </Button>
                    <Button type="button" variant="ghost" className="size-8 p-0 text-[var(--destructive)] hover:text-[var(--destructive)]" onClick={() => remove(block.id)} aria-label={`Remove ${block.type} block`} title="Remove block">
                      <Trash2 size={14} aria-hidden />
                    </Button>
                  </div>
                </div>

                {block.type === "divider" || block.type === "spacer" ? (
                  <p className="text-xs leading-5 text-[var(--text-muted)]">
                    {block.type === "divider" ? "A subtle divider will separate the content around it." : "Adds vertical spacing between content blocks."}
                  </p>
                ) : (
                  <div className="flex flex-col gap-2">
                    <Label htmlFor={`content-${block.id}`}>
                      {block.type === "image" ? "Image URL" : block.type === "button" ? "Button label" : "Content"}
                    </Label>
                    {block.type === "columns" ? (
                      <p className="text-xs leading-5 text-[var(--text-muted)]">Two-column layout using {"{{company}}"} and {"{{industry}}"}.</p>
                    ) : block.type === "image" ? (
                      <Input id={`content-${block.id}`} value={block.content} onChange={(event) => update(block.id, { content: event.target.value })} placeholder="https://example.com/image.png" />
                    ) : (
                      <textarea
                        id={`content-${block.id}`}
                        value={block.content}
                        onChange={(event) => update(block.id, { content: event.target.value })}
                        rows={block.type === "text" ? 5 : 2}
                        placeholder="Write your content..."
                        className="w-full resize-y rounded-xl border border-[var(--border)] bg-[var(--background)] px-4 py-3 text-sm leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--brand)] focus:outline-none"
                      />
                    )}
                  </div>
                )}

                {block.type === "button" ? (
                  <div className="flex flex-col gap-2">
                    <Label htmlFor={`url-${block.id}`}>Destination URL</Label>
                    <Input id={`url-${block.id}`} value={block.url ?? ""} onChange={(event) => update(block.id, { url: event.target.value })} placeholder="https://cal.example.com/30min" />
                  </div>
                ) : null}

                {block.type !== "image" && block.type !== "divider" && block.type !== "spacer" ? (
                  <div className="flex flex-col gap-2 sm:max-w-[220px]">
                    <Label htmlFor={`align-${block.id}`}>Alignment</Label>
                    <Select value={block.align ?? "left"} onValueChange={(align: string) => update(block.id, { align: align as EmailBlock["align"] })}>
                      <SelectTrigger id={`align-${block.id}`} className="h-10 w-full rounded-lg px-3 text-sm">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="left">Left</SelectItem>
                        <SelectItem value="center">Center</SelectItem>
                        <SelectItem value="right">Right</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                ) : null}
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
/* ==========================================================================
   Preview
   ========================================================================== */

export function EmailPreview({
  html,
  subject,
  previewText,
}: {
  html: string;
  subject: string;
  previewText: string;
}) {
  const [mode, setMode] = useState<"desktop" | "mobile">("desktop");

  return (
    <Card
      title="Preview"
      description="Rendered with merge tokens in place."
      className="min-w-0 xl:sticky xl:top-6"
      actions={
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Preview size">
          <Button
            type="button"
            variant={mode === "desktop" ? "primary" : "outline"}
            onClick={() => setMode("desktop")}
            aria-pressed={mode === "desktop"}
            icon={<Monitor size={15} aria-hidden />}
          >
            Desktop
          </Button>
          <Button
            type="button"
            variant={mode === "mobile" ? "primary" : "outline"}
            onClick={() => setMode("mobile")}
            aria-pressed={mode === "mobile"}
            icon={<Smartphone size={15} aria-hidden />}
          >
            Mobile
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-scale-sm-4">
        <div className="dashboard-subpanel flex flex-col gap-scale-sm-3 rounded-xl border border-[var(--border)] bg-[var(--muted)] p-4 sm:p-5">
          <div className="flex flex-col gap-scale-sm-1">
            <span className="para-text-xxs uppercase tracking-wider text-[var(--text-muted)]">
              Subject
            </span>
            <span className="break-words text-sm font-medium text-[var(--text-primary)]">
              {subject || "No subject set"}
            </span>
          </div>
          {previewText ? (
            <div className="flex flex-col gap-scale-sm-1">
              <span className="para-text-xxs uppercase tracking-wider text-[var(--text-muted)]">
                Preview text
              </span>
              <span className="break-words text-xs leading-5 text-[var(--text-secondary)]">
                {previewText}
              </span>
            </div>
          ) : null}
        </div>

        <div
          className="dashboard-subpanel flex min-w-0 justify-center overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--muted)] p-2 sm:p-3"
          style={{ height: "clamp(360px, 58vh, 640px)" }}
        >
          <iframe
            title="Email preview"
            srcDoc={html}
            className="h-full max-w-full border-0 bg-white shadow-sm"
            style={{ width: mode === "desktop" ? "100%" : "390px", maxWidth: "100%" }}
          />
        </div>
      </div>
    </Card>
  );
}

export { starterBlocks };
