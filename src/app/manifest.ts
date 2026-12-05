import type { MetadataRoute } from "next";

/** Para "Agregar a la pantalla de inicio" en el celular. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Sistema IMPULSO · Asamblea Regional Rover",
    short_name: "Sistema IMPULSO",
    description: "Votaciones de la Asamblea Regional Rover.",
    start_url: "/",
    display: "standalone",
    background_color: "#4d006e",
    theme_color: "#4d006e",
    lang: "es",
    icons: [
      { src: "/icono-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icono-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
