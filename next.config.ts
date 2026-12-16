import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Build standalone para Docker: genera `.next/standalone/server.js` con
  // solo las dependencias de runtime, sin `node_modules` completo en la imagen.
  output: "standalone",

  // No anunciar el framework en `X-Powered-By` (menos fingerprinting).
  poweredByHeader: false,

  // Headers de seguridad básicos en toda respuesta (página y API).
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
        ],
      },
    ];
  },

  turbopack: {
    // Raíz explícita: sin esto Turbopack la infiere buscando lockfiles hacia
    // arriba y puede tomar un directorio padre (pasó en CoreTrack).
    root: __dirname,
  },
};

export default nextConfig;
