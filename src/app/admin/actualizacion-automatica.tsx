"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/**
 * Vuelve a pedir el panel al servidor cada pocos segundos: muestra el avance en vivo y las
 * preguntas que lance o cierre otro administrador. Conserva lo escrito en los formularios.
 */
const CADA_MS = 3000;

export function ActualizacionAutomatica() {
  const router = useRouter();
  useEffect(() => {
    const intervalo = setInterval(() => router.refresh(), CADA_MS);
    return () => clearInterval(intervalo);
  }, [router]);
  return null;
}
