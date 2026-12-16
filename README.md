# Prueba Técnica Goes

## Qué es

Una API mínima en JSON con dos endpoints:

- **`GET /health`**: indica que el servicio está vivo. Responde `{"status":"ok"}`.
- **`GET /tramites/{id}`**: devuelve el estado de un trámite, por ejemplo
  `{"id":"TRM-0002","estado":"en_revision","actualizado":"2026-12-12T09:15:00Z"}`.
  Si el trámite no existe, responde 404.

Los trámites son un conjunto fijo en memoria (`TRM-0001` a `TRM-0004`). No hay
base de datos, autenticación ni dependencias externas.

## Para qué se hace

Para la Prueba Técnica Goes, donde lo que se evalúa es la plataforma y no la
aplicación. Por eso la API es lo más simple posible: su trabajo es darle a la
plataforma algo real que construir, probar, desplegar en Google Cloud y vigilar
mediante `/health`.

## Tecnologías

| Capa | Tecnología |
|---|---|
| Runtime | Node.js 24 LTS, con el servidor HTTP nativo (`node:http`) |
| Lenguaje | TypeScript, ejecutado directamente por Node, sin paso de compilación |
| Dependencias | Ninguna en producción; `typescript` solo para la verificación de tipos |
| Pruebas | Test runner nativo de Node (`node --test`) |
| Contenedor | Docker multi-etapa sobre `node:24-slim` fijado por digest: una etapa corre el typecheck y las pruebas, la final solo lleva el código y corre como usuario no-root |
| Nube | Google Cloud Platform: Cloud Run |
