import type { Metadata } from "next";
import { Jost } from "next/font/google";
import "./globals.css";

/** El diseño usa Futura Std (de pago); Jost es su equivalente libre. */
const jost = Jost({ subsets: ["latin"], weight: ["400", "500", "700"], variable: "--fuente" });

export const metadata: Metadata = {
  title: "Sistema Orión",
  description: "Plataforma Electoral ARR · Asamblea Regional Rover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={jost.variable}>
      <body>{children}</body>
    </html>
  );
}
