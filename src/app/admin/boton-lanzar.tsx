"use client";

import { useActionState } from "react";
import { lanzarPregunta, type EstadoLanzamiento } from "./acciones-preguntas";

export function BotonLanzar({ preguntaId }: { preguntaId: string }) {
  const [estado, accion, enviando] = useActionState<EstadoLanzamiento, FormData>(lanzarPregunta, {});

  return (
    <form action={accion} className="accion-pregunta">
      <input type="hidden" name="preguntaId" value={preguntaId} />
      <button type="submit" disabled={enviando}>
        {enviando ? "Lanzando…" : "Lanzar"}
      </button>
      {estado.error && (
        <p className="error" role="alert">
          {estado.error}
        </p>
      )}
    </form>
  );
}
