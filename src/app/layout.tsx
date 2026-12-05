import type { Metadata, Viewport } from "next";
import { Jost } from "next/font/google";
import "./globals.css";

/** El diseño usa Futura Std (de pago); Jost es su equivalente libre. */
const jost = Jost({ subsets: ["latin"], weight: ["400", "500", "700"], variable: "--fuente" });

const DESCRIPCION = "Sistema IMPULSO: votaciones de la Asamblea Regional Rover.";

/**
 * Dirección pública para los enlaces absolutos de las imágenes al compartir (WhatsApp y redes
 * descargan la imagen desde aquí). En Vercel es el dominio propio: la variable automática de
 * Vercel apunta a sistema-orion.vercel.app, que no sirve el sitio. En local, localhost.
 */
const URL_SITIO = process.env.VERCEL ? "https://sistemaorion.antioquiascout.org" : "http://localhost:3000";

// Íconos e imagen para compartir: archivos icon.png, apple-icon.png, favicon.ico,
// opengraph-image.jpg y twitter-image.jpg de esta carpeta (Next.js los enlaza solo).
export const metadata: Metadata = {
  metadataBase: new URL(URL_SITIO),
  title: "Sistema IMPULSO",
  description: DESCRIPCION,
  applicationName: "Sistema IMPULSO",
  openGraph: {
    type: "website",
    locale: "es_CO",
    siteName: "Sistema IMPULSO",
    title: "Sistema IMPULSO · Asamblea Regional Rover",
    description: DESCRIPCION,
  },
  twitter: {
    card: "summary_large_image",
    title: "Sistema IMPULSO · Asamblea Regional Rover",
    description: DESCRIPCION,
  },
};

export const viewport: Viewport = {
  themeColor: "#4d006e",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={jost.variable}>
      <body>{children}</body>
    </html>
  );
}
