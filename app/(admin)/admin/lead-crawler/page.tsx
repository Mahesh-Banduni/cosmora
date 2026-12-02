import { Search, Globe, DatabaseZap } from "lucide-react";
import { PageHeader } from "@/app/components/dashboard/PageHeader";
import { Card } from "@/app/components/dashboard/Card";
import LeadCrawlerPanel from "@/app/components/admin/LeadCrawlerPanel";

export const dynamic = "force-dynamic";

export default function AdminLeadCrawlerPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Lead crawler"
        description="Discover companies by industry and location, review extracted contact details in an editable grid, and save verified records to the database."
      />

      <LeadCrawlerPanel />

      <Card
        title="How the crawler pipeline works"
        description="Three automated stages from web discovery to deduplicated database records."
      >
        <ol className="grid gap-4 sm:grid-cols-3">
          {[
            {
              step: "01",
              title: "Targeted web search",
              body: "Pick an industry and location. Tavily runs an advanced search and surfaces relevant company pages.",
              icon: <Search size={16} />,
            },
            {
              step: "02",
              title: "Crawl & AI extraction",
              body: "Each page is parsed for company, website, location, email, phone, LinkedIn, and decision-maker titles.",
              icon: <Globe size={16} />,
            },
            {
              step: "03",
              title: "Deduplicate & save",
              body: "Save selected rows to create companies and contacts. Existing companies are skipped and logged under Imports.",
              icon: <DatabaseZap size={16} />,
            },
          ].map((item) => (
            <li
              key={item.step}
              className="flex flex-col gap-2.5 rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] p-4"
            >
              <div className="flex items-center justify-between">
                <span className="flex size-8 items-center justify-center rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--muted)] text-[var(--text-primary)]">
                  {item.icon}
                </span>
                <span className="font-mono text-[11px] font-semibold text-[var(--text-muted)]">
                  STEP {item.step}
                </span>
              </div>
              <span className="text-[14px] font-semibold text-[var(--text-primary)]">
                {item.title}
              </span>
              <p className="text-[13px] leading-[1.5] text-[var(--text-secondary)]">
                {item.body}
              </p>
            </li>
          ))}
        </ol>
      </Card>
    </div>
  );
}
