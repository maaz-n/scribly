import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Forward slashes so the alias replacement stays valid on Windows.
const root = path.dirname(fileURLToPath(import.meta.url)).replace(/\\/g, "/");

export default defineConfig({
  test: {
    environment: "node",
    include: ["test/**/*.test.ts"],
    setupFiles: ["test/setup.ts"],
  },
  resolve: {
    alias: [
      // `server-only` throws outside a Next server build; stub it in tests.
      { find: "server-only", replacement: `${root}/test/stubs/server-only.ts` },
      // Mirror tsconfig's "@/*": ["./*"] — Vitest does not read tsconfig paths.
      { find: /^@\//, replacement: `${root}/` },
    ],
  },
});
