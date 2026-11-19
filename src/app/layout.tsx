import type { Metadata, Viewport } from "next";
import { Jost } from "next/font/google";
import "./globals.css";

/** El diseño usa Futura Std (de pago); Jost es su equivalente libre. */
const jost = Jost({ subsets: ["latin"], weight: ["400", "500", "700"], variable: "--fuente" });

const DESCRIPCION = "Plataforma Electoral ARR: votaciones de la Asamblea Regional Rover.";

/**
 * Dirección pública para los enlaces absolutos de las imágenes al compartir. En Vercel se usa
 * el dominio de producción (variable que Vercel define sola); en local, localhost.
 */
const URL_SITIO = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : "http://localhost:3000";

// Íconos e imagen para compartir: archivos icon.png, apple-icon.png, favicon.ico,
// opengraph-image.jpg y twitter-image.jpg de esta carpeta (Next.js los enlaza solo).
export const metadata: Metadata = {
  metadataBase: new URL(URL_SITIO),
  title: "Sistema Orión",
  description: DESCRIPCION,
  applicationName: "Sistema Orión",
  openGraph: {
    type: "website",
    locale: "es_CO",
    siteName: "Sistema Orión",
    title: "Sistema Orión · Plataforma Electoral ARR",
    description: DESCRIPCION,
  },
  twitter: {
    card: "summary_large_image",
    title: "Sistema Orión · Plataforma Electoral ARR",
    description: DESCRIPCION,
  },
};

export const viewport: Viewport = {
  themeColor: "#051a3d",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={jost.variable}>
      <body>{children}</body>
    </html>
  );
}
