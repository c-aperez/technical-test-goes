// Identificador del servicio en respuestas de máquina (health, logs).
export const SERVICE_ID = "prueba-tecnica-goes";

// Tiempo activo legible: dos unidades como máximo («3 h 12 min», «2 d 3 h»).
export function formatUptime(seconds: number): string {
  const s = Math.floor(seconds);
  if (s < 60) return `${s} s`;
  const min = Math.floor(s / 60);
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h} h ${min % 60} min`;
  return `${Math.floor(h / 24)} d ${h % 24} h`;
}

// Cloud Run corre en UTC; la hora se muestra en la de Guatemala.
const horaGuatemala = new Intl.DateTimeFormat("es-GT", {
  timeZone: "America/Guatemala",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

export function formatHora(date: Date): string {
  return horaGuatemala.format(date);
}

// GIT_SHA se hornea en la imagen (build-arg); APP_ENV la pone Cloud Run.
export function getBuildInfo(
  env: Record<string, string | undefined> = process.env,
): { version: string; ambiente: string } {
  return {
    version: env.GIT_SHA ? env.GIT_SHA.slice(0, 7) : "sin versión",
    ambiente: env.APP_ENV || "local",
  };
}
