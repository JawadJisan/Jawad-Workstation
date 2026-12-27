-- UniConnect was a file in content/projects until now. This keeps its public
-- page online after the first deploy. Its facts are filled in on the dashboard.
INSERT INTO "Project"
  ("id", "slug", "name", "type", "status", "visibility", "tags", "stack", "updatedAt")
VALUES
  ('uniconnect', 'uniconnect', 'UniConnect', 'APP', 'ACTIVE', 'PUBLIC', '{}', '{}', now())
ON CONFLICT DO NOTHING;
