/**
 * Names for cached public data. An action that changes the data expires the
 * tag, and the pages that used it are rebuilt at their next visit.
 */
export const cacheTags = {
  projects: "projects",
} as const;

export type CacheTag = (typeof cacheTags)[keyof typeof cacheTags];
