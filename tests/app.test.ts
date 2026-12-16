import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { app } from "../src/app.ts";

const server = createServer(app);
let base = "";

before(async () => {
  await new Promise<void>((listo) => server.listen(0, listo));
  base = `http://localhost:${(server.address() as AddressInfo).port}`;
});

after(() => server.close());

test("GET /health responde ok", async () => {
  const res = await fetch(`${base}/health`);
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { status: "ok" });
});

test("GET /tramites/:id devuelve el estado del trámite", async () => {
  const res = await fetch(`${base}/tramites/TRM-0002`);
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), {
    id: "TRM-0002",
    estado: "en_revision",
    actualizado: "2026-12-12T09:15:00Z",
  });
});

test("un trámite inexistente da 404 sin repetir el id recibido", async () => {
  const res = await fetch(`${base}/tramites/TRM-9999`);
  assert.equal(res.status, 404);
  const texto = await res.text();
  assert.deepEqual(JSON.parse(texto), { error: "tramite_no_encontrado" });
  assert.ok(!texto.includes("TRM-9999"));
});

test("un id con nombre de propiedad heredada no resuelve", async () => {
  for (const id of ["__proto__", "constructor", "toString"]) {
    assert.equal((await fetch(`${base}/tramites/${id}`)).status, 404, id);
  }
});

test("una ruta desconocida da 404", async () => {
  const res = await fetch(`${base}/no-existe`);
  assert.equal(res.status, 404);
  assert.deepEqual(await res.json(), { error: "no_encontrado" });
});

test("un método distinto de GET da 405", async () => {
  const res = await fetch(`${base}/health`, { method: "POST" });
  assert.equal(res.status, 405);
  assert.equal(res.headers.get("allow"), "GET, HEAD");
});

test("las respuestas son JSON y no se cachean", async () => {
  const res = await fetch(`${base}/tramites/TRM-0001`);
  assert.equal(res.headers.get("content-type"), "application/json; charset=utf-8");
  assert.equal(res.headers.get("cache-control"), "no-store");
  assert.equal(res.headers.get("x-content-type-options"), "nosniff");
});
