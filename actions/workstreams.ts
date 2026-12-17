"use server";

import {
  createWorkstreamInput,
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
