import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

// next/font autohospeda Geist y Geist Mono (se descargan en el build, no en
// cada visita) y los expone como --font-geist-sans / --font-geist-mono;
// globals.css los conecta a --font-ui / --font-mono, como en CoreTrack.
const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Estado · Prueba Técnica Goes",
  description: "Estado del servicio de la Prueba Técnica Goes.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${geistSans.variable} ${geistMono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
