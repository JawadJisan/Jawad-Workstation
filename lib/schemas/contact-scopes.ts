/**
 * The choices in the contact form. The values match the ContactScope enum in
 * Prisma. Kept apart from contact.ts so the browser doesn't download Zod.
 */
export const contactScopes = [
  { value: "WORK", label: "Work" },
  { value: "RESEARCH", label: "Research" },
  { value: "TEACHING", label: "Teaching" },
  { value: "GENERAL", label: "General" },
] as const;
