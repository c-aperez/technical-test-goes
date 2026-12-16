import { GET } from "@/app/api/health/live/route";

test("live responde 200 con el estado del servicio", async () => {
  const res = GET();
  expect(res.status).toBe(200);
  const body = await res.json();
  expect(body).toEqual({
    status: "ok",
    service: "prueba-tecnica-goes",
    uptime: expect.any(Number),
  });
  expect(Number.isInteger(body.uptime)).toBe(true);
});

test("live no se cachea", () => {
  expect(GET().headers.get("cache-control")).toBe(
    "no-cache, no-store, must-revalidate",
  );
});
