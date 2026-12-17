import "server-only";

import { countNewMessages } from "@/server/db/contact";
import { countActiveWorkstreams } from "@/server/db/workstreams";

import { type Actor, allow } from "./actor";
import { countTasks, listTasks } from "./tasks";

/** What the dashboard opens with. Grows with each module. */
export async function getOverview(actor: Actor) {
  allow(actor, "owner");
  const [upcoming, open, overdue, newMessages, activeWorkstreams] =
    await Promise.all([
      listTasks(actor, "week"),
      countTasks(actor, "open"),
      countTasks(actor, "overdue"),
      countNewMessages(),
      countActiveWorkstreams(),
    ]);
  return {
    /** Late, due today, or due in the 7 days after it. */
    upcoming,
    counts: { open, overdue, newMessages, activeWorkstreams },
  };
}
