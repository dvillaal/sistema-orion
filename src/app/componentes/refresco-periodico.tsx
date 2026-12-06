"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Vuelve a pedir la página al servidor cada pocos segundos (páginas públicas, sin sesión). */
export function RefrescoPeriodico({ cadaMs = 10000 }: { cadaMs?: number }) {
  const router = useRouter();
  useEffect(() => {
    const intervalo = setInterval(() => { if (!document.hidden) router.refresh(); }, cadaMs);
    return () => clearInterval(intervalo);
  }, [router, cadaMs]);
  return null;
}
