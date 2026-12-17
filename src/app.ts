import type { IncomingMessage, ServerResponse } from "node:http";

// Map y no objeto literal: un id como "__proto__" o "toString" no resuelve a nada.
const tramites = new Map([
  ["TRM-0001", { estado: "recibido", actualizado: "2026-12-10T15:00:00Z" }],
  ["TRM-0002", { estado: "en_revision", actualizado: "2026-12-12T09:15:00Z" }],
  ["TRM-0003", { estado: "aprobado", actualizado: "2026-12-14T11:30:00Z" }],
  ["TRM-0004", { estado: "rechazado", actualizado: "2026-12-15T16:45:00Z" }],
  ["TRM-0005", { estado: "cancelado", actualizado: "2026-12-16T16:45:00Z" }],
]);

function json(res: ServerResponse, status: number, body: unknown, headers: Record<string, string> = {}) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    ...headers,
  });
  res.end(JSON.stringify(body));
}

export function app(req: IncomingMessage, res: ServerResponse) {
  if (req.method !== "GET" && req.method !== "HEAD") {
    return json(res, 405, { error: "metodo_no_permitido" }, { Allow: "GET, HEAD" });
  }

  const { pathname } = new URL(req.url ?? "/", "http://localhost");

  if (pathname === "/health") return json(res, 200, { status: "ok" });

  const id = pathname.match(/^\/tramites\/([^/]+)$/)?.[1];
  if (id) {
    const tramite = tramites.get(id);
    return tramite
      ? json(res, 200, { id, ...tramite })
      : json(res, 404, { error: "tramite_no_encontrado" });
  }

  json(res, 404, { error: "no_encontrado" });
}
