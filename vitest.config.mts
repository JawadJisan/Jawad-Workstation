import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    projects: [
      {
        plugins: [react()],
        // Vite 8 resolves the "@/*" alias from tsconfig.json natively.
        resolve: { tsconfigPaths: true },
        test: {
          name: "unit",
          environment: "jsdom",
          include: ["tests/unit/**/*.test.{ts,tsx}"],
        },
      },
      {
        resolve: {
          tsconfigPaths: true,
          // The real package throws outside a React Server build.
          alias: { "server-only": "/tests/integration/server-only.ts" },
        },
        test: {
          name: "integration",
          environment: "node",
          include: ["tests/integration/**/*.test.ts"],
          globalSetup: "tests/integration/global-setup.ts",
          // All files share one database.
          fileParallelism: false,
        },
      },
    ],
  },
});
