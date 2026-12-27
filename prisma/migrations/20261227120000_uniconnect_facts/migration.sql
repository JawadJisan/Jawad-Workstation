-- The facts about UniConnect, from its repository and its live site. Anything
-- already typed on the dashboard stays as it is.
UPDATE "Project"
SET
  "summary" = 'A club platform for university departments: memberships, events, announcements, blood donation and an AI assistant, with one account and five roles.',
  "role" = COALESCE("role", 'Full-stack developer'),
  "stack" = CASE
    WHEN cardinality("stack") = 0
    THEN ARRAY['TypeScript', 'Next.js', 'Express', 'PostgreSQL', 'Prisma', 'Redis', 'BullMQ', 'Better Auth', 'Gemini']
    ELSE "stack"
  END,
  "updatedAt" = now()
WHERE "slug" = 'uniconnect' AND "summary" = '';

INSERT INTO "Link" ("id", "kind", "url", "projectId")
SELECT 'uniconnect-' || lower(new."kind"), new."kind"::"LinkKind", new."url", project."id"
FROM "Project" project
CROSS JOIN (VALUES
  ('LIVE', 'https://uni-connect-ist.vercel.app'),
  ('REPO', 'https://github.com/JawadJisan/UniConnect')
) AS new ("kind", "url")
WHERE project."slug" = 'uniconnect'
  AND NOT EXISTS (
    SELECT 1 FROM "Link" old
    WHERE old."projectId" = project."id" AND old."kind" = new."kind"::"LinkKind"
  );
