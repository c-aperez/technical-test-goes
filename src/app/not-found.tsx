import Link from "next/link";

export default function NotFound() {
  return (
    <main className="estado">
      <h1>Página no encontrada</h1>
      <p>La dirección que buscas no existe en este servicio.</p>
      <p className="pie">
        <Link href="/">Ver el estado del sistema</Link>
      </p>
    </main>
  );
}
