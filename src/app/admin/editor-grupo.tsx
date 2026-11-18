"use client";

import { useState, useTransition, type ReactNode } from "react";
import type { Grupo } from "@/motor/motor";
import {
  agregarVotosHabilitados,
  eliminarGrupo,
  invalidarPuesto,
  renombrarGrupo,
  type EstadoAjusteGrupo,
} from "./acciones-grupos";

type Ajuste = "agregar" | "invalidar" | "renombrar" | "eliminar";

/**
 * Un grupo de la lista, con sus ajustes durante la asamblea. Cada ajuste se abre aparte y se
 * confirma, para que un clic accidental no cambie la representación de un grupo.
 */
export function EditorGrupo({ grupo, puestosQueVotaron }: { grupo: Grupo; puestosQueVotaron: Set<string> }) {
  const [ajuste, setAjuste] = useState<Ajuste | null>(null);
  const [error, setError] = useState<string>();
  const [enviando, iniciar] = useTransition();

  function abrir(nuevo: Ajuste | null) {
    setAjuste(nuevo);
    setError(undefined);
  }

  function enviar(accion: (datos: FormData) => Promise<EstadoAjusteGrupo>) {
    return (datos: FormData) =>
      iniciar(async () => {
        const { error } = await accion(datos);
        if (error) setError(error);
        else abrir(null);
      });
  }

  const comunes = { grupoId: grupo.id, error, enviando, alCancelar: () => abrir(null) };

  return (
    <li>
      <strong>{grupo.nombre}</strong>{" "}
      <span className="suave">
        · {grupo.votosHabilitados} {grupo.votosHabilitados === 1 ? "voto habilitado" : "votos habilitados"}
      </span>
      <div className="codigos">
        {grupo.puestos.map((puesto) => (
          <code key={puesto.id} className="codigo">
            {puesto.codigo}
          </code>
        ))}
      </div>

      {ajuste === null && (
        <div className="acciones-grupo">
          <button type="button" className="secundario" onClick={() => abrir("agregar")}>
            Agregar votos
          </button>
          {/* El motor no deja invalidar el último código; aquí solo se evita ofrecerlo. */}
          {grupo.puestos.length > 1 && (
            <button type="button" className="secundario" onClick={() => abrir("invalidar")}>
              Invalidar un código
            </button>
          )}
          <button type="button" className="secundario" onClick={() => abrir("renombrar")}>
            Renombrar
          </button>
          <button type="button" className="secundario" onClick={() => abrir("eliminar")}>
            Eliminar grupo
          </button>
        </div>
      )}

      {ajuste === "agregar" && (
        <FormularioAjuste {...comunes} accion={enviar(agregarVotosHabilitados)} textoEnviar="Agregar votos">
          <label>
            Votos a agregar
            <input name="cantidad" type="number" min={1} max={50} step={1} defaultValue={1} required />
          </label>
          <p className="suave">
            Se genera un código de puesto nuevo por cada voto. Las preguntas ya lanzadas conservan los votos
            habilitados que tenían al lanzarse.
          </p>
        </FormularioAjuste>
      )}

      {ajuste === "invalidar" && (
        <FormularioAjuste {...comunes} accion={enviar(invalidarPuesto)} textoEnviar="Invalidar código">
          <fieldset className="opciones-invalidar">
            <legend>¿Qué código de puesto invalidar?</legend>
            {grupo.puestos.map((puesto) => (
              <label key={puesto.id}>
                <input type="radio" name="puestoId" value={puesto.id} required />
                <span>
                  Puesto {puesto.numero} · <code className="codigo">{puesto.codigo}</code>
                  {puestosQueVotaron.has(puesto.id) && <span className="suave"> · ya votó en una pregunta abierta</span>}
                </span>
              </label>
            ))}
          </fieldset>
          <p className="suave">
            El código deja de servir de inmediato, también en las preguntas abiertas. Sus votos ya emitidos se
            conservan.
          </p>
        </FormularioAjuste>
      )}

      {ajuste === "renombrar" && (
        <FormularioAjuste {...comunes} accion={enviar(renombrarGrupo)} textoEnviar="Guardar nombre">
          <label>
            Nombre del grupo
            <input name="nombre" required maxLength={80} autoComplete="off" defaultValue={grupo.nombre} />
          </label>
        </FormularioAjuste>
      )}

      {ajuste === "eliminar" && (
        <FormularioAjuste {...comunes} accion={enviar(eliminarGrupo)} textoEnviar="Sí, eliminar">
          <p>
            ¿Eliminar {grupo.nombre} y sus códigos de puesto? Solo es posible si todavía no ha votado en ninguna
            pregunta.
          </p>
        </FormularioAjuste>
      )}
    </li>
  );
}

function FormularioAjuste({
  grupoId,
  accion,
  textoEnviar,
  error,
  enviando,
  alCancelar,
  children,
}: {
  grupoId: string;
  accion: (datos: FormData) => void;
  textoEnviar: string;
  error?: string;
  enviando: boolean;
  alCancelar: () => void;
  children: ReactNode;
}) {
  return (
    <form action={accion} className="confirmacion ajuste-grupo">
      <input type="hidden" name="grupoId" value={grupoId} />
      {children}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <div className="fila-botones">
        <button type="button" className="secundario" disabled={enviando} onClick={alCancelar}>
          Cancelar
        </button>
        <button type="submit" disabled={enviando}>
          {enviando ? "Guardando…" : textoEnviar}
        </button>
      </div>
    </form>
  );
}
