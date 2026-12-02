"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState } from "react";
import { useFormStatus } from "react-dom";
import { Loader2, ShieldPlus, Trash2 } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/app/components/ui/store/Table";
import { Card, Badge, EmptyState } from "@/app/components/dashboard/Card";
import Button from "@/app/components/ui/store/Button";
import Pagination from "@/app/components/ui/store/Pagination";
import Input from "@/app/components/ui/store/Input";
import Label from "@/app/components/ui/store/Label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/app/components/ui/store/Select";
import { removeSuppressionAction, suppressEmailAction } from "@/app/actions/admin-users";
import type { ActionResult } from "@/lib/action-result";

export type SuppressionRow = {
  email: string;
  reason: string;
  source: string | null;
  createdAt: Date;
};

const reasonTone: Record<string, "danger" | "warning" | "neutral" | "brand"> = {
  BOUNCE: "danger",
  INVALID_EMAIL: "danger",
  DO_NOT_CONTACT: "danger",
  UNSUBSCRIBE: "warning",
  MANUAL: "neutral",
};

function SubmitButton({
  children,
  pendingLabel,
  variant = "primary",
  icon,
  className = "",
}: {
  children?: React.ReactNode;
  pendingLabel: string;
  variant?: "primary" | "outline" | "ghost";
  icon?: React.ReactNode;
  className?: string;
}) {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" variant={variant} disabled={pending} className={className}>
      {pending ? <Loader2 className="animate-spin" /> : icon}
      {pending ? pendingLabel : children}
    </Button>
  );
}

export function SuppressionManager({
  entries,
  query: initialQuery,
  reasonFilter: initialReason,
  page,
  total,
  totalPages,
}: {
  entries: SuppressionRow[];
  query: string;
  reasonFilter: string;
  page: number;
  total: number;
  totalPages: number;
}) {
  const router = useRouter();
  const [addState, addAction] = useActionState<ActionResult | null, FormData>(
    suppressEmailAction,
    null
  );
  const [removeState, removeAction] = useActionState<ActionResult | null, FormData>(
    removeSuppressionAction,
    null
  );
  const [query, setQuery] = useState(initialQuery);
  const [reasonFilter, setReasonFilter] = useState(initialReason);

  useEffect(() => {
    if (addState?.ok || removeState?.ok) router.refresh();
  }, [addState, removeState, router]);

  const applyFilters = (nextPage = 1) => {
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (reasonFilter) params.set("reason", reasonFilter);
    if (nextPage > 1) params.set("page", String(nextPage));
    router.push(`/admin/compliance?${params.toString()}`);
  };

  return (
    <div className="flex flex-col gap-scale-md-6">
      <Card
        title="Suppression list"
        description="Addresses that must never receive outreach, whether they unsubscribed, bounced or were blocked manually."
      >
        <form action={addAction} className="flex flex-col gap-scale-sm-4">
          <div className="grid gap-scale-sm-4 sm:grid-cols-2">
            <div className="flex flex-col gap-scale-sm-2">
              <Label htmlFor="email">Email address</Label>
              <Input id="email" name="email" type="email" required placeholder="blocked@example.com" />
            </div>

            <div className="flex flex-col gap-scale-sm-2">
              <Label htmlFor="reason">Reason</Label>
                            <Select name="reason" defaultValue="DO_NOT_CONTACT">
                              <SelectTrigger id="reason" className="h-12 rounded-xl px-4 text-sm">
                                <SelectValue />
                              </SelectTrigger>

                              <SelectContent>
                                <SelectItem value="DO_NOT_CONTACT">Do not contact</SelectItem>
                                <SelectItem value="MANUAL">Manual block</SelectItem>
                                <SelectItem value="UNSUBSCRIBE">Unsubscribe</SelectItem>
                                <SelectItem value="BOUNCE">Hard bounce</SelectItem>
                                <SelectItem value="INVALID_EMAIL">Invalid email</SelectItem>
                              </SelectContent>
                            </Select>
            </div>
          </div>

          {addState && !addState.ok ? (
            <p role="alert" className="para-text-sm text-[var(--destructive)]">
              {addState.error}
            </p>
          ) : null}
          {addState?.ok ? (
            <p role="status" className="para-text-sm text-[var(--success)]">
              {addState.message}
            </p>
          ) : null}

          <SubmitButton
            pendingLabel="Adding…"
            icon={<ShieldPlus size={15} aria-hidden />}
            className="w-fit"
          >
            Add to suppression list
          </SubmitButton>
        </form>
      </Card>

      <Card
        title="Suppressed addresses"
        description={`${total.toLocaleString()} addresses blocked from all outreach`}
      >
        <div className="flex flex-col gap-scale-md-4">
          <form onSubmit={(event) => { event.preventDefault(); applyFilters(); }} className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_220px_auto]">
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search email or source"
              aria-label="Filter suppression list"
            />
            <select value={reasonFilter} onChange={(event) => {
              const nextReason = event.target.value;
              setReasonFilter(nextReason);
              const params = new URLSearchParams();
              if (query.trim()) params.set("q", query.trim());
              if (nextReason) params.set("reason", nextReason);
              router.push(`/admin/compliance?${params.toString()}`);
            }} aria-label="Filter by suppression reason" className="h-10 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-sm">
              <option value="">All reasons</option>
              {["DO_NOT_CONTACT", "MANUAL", "UNSUBSCRIBE", "BOUNCE", "INVALID_EMAIL"].map((reason) => <option key={reason} value={reason}>{reason.replaceAll("_", " ")}</option>)}
            </select>
            <Button type="submit" variant="outline">Apply</Button>
          </form>

          {entries.length === 0 ? (
            <EmptyState
              title={total === 0 && !query && !reasonFilter ? "No suppressed addresses" : "No matching addresses"}
              description={total === 0 && !query && !reasonFilter ? "Addresses appear here automatically when someone unsubscribes or an email hard-bounces." : "Try another email, source, or suppression reason."}
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Email</TableHead>
                  <TableHead>Reason</TableHead>
                  <TableHead>Source</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {entries.map((entry) => (
                  <TableRow key={entry.email}>
                    <TableCell className="text-sm text-[var(--text-primary)]">
                      {entry.email}
                    </TableCell>
                    <TableCell>
                      <Badge tone={reasonTone[entry.reason] ?? "neutral"}>
                        {entry.reason.replace("_", " ")}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm">{entry.source ?? "—"}</TableCell>
                    <TableCell>
                      <div className="flex justify-end">
                        <form action={removeAction}>
                          <input type="hidden" name="email" value={entry.email} />
                          <SubmitButton
                            pendingLabel="…"
                            variant="ghost"
                            className="h-9 px-2.5"
                            icon={<Trash2 size={14} aria-hidden />}
                          >
                            Remove
                          </SubmitButton>
                        </form>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
          <Pagination currentPage={page} totalPages={totalPages} totalResults={total} onPageChange={applyFilters} />
        </div>
      </Card>
    </div>
  );
}
