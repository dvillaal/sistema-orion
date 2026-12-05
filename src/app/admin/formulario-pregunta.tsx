"use client";

import { useActionState } from "react";
import { crearPregunta, type EstadoCreacionPregunta } from "./acciones-preguntas";

export function FormularioPregunta() {
  const [estado, accion, enviando] = useActionState<EstadoCreacionPregunta, FormData>(crearPregunta, {});

  return (
    <form action={accion} className="tarjeta">
      <h2>Nueva pregunta</h2>
      <label>
        Enunciado
        <input
          name="enunciado"
          required
          maxLength={300}
          autoComplete="off"
          defaultValue={estado.valores?.enunciado ?? ""}
        />
      </label>
      <label>
        Opciones <span className="suave">(una por línea, mínimo dos para lanzar)</span>
        <textarea
          name="opciones"
          rows={4}
          required
          defaultValue={estado.valores?.opciones ?? ""}
          placeholder={"Sí\nNo\nAbstención"}
        />
      </label>
      <label className="casilla">
        <input type="checkbox" name="multiple" />
        <span>
          Selección múltiple <span className="suave">(cada puesto puede elegir varias opciones)</span>
        </span>
      </label>
      {estado.error && (
        <p className="error" role="alert">
          {estado.error}
        </p>
      )}
      {estado.preguntaCreada && !estado.error && (
        <p className="exito" role="status">
          Pregunta creada en Borrador.
        </p>
      )}
      <button type="submit" disabled={enviando}>
        {enviando ? "Creando…" : "Crear pregunta"}
      </button>
    </form>
  );
}
