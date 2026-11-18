"use client";

import { useActionState } from "react";
import { registrarGrupo, type EstadoRegistroGrupo } from "./acciones-grupos";

export function FormularioGrupo() {
  const [estado, accion, enviando] = useActionState<EstadoRegistroGrupo, FormData>(registrarGrupo, {});

  return (
    <form action={accion} className="tarjeta">
      <h2>Registrar grupo</h2>
      <div className="fila-campos">
        <label className="crece">
          Nombre del grupo
          <input
            name="nombre"
            required
            maxLength={80}
            autoComplete="off"
            defaultValue={estado.valores?.nombre ?? ""}
          />
        </label>
        <label>
          Votos habilitados
          <input
            name="votosHabilitados"
            type="number"
            min={1}
            step={1}
            required
            defaultValue={estado.valores?.votosHabilitados ?? "1"}
          />
        </label>
      </div>
      {estado.error && (
        <p className="error" role="alert">
          {estado.error}
        </p>
      )}
      {estado.grupoRegistrado && !estado.error && (
        <p className="exito" role="status">
          Grupo {estado.grupoRegistrado} registrado.
        </p>
      )}
      <button type="submit" disabled={enviando}>
        {enviando ? "Registrando…" : "Registrar grupo"}
      </button>
    </form>
  );
}
