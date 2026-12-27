import "server-only";

import type { Areas } from "@/lib/utils/areas";

import { type Actor, allow } from "./actor";
import { listProjects } from "./projects";
import { listWorkstreams } from "./workstreams";

const short = ({ id, name }: { id: string; name: string }) => ({ id, name });

/** The current workstreams and projects, to choose from in a form. */
export async function listAreas(actor: Actor): Promise<Areas> {
  allow(actor, "owner");
  const [workstreams, projects] = await Promise.all([
    listWorkstreams(actor),
    listProjects(actor),
  ]);
  return { workstreams: workstreams.map(short), projects: projects.map(short) };
}
