import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier/flat";

/** Keeps the 4 layers one-directional: UI → entry points → services → db. */
function layer(files, rules) {
  return {
    files,
    rules: {
      "@typescript-eslint/no-restricted-imports": [
        "error",
        {
          patterns: rules.map(({ group, message }) => ({ group, message })),
        },
      ],
    },
  };
}

const prismaClient = {
  group: ["**/generated/**", "@prisma/*", "pg"],
  message: "Only server/db may use the Prisma client.",
};
const database = {
  group: ["**/server/db/*"],
  message: "Only services may use repositories.",
};
const integrations = {
  group: ["**/server/integrations/*"],
  message: "Only services may call outside providers.",
};

const auth = {
  group: ["**/server/auth/*"],
  message: "Only pages, actions and route handlers check who is signed in.",
};

const framework = {
  group: ["react", "react-dom", "next", "next/*"],
  message: "Services know nothing about HTTP or React.",
};

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  layer(
    ["{app,actions}/**/*.{ts,tsx}"],
    [prismaClient, database, integrations],
  ),
  layer(
    ["components/**/*.{ts,tsx}"],
    [prismaClient, database, integrations, auth],
  ),
  layer(
    ["{lib,content}/**/*.{ts,tsx}"],
    [
      {
        group: ["**/server/**"],
        message: "Shared code can't depend on the server.",
      },
      prismaClient,
    ],
  ),
  layer(["server/services/**/*.ts"], [prismaClient, auth, framework]),
  // The cached public reads. This entry replaces the one above for them.
  layer(
    ["server/services/public-*.ts"],
    [
      prismaClient,
      auth,
      // Without "next" itself: nothing below a blocked name can be allowed.
      { ...framework, group: ["react", "react-dom", "next/*", "!next/cache"] },
    ],
  ),
  layer(
    ["server/{db,integrations}/**/*.ts"],
    [
      {
        group: [
          "**/server/services/*",
          "**/server/auth/*",
          "react",
          "next",
          "next/*",
        ],
        message: "This layer can't depend on the layers above it.",
      },
    ],
  ),
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Playwright output
    "playwright-report/**",
    "test-results/**",
    "blob-report/**",
    // Prisma client and the local database
    "server/db/generated/**",
    ".postgres/**",
    // Agent skills installed from other repositories (skills-lock.json)
    ".claude/skills/**",
  ]),
  // Must stay last: turns off ESLint rules that conflict with Prettier.
  prettier,
]);

export default eslintConfig;
