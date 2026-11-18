"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const CADA_MS = 3000;
/** Deja de actualizar un poco antes de que venza la sesión, para no caer en la pantalla de ingreso. */
const MARGEN_VENCIMIENTO_MS = 10_000;

/**
 * Vuelve a pedir la página al servidor cada pocos segundos: muestra el avance en vivo y las
 * preguntas que lance o cierre otro administrador. Conserva lo escrito en los formularios.
 * Cuando la sesión está por vencer se detiene y lo avisa, en vez de mostrar el formulario de
 * contraseña (importante en la vista de proyección).
 */
export function ActualizacionAutomatica({ sesionVenceEn }: { sesionVenceEn: number }) {
  const router = useRouter();
  const [vencida, setVencida] = useState(false);

  useEffect(() => {
    const intervalo = setInterval(() => {
      if (Date.now() >= sesionVenceEn - MARGEN_VENCIMIENTO_MS) {
        clearInterval(intervalo);
        setVencida(true);
        return;
      }
      router.refresh();
    }, CADA_MS);
    return () => clearInterval(intervalo);
  }, [router, sesionVenceEn]);

  if (!vencida) return null;
  return (
    <p className="error" role="alert">
      La sesión de administrador venció y esta pantalla dejó de actualizarse. Vuelve a ingresar desde el panel.
    </p>
  );
}
