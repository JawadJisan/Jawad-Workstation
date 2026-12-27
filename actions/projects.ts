"use server";

import { cacheTags } from "@/lib/cache-tags";
import { idInput } from "@/lib/schemas/auth";
import {
  addLinkInput,
  createProjectInput,
  updateProjectInput,
  visibilityInput,
} from "@/lib/schemas/work";
import { ownerAction } from "@/server/auth/action";
import * as projects from "@/server/services/projects";

/** Every change may be visible on the public pages. */
const tags = [cacheTags.projects];

// A new project is private, so no public page changes.
export const createProject = ownerAction(
  { action: "project.create", schema: createProjectInput, entity: "Project" },
  (input, owner) => projects.createProject(owner, input),
);

export const updateProject = ownerAction(
  {
    action: "project.update",
    schema: updateProjectInput,
    entity: "Project",
    tags,
  },
  (input, owner) => projects.updateProject(owner, input),
);

export const setVisibility = ownerAction(
  {
    action: "project.visibility",
    schema: visibilityInput,
    entity: "Project",
    tags,
  },
  (input, owner) => projects.setVisibility(owner, input),
);

export const archiveProject = ownerAction(
  { action: "project.archive", schema: idInput, entity: "Project", tags },
  (input, owner) => projects.setProjectArchived(owner, input, true),
);

export const restoreProject = ownerAction(
  { action: "project.restore", schema: idInput, entity: "Project", tags },
  (input, owner) => projects.setProjectArchived(owner, input, false),
);

export const deleteProject = ownerAction(
  {
    action: "project.delete",
    schema: idInput,
    entity: "Project",
    stepUp: true,
    tags,
  },
  (input, owner) => projects.deleteProject(owner, input),
);

export const addLink = ownerAction(
  {
    action: "project.add-link",
    schema: addLinkInput,
    entity: "Project",
    tags,
  },
  (input, owner) => projects.addLink(owner, input),
);

export const removeLink = ownerAction(
  { action: "project.remove-link", schema: idInput, entity: "Link", tags },
  (input, owner) => projects.removeLink(owner, input),
);
