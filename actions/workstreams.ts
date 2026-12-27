"use server";

import {
  createWorkstreamInput,
  projectWorkstreamInput,
  updateWorkstreamInput,
} from "@/lib/schemas/work";
import { ownerAction } from "@/server/auth/action";
import * as workstreams from "@/server/services/workstreams";

export const createWorkstream = ownerAction(
  {
    action: "workstream.create",
    schema: createWorkstreamInput,
    entity: "Workstream",
  },
  (input, owner) => workstreams.createWorkstream(owner, input),
);

export const updateWorkstream = ownerAction(
  {
    action: "workstream.update",
    schema: updateWorkstreamInput,
    entity: "Workstream",
  },
  (input, owner) => workstreams.updateWorkstream(owner, input),
);

export const linkProject = ownerAction(
  {
    action: "project.link-workstream",
    schema: projectWorkstreamInput,
    entity: "Project",
  },
  (input, owner) => workstreams.linkProject(owner, input),
);

export const unlinkProject = ownerAction(
  {
    action: "project.unlink-workstream",
    schema: projectWorkstreamInput,
    entity: "Project",
  },
  (input, owner) => workstreams.unlinkProject(owner, input),
);
