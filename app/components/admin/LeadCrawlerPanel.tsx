"use client";

import { useActionState, useState } from "react";
import { useRouter } from "next/navigation";
import { useFormStatus } from "react-dom";
import { ExternalLink, Loader2, Save, Search, Trash2 } from "lucide-react";

import {
  runLeadCrawlerAction,
  saveCrawledLeadsAction,
  type CrawlerResult,
} from "@/app/actions/lead-crawler";
import { Badge, Card } from "@/app/components/dashboard/Card";
import { useOnChange } from "@/app/components/dashboard/useOnChange";
import Button from "@/app/components/ui/store/Button";
import Input from "@/app/components/ui/store/Input";
import Modal from "@/app/components/ui/store/Modal";
import Pagination from "@/app/components/ui/store/Pagination";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/app/components/ui/store/Select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/app/components/ui/store/Table";
import { formatNumber, type ActionResult } from "@/lib/action-result";
import {
  CRAWLER_COLUMNS,
  CRAWLER_PAGE_SIZE,
  INDUSTRY_OPTIONS,
  LOCATION_OPTIONS,
  type CrawledLeadRow,
  type CrawlerSaveSummary,
  type EditableCrawlerField,
} from "@/lib/lead-crawler";

type CrawlerMeta = {
  industry: string;
  location: string;
  query: string;
  sources: number;
  crawledPages: number;
  crawler: "crawl4ai" | "tavily-extract" | "snippets";
  extraction: "ai" | "heuristic";
  fallbackReason: string | null;
};

const emptyMeta: CrawlerMeta = {
  industry: "",
  location: "",
  query: "",
  sources: 0,
  crawledPages: 0,
  crawler: "snippets",
  extraction: "heuristic",
  fallbackReason: null,
};

function SearchButton() {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" variant="primary" disabled={pending}>
      {pending ? <Loader2 className="size-4 animate-spin" /> : <Search className="size-4" />}
      {pending ? "Searching…" : "Find leads"}
    </Button>
  );
}

function SaveButton({ count }: { count: number }) {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" variant="primary" disabled={pending || count === 0}>
      {pending ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
      {pending ? "Saving…" : `Save ${count} lead${count === 1 ? "" : "s"}`}
    </Button>
  );
}

