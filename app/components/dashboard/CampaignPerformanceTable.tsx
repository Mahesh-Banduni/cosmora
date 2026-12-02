"use client";

import Link from "next/link";
import { useState } from "react";
import { Badge } from "@/app/components/dashboard/Card";
import Pagination from "@/app/components/ui/store/Pagination";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/app/components/ui/store/Table";
import { formatPercent } from "@/lib/action-result";

export type CampaignPerformanceRow = {
  id: string;
  name: string;
  status: string;
  sent: number;
  delivered: number;
  opened: number;
  clicked: number;
};

export function CampaignPerformanceTable({ campaigns }: { campaigns: CampaignPerformanceRow[] }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("ALL");
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const filtered = campaigns.filter((campaign) =>
    (!query.trim() || campaign.name.toLowerCase().includes(query.trim().toLowerCase())) &&
    (status === "ALL" || campaign.status === status)
  );
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const rows = filtered.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_220px]">
        <input type="search" value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder="Search campaigns" aria-label="Search campaign performance" className="h-10 min-w-0 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-sm" />
        <select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }} aria-label="Filter campaign performance by status" className="h-10 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-sm">
          <option value="ALL">All statuses</option>{[...new Set(campaigns.map((item) => item.status))].sort().map((item) => <option key={item} value={item}>{item.replaceAll("_", " ")}</option>)}
        </select>
      </div>
      {rows.length === 0 ? <p className="py-8 text-center text-sm text-[var(--text-muted)]">No campaigns match these filters.</p> : (
        <Table>
          <TableHeader><TableRow><TableHead>Campaign</TableHead><TableHead>Status</TableHead><TableHead>Sent</TableHead><TableHead>Delivered</TableHead><TableHead>Opened</TableHead><TableHead>Clicked</TableHead></TableRow></TableHeader>
          <TableBody>{rows.map((campaign) => <TableRow key={campaign.id}>
            <TableCell><Link href={`/dashboard/campaigns/${campaign.id}`} className="font-medium text-[var(--text-primary)] underline-offset-2 hover:underline">{campaign.name}</Link></TableCell>
            <TableCell><Badge tone={campaign.status === "COMPLETED" ? "success" : "neutral"}>{campaign.status}</Badge></TableCell>
            <TableCell>{campaign.sent}</TableCell>
            <TableCell>{campaign.sent > 0 ? formatPercent(campaign.delivered, campaign.sent) : "—"}</TableCell>
            <TableCell>{campaign.sent > 0 ? formatPercent(campaign.opened, campaign.sent) : "—"}</TableCell>
            <TableCell>{campaign.sent > 0 ? formatPercent(campaign.clicked, campaign.sent) : "—"}</TableCell>
          </TableRow>)}</TableBody>
        </Table>
      )}
      <Pagination currentPage={page} totalPages={totalPages} totalResults={filtered.length} onPageChange={setPage} />
    </div>
  );
}
