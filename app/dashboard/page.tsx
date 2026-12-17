import type { Metadata } from "next";
import Link from "next/link";

import { Empty, Panel } from "@/components/dashboard/panel";
import { TaskList } from "@/components/dashboard/task-list";
import { container } from "@/components/ui/layout";
import { PageIntro } from "@/components/ui/page-intro";
import { SectionLabel } from "@/components/ui/section-label";
import { StatTiles } from "@/components/ui/stat-tiles";
import { pad } from "@/lib/utils/format";
import { requireOwner } from "@/server/auth/owner";
import { getOverview } from "@/server/services/overview";
import { listWorkstreams } from "@/server/services/workstreams";

export const metadata: Metadata = { title: "Dashboard" };
export const instant = false;

export default async function DashboardPage() {
  const owner = await requireOwner();
  const [{ upcoming, counts }, areas] = await Promise.all([
    getOverview(owner),
    listWorkstreams(owner),
  ]);

  return (
    <div className={`${container} flex flex-col gap-8`}>
      <div className="flex flex-col gap-4">
        <PageIntro
          eyebrow={
            <SectionLabel name="Dashboard.home" command="status --all" />
          }
          title="Command center"
          text="What is late, what is due this week, and who wrote to you."
        />
      </div>
      <StatTiles
        className="grid-cols-2 gap-4 lg:grid-cols-4"
        stats={[
          { label: "OVERDUE", value: pad(counts.overdue), tone: "text" },
          { label: "OPEN_TASKS", value: pad(counts.open), tone: "signal" },
          {
            label: "WORKSTREAMS",
            value: pad(counts.activeWorkstreams),
            tone: "neuron",
          },
          {
            label: "NEW_MESSAGES",
            value: pad(counts.newMessages),
            tone: "neuron",
          },
        ]}
      />
      <Panel title="DUE // NEXT 7 DAYS">
        {upcoming.length ? (
          <TaskList tasks={upcoming} areas={areas} />
        ) : (
          <Empty>Nothing is due this week.</Empty>
        )}
        <Link
          href="/dashboard/tasks"
          className="self-start font-mono text-label-md text-neuron hover:text-signal"
        >
          All tasks
        </Link>
      </Panel>
    </div>
  );
}