export default function LeadCrawlerPanel() {
  const router = useRouter();

  const [industry, setIndustry] = useState("");
  const [location, setLocation] = useState("");
  const [rows, setRows] = useState<CrawledLeadRow[]>([]);
  const [meta, setMeta] = useState<CrawlerMeta>(emptyMeta);
  const [modalOpen, setModalOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [lastSave, setLastSave] = useState<CrawlerSaveSummary | null>(null);

  const [searchState, searchAction] = useActionState<
    ActionResult<CrawlerResult> | null,
    FormData
  >(runLeadCrawlerAction, null);

  const [saveState, saveAction] = useActionState<
    ActionResult<CrawlerSaveSummary> | null,
    FormData
  >(saveCrawledLeadsAction, null);

  useOnChange(searchState, () => {
    if (!searchState?.ok) return;

    setRows(searchState.data.rows);
    setMeta({
      industry,
      location,
      query: searchState.data.query,
      sources: searchState.data.sources,
      crawledPages: searchState.data.crawledPages,
      crawler: searchState.data.crawler,
      extraction: searchState.data.extraction,
      fallbackReason: searchState.data.fallbackReason,
    });
    setPage(1);
    setLastSave(null);
    setModalOpen(true);
  });

  useOnChange(saveState, () => {
    if (!saveState?.ok) return;

    setLastSave(saveState.data);
    setRows([]);
    setModalOpen(false);
    router.refresh();
  });

  function updateRow(index: number, field: EditableCrawlerField, value: string) {
    setRows((current) =>
      current.map((row, rowIndex) =>
        rowIndex === index
          ? ({
              ...row,
              [field]:
                field === "companyName" || value.trim() !== "" ? value : null,
            } as CrawledLeadRow)
          : row
      )
    );
  }

  function removeRow(index: number) {
    const nextRows = rows.filter((_, rowIndex) => rowIndex !== index);
    setRows(nextRows);
    setPage((current) =>
      Math.min(current, Math.max(1, Math.ceil(nextRows.length / CRAWLER_PAGE_SIZE)))
    );
  }

  const totalPages = Math.max(1, Math.ceil(rows.length / CRAWLER_PAGE_SIZE));
  const pageRows = rows.slice(
    (page - 1) * CRAWLER_PAGE_SIZE,
    page * CRAWLER_PAGE_SIZE
  );

  return (
    <>
      <Card
        title="Find companies and contacts"
        description="Choose an industry and a location. Tavily searches the web and extracts structured lead information for review."
      >
        <form action={searchAction} className="flex flex-col gap-scale-md-4">
          <div className="grid gap-scale-md-4 sm:grid-cols-2">
            <div className="flex flex-col gap-scale-sm-2">
              <span className="para-text-xs font-medium text-[var(--text-secondary)]">
                Industry
              </span>
              <Select name="industry" value={industry} onValueChange={setIndustry}>
                <SelectTrigger aria-label="Industry">
                  <SelectValue placeholder="Select an industry" />
                </SelectTrigger>
                <SelectContent>
                  {INDUSTRY_OPTIONS.map((option) => (
                    <SelectItem key={option} value={option}>
                      {option}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col gap-scale-sm-2">
              <span className="para-text-xs font-medium text-[var(--text-secondary)]">
                Location
              </span>
              <Select name="location" value={location} onValueChange={setLocation}>
                <SelectTrigger aria-label="Location">
                  <SelectValue placeholder="Select a country or region" />
                </SelectTrigger>
                <SelectContent>
                  {LOCATION_OPTIONS.map((option) => (
                    <SelectItem key={option} value={option}>
                      {option}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <p className="para-text-xxs text-[var(--text-muted)]">
            Results are previewed in an editable table. Nothing is added to the
            database until you click Save.
          </p>

          {searchState && !searchState.ok ? (
            <p role="alert" className="para-text-sm text-[var(--destructive)]">
              {searchState.error}
            </p>
          ) : null}

          <div className="flex flex-wrap items-center gap-scale-md-3">
            <SearchButton />
            {searchState?.ok ? (
              <span className="para-text-xxs text-[var(--text-muted)]">
                {searchState.message}
              </span>
            ) : null}
          </div>
        </form>

        {lastSave ? (
          <div
            role="status"
            className="mt-scale-md-4 rounded-xl border border-[color-mix(in_srgb,var(--success)_28%,transparent)] px-scale-md-4 py-scale-md-3"
          >
            <p className="para-text-sm font-medium text-[var(--success)]">
              {lastSave.imported} lead{lastSave.imported === 1 ? "" : "s"} saved.
            </p>
            <ul className="mt-scale-sm-2 flex flex-wrap gap-scale-md-4">
              <li className="para-text-xs text-[var(--text-secondary)]">
                Duplicates skipped:{" "}
                <span className="font-medium text-[var(--text-primary)]">
                  {formatNumber(lastSave.duplicates)}
                </span>
              </li>
              <li className="para-text-xs text-[var(--text-secondary)]">
                Failed:{" "}
                <span className="font-medium text-[var(--text-primary)]">
                  {formatNumber(lastSave.invalid)}
                </span>
              </li>
              <li className="para-text-xs text-[var(--text-secondary)]">
                Job:{" "}
                <span className="font-medium text-[var(--text-primary)]">
                  {lastSave.jobId}
                </span>
              </li>
            </ul>
          </div>
        ) : null}
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Review crawled leads"
        className="max-w-[96vw] sm:max-w-[1200px]"
      >
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex min-w-0 flex-col gap-1">
              <p className="para-text-sm font-medium text-[var(--text-primary)]">
                {formatNumber(rows.length)} lead{rows.length === 1 ? "" : "s"} ·{" "}
                {meta.industry} in {meta.location}
              </p>
              <p className="para-text-xxs text-[var(--text-muted)]">
                Click any cell to edit before saving. Rows without a company
                name are skipped.
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <Badge
                tone={
                  meta.crawler === "snippets"
                    ? "danger"
                    : meta.crawler === "crawl4ai"
                      ? "brand"
                      : "success"
                }
              >
                {meta.crawler === "crawl4ai"
                  ? "Crawl4AI"
                  : meta.crawler === "tavily-extract"
                    ? `${meta.crawledPages} pages crawled`
                    : "Search snippets only"}
              </Badge>
              <Badge tone={meta.extraction === "ai" ? "brand" : "warning"}>
                {meta.extraction === "ai" ? "AI extracted" : "Page extraction"}
              </Badge>
            </div>
          </div>

          {meta.extraction !== "ai" ? (
            <p className="para-text-xxs text-[var(--warning)]">
              {meta.fallbackReason === "no-key"
                ? "No AI key is configured — add OPENROUTER_API_KEY (free tier) to .env for richer contact data."
                : meta.fallbackReason
                  ? `AI extraction was unavailable (${meta.fallbackReason}); used conservative page-text extraction instead.`
                  : "Contact fields were extracted conservatively from page text."}
            </p>
          ) : null}

          {saveState && !saveState.ok ? (
            <p role="alert" className="para-text-sm text-[var(--destructive)]">
              {saveState.error}
            </p>
          ) : null}

          <div className="rounded-lg border border-[var(--border)]">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-10 px-2">#</TableHead>
                  {CRAWLER_COLUMNS.map((column) => (
                    <TableHead key={column.key} className={column.width}>
                      {column.label}
                    </TableHead>
                  ))}
                  <TableHead className="w-10 px-2">Source</TableHead>
                  <TableHead className="w-10 px-2">
                    <span className="sr-only">Remove</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pageRows.map((row, rowIndex) => {
                  const absoluteIndex =
                    (page - 1) * CRAWLER_PAGE_SIZE + rowIndex;

                  return (
                    <TableRow key={absoluteIndex}>
                      <TableCell className="px-2 text-[var(--text-muted)]">
                        {absoluteIndex + 1}
                      </TableCell>
                      {CRAWLER_COLUMNS.map((column) => (
                        <TableCell key={column.key} className="px-2 py-2">
                          <Input
                            aria-label={`${column.label} for row ${absoluteIndex + 1}`}
                            value={row[column.key] ?? ""}
                            onChange={(event) =>
                              updateRow(
                                absoluteIndex,
                                column.key,
                                event.target.value
                              )
                            }
                            className="h-8 px-2 text-[12px]"
                          />
                        </TableCell>
                      ))}
                      <TableCell className="px-2">
                        {row.sourceUrl ? (
                          <a
                            href={row.sourceUrl}
                            target="_blank"
                            rel="noreferrer"
                            aria-label={`Open source for row ${absoluteIndex + 1}`}
                            className="inline-flex size-7 items-center justify-center rounded-[var(--radius-md)] text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
                          >
                            <ExternalLink className="size-4" />
                          </a>
                        ) : (
                          <span className="text-[var(--text-muted)]">—</span>
                        )}
                      </TableCell>
                      <TableCell className="px-2">
                        <button
                          type="button"
                          onClick={() => removeRow(absoluteIndex)}
                          aria-label={`Remove row ${absoluteIndex + 1}`}
                          className="inline-flex size-7 items-center justify-center rounded-[var(--radius-md)] text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--destructive)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] [&>svg]:size-4"
                        >
                          <Trash2 />
                        </button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>

          <Pagination
            currentPage={page}
            totalPages={totalPages}
            totalResults={rows.length}
            onPageChange={setPage}
          />

          <form action={saveAction} className="flex flex-wrap items-center gap-2">
            <input type="hidden" name="rows" value={JSON.stringify(rows)} />
            <input type="hidden" name="industry" value={meta.industry} />
            <input type="hidden" name="location" value={meta.location} />
            <SaveButton count={rows.length} />
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <span className="para-text-xxs text-[var(--text-muted)]">
              Creates companies, contacts and leads in the admin database.
            </span>
          </form>
        </div>
      </Modal>
    </>
  );
}
