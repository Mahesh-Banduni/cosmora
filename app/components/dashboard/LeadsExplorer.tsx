"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { useOnChange } from "@/app/components/dashboard/useOnChange";
import {
  Loader2,
  Lock,
  Unlock,
  Bookmark,
  BookmarkCheck,
  Sparkles,
  Building2,
  Mail,
  Phone,
  StickyNote,
  Plus,
  Tag,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { Badge, EmptyState } from "@/app/components/dashboard/Card";
import Button from "@/app/components/ui/store/Button";
import Input from "@/app/components/ui/store/Input";
import SearchInput from "@/app/components/ui/store/SearchInput";
import Pagination from "@/app/components/ui/store/Pagination";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/app/components/ui/store/Table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/app/components/ui/store/Select";
import {
  unlockLeadAction,
  toggleSavedLeadAction,
  explainScoreAction,
  addTagAction,
  removeTagAction,
  addNoteAction,
  deleteNoteAction,
} from "@/app/actions/leads";
import { updateStatusFormAction } from "@/app/actions/lead-status";
import type { ActionResult } from "@/lib/action-result";

export type LeadRow = {
  id: string;
  availability: "HIDDEN" | "PREVIEW" | "UNLOCKED";
  isUnlocked: boolean;
  status: string;
  company: {
    id: string;
    name: string;
    domain: string | null;
    industry: string | null;
    country: string | null;
    state: string | null;
    city: string | null;
    employeeCount: number | null;
    website: string | null;
  };
  contactPreview: { name: string; jobTitle: string | null } | null;
  score: number | null;
  icpId: string | null;
  icpName: string | null;
  explanation: string | null;
  matchedCriteria: string[];
  isSaved: boolean;
  tags: { name: string; color: string | null }[];
  notes: { id: string; body: string }[];
  contact: {
    id: string;
    firstName: string;
    lastName: string;
    jobTitle: string | null;
    email: string;
    phone: string | null;
    linkedinUrl: string | null;
  } | null;
};

const statusOptions = [
  "NEW",
  "CONTACTED",
  "QUALIFIED",
  "UNQUALIFIED",
  "CONVERTED",
  "DO_NOT_CONTACT",
] as const;

function SubmitButton({
  children,
  pendingLabel,
  variant = "primary",
  className = "",
  icon,
}: {
  children?: React.ReactNode;
  pendingLabel: string;
  variant?: "primary" | "secondary" | "outline" | "danger" | "ghost";
  className?: string;
  icon?: React.ReactNode;
}) {
  const { pending } = useFormStatus();

  return (
    <Button
      type="submit"
      variant={variant}
      disabled={pending}
      className={className}
    >
      {pending ? <Loader2 className="animate-spin" /> : icon}
      {pending ? pendingLabel : children}
    </Button>
  );
}

export function LeadsExplorer({
  leads,
  credits,
  query,
  filter,
  page = 1,
  totalPages = 1,
  totalResults = leads.length,
  basePath = "/dashboard/leads",
}: {
  leads: LeadRow[];
  credits: number;
  query: string;
  filter: string;
  page?: number;
  totalPages?: number;
  totalResults?: number;
  basePath?: string;
}) {
  const router = useRouter();
  const [search, setSearch] = useState(query);
  const [status, setStatus] = useState(filter);

  function applyFilters() {
    const params = new URLSearchParams();
    if (search.trim()) params.set("q", search.trim());
    if (status && status !== "ALL") params.set("status", status);
    router.push(`${basePath}?${params.toString()}`);
  }

  return (
    <div className="flex flex-col gap-scale-md-5">
      <form
        className="flex flex-wrap items-end gap-scale-sm-3"
        onSubmit={(event) => {
          event.preventDefault();
          applyFilters();
        }}
      >
        <div className="min-w-[240px] flex-1">
          <label
            htmlFor="lead-search"
            className="mb-scale-sm-2 block para-text-xs text-[var(--text-secondary)]"
          >
            Search leads
          </label>
          <SearchInput
            id="lead-search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            onClear={() => {
              setSearch("");
              setStatus("ALL");
              router.push(basePath);
            }}
            placeholder="Company, industry, country, contact…"
          />
        </div>

        <div className="w-full sm:w-52">
          <label
            htmlFor="status-filter"
            className="mb-scale-sm-2 block para-text-xs text-[var(--text-secondary)]"
          >
            Status
          </label>
          <Select value={status} onValueChange={(value: string) => {
            setStatus(value);
            const params = new URLSearchParams();
            if (search.trim()) params.set("q", search.trim());
            if (value && value !== "ALL") params.set("status", value);
            router.push(`${basePath}?${params.toString()}`);
          }}>
            <SelectTrigger id="status-filter" className="h-12 w-full rounded-xl px-4 text-sm">
              <SelectValue />
            </SelectTrigger>

            <SelectContent>
              <SelectItem value="ALL">All statuses</SelectItem>
              {statusOptions.map((option) => (
                <SelectItem key={option} value={option}>
                  {option.replace("_", " ")}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <SubmitButton pendingLabel="Loading…" variant="outline">
          Filter
        </SubmitButton>
      </form>

      <div className="flex items-center justify-between gap-scale-sm-3">
        <span className="para-text-xs text-[var(--text-muted)]">
          {totalResults} leads · {credits} credits available
        </span>
      </div>

      {leads.length === 0 ? (
        <EmptyState
          title="No leads found"
          description="Run an ICP match to populate your lead list, or adjust your filters."
          icon={<Building2 size={20} />}
        />
      ) : <LeadsTable leads={leads} />}
      <Pagination
        currentPage={page}
        totalPages={totalPages}
        totalResults={totalResults}
        onPageChange={(nextPage) => {
          const params = new URLSearchParams();
          if (search.trim()) params.set("q", search.trim());
          if (status && status !== "ALL") params.set("status", status);
          params.set("page", String(nextPage));
          router.push(`${basePath}?${params.toString()}`);
        }}
      />
    </div>
  );
}

function LeadsTable({ leads }: { leads: LeadRow[] }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Company</TableHead>
          <TableHead>Primary contact</TableHead>
          <TableHead>Match</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="text-right">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>{leads.map((lead) => <LeadTableRow key={lead.id} lead={lead} />)}</TableBody>
    </Table>
  );
}

function LeadTableRow({ lead }: { lead: LeadRow }) {
  const [expanded, setExpanded] = useState(false);
  const isUnlocked = lead.isUnlocked;
  const statusTone = lead.status === "CONVERTED" ? "success" : lead.status === "DO_NOT_CONTACT" || lead.status === "UNQUALIFIED" ? "danger" : "neutral";

  return (
    <>
      <TableRow>
        <TableCell><div className="flex min-w-[170px] flex-col gap-1">
          <span className="font-semibold text-[var(--text-primary)]">{lead.company.name}</span>
          <span className="max-w-[260px] truncate text-xs text-[var(--text-muted)]">{[lead.company.industry, [lead.company.city, lead.company.country].filter(Boolean).join(", ")].filter(Boolean).join(" · ") || lead.company.domain || "Company details"}</span>
          {lead.icpName ? <span className="text-[11px] text-[var(--text-muted)]">ICP: {lead.icpName}</span> : null}
        </div></TableCell>
        <TableCell><div className="flex min-w-[150px] flex-col gap-1">
          {isUnlocked && lead.contact ? <><span className="font-medium text-[var(--text-primary)]">{lead.contact.firstName} {lead.contact.lastName}</span><a className="max-w-[200px] truncate text-xs text-[var(--text-secondary)] hover:underline" href={`mailto:${lead.contact.email}`}>{lead.contact.email}</a></> : lead.contactPreview ? <><span className="text-[var(--text-primary)]">{lead.contactPreview.name}</span><span className="text-xs text-[var(--text-muted)]">{lead.contactPreview.jobTitle ?? "Contact preview"}</span></> : <span className="text-xs text-[var(--text-muted)]">Unlock to view</span>}
        </div></TableCell>
        <TableCell>{lead.score !== null ? <Badge tone={lead.score >= 75 ? "success" : lead.score >= 50 ? "warning" : "neutral"}>{lead.score}/100</Badge> : <span className="text-xs text-[var(--text-muted)]">—</span>}</TableCell>
        <TableCell><Badge tone={statusTone}>{lead.status.replace("_", " ")}</Badge></TableCell>
        <TableCell><div className="flex min-w-max items-center justify-end gap-2">
          {!isUnlocked ? <UnlockButton leadId={lead.id} /> : null}
          <LeadActions lead={lead} isUnlocked={isUnlocked} />
          <Button type="button" variant="ghost" className="h-9 px-2" aria-expanded={expanded} aria-label={`${expanded ? "Hide" : "Show"} details for ${lead.company.name}`} onClick={() => setExpanded((value) => !value)}>
            {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}<span className="sr-only">Details</span>
          </Button>
        </div></TableCell>
      </TableRow>
      {expanded ? <TableRow><TableCell colSpan={5} className="bg-[var(--muted)]">
        <div className="flex flex-col gap-4 py-2">
          <div className="grid gap-3 sm:grid-cols-3">
            <div><p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">Company size</p><p className="text-sm text-[var(--text-secondary)]">{lead.company.employeeCount !== null ? `${lead.company.employeeCount.toLocaleString()} employees` : "Not available"}</p></div>
            <div><p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">Website</p>{lead.company.website || lead.company.domain ? <a className="break-all text-sm text-[var(--text-secondary)] underline" href={lead.company.website ?? `https://${lead.company.domain}`} target="_blank" rel="noreferrer">{lead.company.domain ?? lead.company.website}</a> : <p className="text-sm text-[var(--text-secondary)]">Not available</p>}</div>
            <div><p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">Matched criteria</p><div className="flex flex-wrap gap-1.5">{lead.matchedCriteria.length ? lead.matchedCriteria.map((item) => <Badge key={item}>{item}</Badge>) : <span className="text-sm text-[var(--text-secondary)]">No criteria detail</span>}</div></div>
          </div>
          {isUnlocked && lead.contact ? <><ContactDetails lead={lead} /><LeadWorkspace lead={lead} /></> : <p className="text-sm text-[var(--text-secondary)]">Unlock this lead to access full contact information, tags, notes, and status controls.</p>}
        </div>
      </TableCell></TableRow> : null}
    </>
  );
}

function LeadCard({ lead }: { lead: LeadRow }) {
  const router = useRouter();
  const isUnlocked = lead.isUnlocked;

  return (
    <li className="dashboard-subpanel rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4 sm:p-5 lg:p-6">
      <div className="flex flex-col gap-scale-md-4">
        <div className="flex flex-wrap items-start justify-between gap-scale-sm-4">
          <div className="flex min-w-0 flex-col gap-scale-sm-2">
            <div className="flex flex-wrap items-center gap-scale-sm-2">
              <h3 className="h6">{lead.company.name}</h3>
              {lead.score !== null ? (
                <Badge
                  tone={
                    lead.score >= 75
                      ? "success"
                      : lead.score >= 50
                        ? "warning"
                        : "neutral"
                  }
                >
                  {lead.score}/100 match
                </Badge>
              ) : null}
              <Badge
                tone={
                  lead.status === "CONVERTED"
                    ? "success"
                    : lead.status === "DO_NOT_CONTACT" || lead.status === "UNQUALIFIED"
                      ? "danger"
                      : "neutral"
                }
              >
                {lead.status.replace("_", " ")}
              </Badge>
            </div>

            <p className="para-text-xs text-[var(--text-secondary)]">
              {[
                lead.company.industry,
                [lead.company.city, lead.company.country].filter(Boolean).join(", "),
                lead.company.employeeCount !== null
                  ? `${lead.company.employeeCount} employees`
                  : null,
              ]
                .filter(Boolean)
                .join(" · ") || "No firmographic data"}
            </p>

            {lead.icpName ? (
              <p className="para-text-xxs text-[var(--text-muted)]">
                Matched via ICP: {lead.icpName}
              </p>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-scale-sm-2">
            <LeadActions lead={lead} isUnlocked={isUnlocked} />
          </div>
        </div>

        {lead.matchedCriteria.length > 0 ? (
          <ul className="flex flex-wrap gap-scale-sm-1.5">
            {lead.matchedCriteria.map((criterion) => (
              <li key={criterion}>
                <Badge tone="neutral">{criterion}</Badge>
              </li>
            ))}
          </ul>
        ) : null}

        {isUnlocked && lead.contact ? (
          <ContactDetails lead={lead} />
        ) : (
          <div className="dashboard-subpanel flex flex-wrap items-center justify-between gap-scale-sm-3 rounded-xl border border-dashed border-[var(--border)] bg-[var(--muted)] px-4 py-3 sm:px-5">
            <p className="para-text-xs text-[var(--text-secondary)]">
              Contact details are hidden. Unlock this lead to see the full record and
              contact it from a campaign.
            </p>
            <UnlockButton leadId={lead.id} />
          </div>
        )}

        {isUnlocked ? <LeadWorkspace lead={lead} /> : null}
      </div>
    </li>
  );
}

function LeadActions({ lead, isUnlocked }: { lead: LeadRow; isUnlocked: boolean }) {
  const router = useRouter();

  const [savedState, savedAction] = useActionState<
    ActionResult<{ saved: boolean }> | null,
    FormData
  >(toggleSavedLeadAction, null);

  useEffect(() => {
    if (savedState?.ok) router.refresh();
  }, [savedState, router]);

  return (
    <>
      <form action={savedAction}>
        <input type="hidden" name="leadId" value={lead.id} />
        <SubmitButton
          pendingLabel="…"
          variant={lead.isSaved ? "primary" : "outline"}
          icon={
            lead.isSaved ? (
              <BookmarkCheck size={15} aria-hidden />
            ) : (
              <Bookmark size={15} aria-hidden />
            )
          }
        >
          {lead.isSaved ? "Saved" : "Save"}
        </SubmitButton>
      </form>
    </>
  );
}

function UnlockButton({ leadId }: { leadId: string }) {
  const router = useRouter();
  const [state, action] = useActionState<ActionResult | null, FormData>(
    unlockLeadAction,
    null
  );

  useEffect(() => {
    if (state?.ok) router.refresh();
  }, [state, router]);

  return (
    <form action={action} className="flex flex-col gap-scale-sm-2">
      <input type="hidden" name="leadId" value={leadId} />
      {state && !state.ok ? (
        <p role="alert" className="para-text-xxs text-[var(--destructive)]">
          {state.error}
        </p>
      ) : null}
      <SubmitButton
        pendingLabel="Unlocking…"
        variant="secondary"
        icon={<Unlock size={15} aria-hidden />}
      >
        Unlock · 1 credit
      </SubmitButton>
    </form>
  );
}

function ContactDetails({ lead }: { lead: LeadRow }) {
  const contact = lead.contact!;

  return (
    <div className="dashboard-subpanel flex flex-col gap-scale-sm-4 rounded-xl border border-[var(--border)] bg-[var(--muted)] p-4 sm:p-5">
      <div className="flex flex-col gap-scale-sm-3">
        <p className="para-text-xs uppercase tracking-wider text-[var(--text-muted)]">
          Primary contact
        </p>
        <p className="h7">
          {contact.firstName} {contact.lastName}
        </p>
        {contact.jobTitle ? (
          <p className="para-text-xs text-[var(--text-secondary)]">{contact.jobTitle}</p>
        ) : null}
      </div>

      <div className="flex flex-wrap gap-scale-sm-4">
        <a
          href={`mailto:${contact.email}`}
          className="flex items-center gap-scale-sm-2 para-text-xs text-[var(--text-primary)] underline-offset-2 hover:underline"
        >
          <Mail size={14} aria-hidden />
          {contact.email}
        </a>

        {contact.phone ? (
          <a
            href={`tel:${contact.phone}`}
            className="flex items-center gap-scale-sm-2 para-text-xs text-[var(--text-primary)] underline-offset-2 hover:underline"
          >
            <Phone size={14} aria-hidden />
            {contact.phone}
          </a>
        ) : null}

        {contact.linkedinUrl ? (
          <a
            href={contact.linkedinUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-scale-sm-2 para-text-xs text-[var(--text-primary)] underline-offset-2 hover:underline"
          >
            <Building2 size={14} aria-hidden />
            LinkedIn
          </a>
        ) : null}
      </div>
    </div>
  );
}

function LeadWorkspace({ lead }: { lead: LeadRow }) {
  const router = useRouter();

  // Select exposes no native change event, so the status select submits
  // its form through an explicit ref.
  const statusFormRef = useRef<HTMLFormElement>(null);

  return (
    <div className="flex flex-col gap-scale-md-5 border-t border-[var(--border)] pt-scale-md-4">
      <div className="flex flex-wrap items-end gap-scale-sm-4">
        <form action={updateStatusFormAction} className="flex items-end gap-scale-sm-2" ref={statusFormRef}>
          <input type="hidden" name="leadId" value={lead.id} />
          <div className="flex flex-col gap-scale-sm-2">
            <label
              htmlFor={`status-${lead.id}`}
              className="para-text-xxs text-[var(--text-muted)]"
            >
              Lead status
            </label>
            <Select
              name="status"
              defaultValue={lead.status}
              onValueChange={() => statusFormRef.current?.requestSubmit()}
            >
              <SelectTrigger id={`status-${lead.id}`} className="h-10 rounded-lg px-3 text-sm">
                <SelectValue />
              </SelectTrigger>

              <SelectContent>
                {statusOptions.map((option) => (
                  <SelectItem key={option} value={option}>
                    {option.replace("_", " ")}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </form>

        {lead.icpId ? <ScoreExplainer lead={lead} /> : null}
      </div>

      <TagManager lead={lead} />
      <NoteManager lead={lead} />
    </div>
  );
}

function ScoreExplainer({ lead }: { lead: LeadRow }) {
  const router = useRouter();
  const [state, action] = useActionState<
    ActionResult<{ explanation: string }> | null,
    FormData
  >(explainScoreAction, null);

  useEffect(() => {
    if (state?.ok) router.refresh();
  }, [state, router]);

  return (
    <form action={action} className="flex flex-col gap-scale-sm-2">
      <input type="hidden" name="leadId" value={lead.id} />
      <input type="hidden" name="icpId" value={lead.icpId ?? ""} />
      <SubmitButton
        pendingLabel="Explaining…"
        variant="ghost"
        icon={<Sparkles size={15} aria-hidden />}
      >
        Explain this score
      </SubmitButton>

      {state && !state.ok ? (
        <p role="alert" className="para-text-xxs text-[var(--destructive)]">
          {state.error}
        </p>
      ) : null}

      {lead.explanation ? (
        <p className="max-w-[60ch] para-text-xs text-[var(--text-secondary)]">
          {lead.explanation}
        </p>
      ) : null}
    </form>
  );
}

function TagManager({ lead }: { lead: LeadRow }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [addState, addAction] = useActionState<ActionResult | null, FormData>(
    addTagAction,
    null
  );
  const [removeState, removeAction] = useActionState<ActionResult | null, FormData>(
    removeTagAction,
    null
  );

  useOnChange(addState, () => {
    if (!addState?.ok) return;
    setName("");
    router.refresh();
  });

  useOnChange(removeState, () => {
    if (removeState?.ok) router.refresh();
  });

  return (
    <div className="flex flex-col gap-scale-sm-3">
      <p className="flex items-center gap-scale-sm-2 para-text-xs uppercase tracking-wider text-[var(--text-muted)]">
        <Tag size={13} aria-hidden />
        Tags
      </p>

      {lead.tags.length > 0 ? (
        <ul className="flex flex-wrap gap-scale-sm-2">
          {lead.tags.map((tag) => (
            <li key={tag.name}>
              <Badge tone="brand">
                <span>{tag.name}</span>
                <form action={removeAction} className="ml-1 inline">
                  <input type="hidden" name="leadId" value={lead.id} />
                  <input type="hidden" name="name" value={tag.name} />
                  <button
                    type="submit"
                    aria-label={`Remove tag ${tag.name}`}
                    className="opacity-70 transition hover:opacity-100"
                  >
                    ×
                  </button>
                </form>
              </Badge>
            </li>
          ))}
        </ul>
      ) : (
        <p className="para-text-xxs text-[var(--text-muted)]">No tags yet.</p>
      )}

      <form action={addAction} className="flex flex-wrap items-center gap-scale-sm-2">
        <input type="hidden" name="leadId" value={lead.id} />
        <div className="min-w-[180px] flex-1">
          <Input
            name="name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Add a tag (e.g. enterprise)"
            aria-label="Tag name"
          />
        </div>
        <SubmitButton
          pendingLabel="Adding…"
          variant="outline"
          icon={<Plus size={14} aria-hidden />}
        >
          Add
        </SubmitButton>
      </form>
    </div>
  );
}

function NoteManager({ lead }: { lead: LeadRow }) {
  const router = useRouter();
  const [body, setBody] = useState("");
  const [addState, addAction] = useActionState<ActionResult | null, FormData>(
    addNoteAction,
    null
  );
  const [removeState, removeAction] = useActionState<ActionResult | null, FormData>(
    deleteNoteAction,
    null
  );

  useOnChange(addState, () => {
    if (!addState?.ok) return;
    setBody("");
    router.refresh();
  });

  useOnChange(removeState, () => {
    if (removeState?.ok) router.refresh();
  });

  return (
    <div className="flex flex-col gap-scale-sm-3">
      <p className="flex items-center gap-scale-sm-2 para-text-xs uppercase tracking-wider text-[var(--text-muted)]">
        <StickyNote size={13} aria-hidden />
        Notes
      </p>

      {lead.notes.length > 0 ? (
        <ul className="flex flex-col gap-scale-sm-2">
          {lead.notes.map((note) => (
            <li
              key={note.id}
              className="dashboard-subpanel flex items-start justify-between gap-scale-sm-3 rounded-lg border border-[var(--border)] bg-[var(--muted)] px-3 py-2.5"
            >
              <p className="para-text-xs text-[var(--text-secondary)]">{note.body}</p>
              <form action={removeAction}>
                <input type="hidden" name="id" value={note.id} />
                <button
                  type="submit"
                  aria-label="Delete note"
                  className="para-text-xs text-[var(--text-muted)] transition hover:text-[var(--destructive)]"
                >
                  ×
                </button>
              </form>
            </li>
          ))}
        </ul>
      ) : (
        <p className="para-text-xxs text-[var(--text-muted)]">No notes yet.</p>
      )}

      <form action={addAction} className="flex flex-col gap-scale-sm-2">
        <input type="hidden" name="leadId" value={lead.id} />
        <textarea
          name="body"
          value={body}
          onChange={(event) => setBody(event.target.value)}
          rows={2}
          placeholder="Add context for your team…"
          aria-label="Note"
          className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-4 py-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--brand)] focus:outline-none"
        />
        <SubmitButton
          pendingLabel="Saving…"
          variant="outline"
          icon={<Plus size={14} aria-hidden />}
          className="w-fit"
        >
          Add note
        </SubmitButton>
      </form>
    </div>
  );
}

export { Lock };
