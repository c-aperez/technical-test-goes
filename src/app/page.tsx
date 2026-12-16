import { formatHora, formatUptime, getBuildInfo } from "@/lib/estado";

// Se renderiza en cada visita: si Next la prerenderizara en el build, el
// tiempo activo y la hora quedarían congelados en el momento del build.
export const dynamic = "force-dynamic";

export default function EstadoPage() {
  const ahora = new Date();
  const { version, ambiente } = getBuildInfo();

  return (
    <main className="estado">
      <h1>Prueba Técnica Goes</h1>
      <span className="pill">
        <span className="led" aria-hidden="true" />
        En línea
      </span>
      <p>El sistema está operando con normalidad.</p>

      <dl className="datos">
        <dt>Versión</dt>
        <dd className="mono">{version}</dd>
        <dt>Ambiente</dt>
        <dd>{ambiente}</dd>
        <dt>Tiempo activo</dt>
        <dd>{formatUptime(process.uptime())}</dd>
        <dt>Hora</dt>
        <dd>
          <time dateTime={ahora.toISOString()}>{formatHora(ahora)}</time> (Guatemala)
        </dd>
      </dl>

      <p className="pie">
        Estado JSON: <a href="/api/health/live" className="mono">/api/health/live</a>
      </p>
    </main>
  );
}
