"use client";

import { useActionState, useState } from "react";
import { cerrarPregunta, type EstadoAccionPregunta } from "./acciones-preguntas";

/** Cerrar es irreversible, así que pide confirmación en dos pasos. */
export function BotonCerrar({ preguntaId }: { preguntaId: string }) {
  const [confirmando, setConfirmando] = useState(false);
  const [estado, accion, enviando] = useActionState<EstadoAccionPregunta, FormData>(cerrarPregunta, {});

  if (!confirmando) {
    return (
      <div className="accion-pregunta">
        <button type="button" className="secundario" onClick={() => setConfirmando(true)}>
          Cerrar pregunta
        </button>
        {estado.error && (
          <p className="error" role="alert">
            {estado.error}
          </p>
        )}
      </div>
    );
  }

  return (
    <form action={accion} className="confirmacion">
      <input type="hidden" name="preguntaId" value={preguntaId} />
      <p>¿Cerrar esta pregunta? Ya no se podrá votar y no se puede reabrir.</p>
      {estado.error && (
        <p className="error" role="alert">
          {estado.error}
        </p>
      )}
      <div className="fila-botones">
        <button type="button" className="secundario" disabled={enviando} onClick={() => setConfirmando(false)}>
          Cancelar
        </button>
        <button type="submit" disabled={enviando}>
          {enviando ? "Cerrando…" : "Sí, cerrar"}
        </button>
      </div>
    </form>
  );
}
