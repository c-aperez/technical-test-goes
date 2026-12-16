import { createServer } from "node:http";
import { app } from "./app.ts";

const port = Number(process.env.PORT) || 8080;

const server = createServer(app).listen(port, () => {
  console.log(`prueba-tecnica-goes escuchando en el puerto ${port}`);
});

// Como PID 1 en el contenedor, node ignora SIGTERM si no lo maneja; Cloud Run lo envía al escalar o desplegar.
for (const senal of ["SIGTERM", "SIGINT"]) {
  process.on(senal, () => server.close(() => process.exit(0)));
}
