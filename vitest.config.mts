import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    // Vitest 4 resuelve los `paths` de tsconfig (alias `@/*`) de forma nativa.
    tsconfigPaths: true,
  },
  test: {
    globals: true,
    environment: "node",
    include: ["tests/**/*.test.ts"],
  },
});
