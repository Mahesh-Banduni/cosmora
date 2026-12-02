"use client";

import Link from "next/link";
import { useState } from "react";
import { Card, Badge } from "@/app/components/dashboard/Card";
import Pagination from "@/app/components/ui/store/Pagination";
import { formatNumber } from "@/lib/action-result";

export type IcpCardData = {
  id: string;
  name: string;
  description: string | null;
  isActive: boolean;
  industries: number;
  countries: number;
  jobTitles: number;
  exclusions: number;
  matchedLabel: string;
};

export function IcpCards({ icps }: { icps: IcpCardData[] }) {
  const [query, setQuery] = useState("");
  const [state, setState] = useState("ALL");
  const [page, setPage] = useState(1);
  const pageSize = 9;
  const filtered = icps.filter((icp) =>
    (!query.trim() || `${icp.name} ${icp.description ?? ""}`.toLowerCase().includes(query.trim().toLowerCase())) &&
    (state === "ALL" || (state === "ACTIVE" ? icp.isActive : !icp.isActive))
  );
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const rows = filtered.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="flex flex-col gap-5">
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_220px]">
        <input type="search" value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder="Search ICPs" aria-label="Search ICPs" className="h-10 min-w-0 rounded-lg border border-[var(--border)] bg-white px-3 text-sm" />
        <select value={state} onChange={(event) => { setState(event.target.value); setPage(1); }} aria-label="Filter ICPs by state" className="h-10 rounded-lg border border-[var(--border)] bg-white px-3 text-sm"><option value="ALL">All ICPs</option><option value="ACTIVE">Active</option><option value="PAUSED">Paused</option></select>
      </div>
      {rows.length === 0 ? <Card><p className="py-8 text-center text-sm text-[var(--text-muted)]">No ICPs match these filters.</p></Card> : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {rows.map((icp) => <Card key={icp.id} className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <Link href={`/dashboard/icps/${icp.id}`} className="h6 underline-offset-2 hover:underline">{icp.name}</Link>
                <Badge tone={icp.isActive ? "success" : "neutral"}>{icp.isActive ? "Active" : "Paused"}</Badge>
              </div>
              {icp.description ? <p className="text-sm leading-6 text-[var(--text-secondary)]">{icp.description}</p> : null}
            </div>
            <dl className="grid grid-cols-2 gap-3">
              {[{ label: "Industries", value: icp.industries }, { label: "Countries", value: icp.countries }, { label: "Job titles", value: icp.jobTitles }, { label: "Exclusions", value: icp.exclusions }].map((item) => <div key={item.label} className="dashboard-subpanel flex min-w-0 flex-col gap-1 rounded-lg border border-[var(--border)] bg-[var(--muted)] px-3 py-2.5"><dt className="text-[11px] uppercase tracking-wider text-[var(--text-muted)]">{item.label}</dt><dd className="text-sm font-semibold text-[var(--text-primary)]">{formatNumber(item.value)}</dd></div>)}
            </dl>
            <div className="mt-auto flex items-center justify-between gap-3 border-t border-[var(--border)] pt-3">
              <span className="text-xs text-[var(--text-muted)]">{icp.matchedLabel}</span>
              <Link href={`/dashboard/icps/${icp.id}`} className="text-sm font-medium text-[var(--text-primary)] underline-offset-2 hover:underline">Open profile</Link>
            </div>
          </Card>)}
        </div>
      )}
      <Pagination currentPage={page} totalPages={totalPages} totalResults={filtered.length} onPageChange={setPage} />
    </div>
  );
}
