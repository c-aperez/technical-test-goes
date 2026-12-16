// Liveness probe — lo consulta GCP (Cloud Run) para saber si el contenedor
// responde, y sirve de estado JSON para quien evalúe el servicio.
//
// Debe ser MÍNIMO: solo confirma que el proceso responde. Este servicio no
// tiene dependencias externas, así que no existe un readiness aparte.
//
// Sin auth, sin cookies. Público.

import { NextResponse } from "next/server";
import { SERVICE_ID } from "@/lib/estado";

// Runtime Node.js (no edge): `process.uptime()` no existe en edge.
export const runtime = "nodejs";

// Sin caché: cada consulta tiene que reflejar el estado actual.
export const dynamic = "force-dynamic";

export function GET() {
  return NextResponse.json(
    {
      status: "ok",
      service: SERVICE_ID,
      uptime: Math.round(process.uptime()),
    },
    {
      status: 200,
      // Un proxy o CDN que cachee esto reportaría un estado viejo.
      headers: { "Cache-Control": "no-cache, no-store, must-revalidate" },
    },
  );
}
