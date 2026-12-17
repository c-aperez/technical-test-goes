import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const server = fileURLToPath(new URL("../src/server.ts", import.meta.url));

test("el servidor no arranca sin API_KEY", () => {
  const { API_KEY: _omitida, ...env } = process.env;
  const r = spawnSync(process.execPath, [server], { env: { ...env, PORT: "0" }, encoding: "utf8", timeout: 3000 });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /API_KEY/);
});
