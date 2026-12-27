import "server-only";

import { countNewMessages } from "@/server/db/contact";
import { countActiveWorkstreams } from "@/server/db/workstreams";

import { type Actor, allow } from "./actor";
import { listProjects } from "./projects";
import { countTasks, listTasks } from "./tasks";

/** What the dashboard opens with. Grows with each module. */
export async function getOverview(actor: Actor) {
  allow(actor, "owner");
  const [upcoming, open, overdue, newMessages, activeWorkstreams, projects] =
    await Promise.all([
      listTasks(actor, "week"),
      countTasks(actor, "open"),
      countTasks(actor, "overdue"),
      countNewMessages(),
      countActiveWorkstreams(),
      listProjects(actor),
    ]);
  return {
    /** Late, due today, or due in the 7 days after it. */
    upcoming,
    /** Active projects that nobody touched for too long. */
    staleProjects: projects.filter((project) => project.stale),
    counts: {
      open,
      overdue,
      newMessages,
      activeWorkstreams,
      projects: projects.length,
    },
  };
}
