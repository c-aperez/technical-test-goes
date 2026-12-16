import { formatHora, formatUptime, getBuildInfo } from "@/lib/estado";

test.each([
  [0, "0 s"],
  [59, "59 s"],
  [60, "1 min"],
  [3599, "59 min"],
  [3600, "1 h 0 min"],
  [11520, "3 h 12 min"],
  [86400, "1 d 0 h"],
  [183600, "2 d 3 h"],
])("formatUptime(%i) = %s", (segundos, esperado) => {
  expect(formatUptime(segundos)).toBe(esperado);
});

test("formatHora usa la hora de Guatemala", () => {
  expect(formatHora(new Date("2026-12-16T21:40:00Z"))).toBe("16/12/2026, 15:40");
});

test("getBuildInfo sin variables muestra los valores por defecto", () => {
  expect(getBuildInfo({})).toEqual({ version: "sin versión", ambiente: "local" });
});

test("getBuildInfo recorta el SHA a 7 caracteres", () => {
  expect(getBuildInfo({ GIT_SHA: "a1b2c3d4e5f6", APP_ENV: "producción" })).toEqual({
    version: "a1b2c3d",
    ambiente: "producción",
  });
});
