"use client";

import { useState, useTransition, type ReactNode } from "react";
import type { Pregunta } from "@/motor/motor";
import { duplicarPregunta, editarPregunta, eliminarPregunta, type EstadoAccionPregunta } from "./acciones-preguntas";

type Modo = "ver" | "editar" | "eliminar";

/** Ejecuta una acción de servidor y avisa si terminó bien; guarda el error para mostrarlo. */
function useAccion(alTerminar?: () => void) {
  const [error, setError] = useState<string>();
  const [enviando, iniciar] = useTransition();
  function enviar(accion: (datos: FormData) => Promise<EstadoAccionPregunta>) {
    return (datos: FormData) =>
      iniciar(async () => {
        const { error } = await accion(datos);
        setError(error);
        if (!error) alTerminar?.();
      });
  }
  return { error, enviando, enviar, limpiar: () => setError(undefined) };
}

function MensajeError({ error }: { error?: string }) {
  return error ? (
    <p className="error" role="alert">
      {error}
    </p>
  ) : null;
}

/**
 * Las opciones de una pregunta en Borrador (children), con los botones para editarla o eliminarla.
 * Al editar, la lista se reemplaza por el formulario de edición.
 */
export function EditorPregunta({ pregunta, children }: { pregunta: Pregunta; children: ReactNode }) {
  const [modo, setModo] = useState<Modo>("ver");
  const { error, enviando, enviar, limpiar } = useAccion(() => setModo("ver"));

  function cambiarModo(nuevo: Modo) {
    limpiar();
    setModo(nuevo);
  }

  if (modo === "editar") {
    return <FormularioEdicion pregunta={pregunta} alCancelar={() => cambiarModo("ver")} alGuardar={() => setModo("ver")} />;
  }

  return (
    <>
      {children}
      {modo === "eliminar" ? (
        <form action={enviar(eliminarPregunta)} className="confirmacion">
          <input type="hidden" name="preguntaId" value={pregunta.id} />
          <p>¿Eliminar esta pregunta? No se puede deshacer.</p>
          <MensajeError error={error} />
          <div className="fila-botones">
            <button type="button" className="secundario" disabled={enviando} onClick={() => cambiarModo("ver")}>
              Cancelar
            </button>
            <button type="submit" disabled={enviando}>
              {enviando ? "Eliminando…" : "Sí, eliminar"}
            </button>
          </div>
        </form>
      ) : (
        <div className="acciones-grupo">
          <button type="button" className="secundario" onClick={() => cambiarModo("editar")}>
            Editar
          </button>
          <button type="button" className="secundario" onClick={() => cambiarModo("eliminar")}>
            Eliminar
          </button>
        </div>
      )}
    </>
  );
}

type FilaOpcion = { clave: string; id?: string; texto: string };

function FormularioEdicion({
  pregunta,
  alCancelar,
  alGuardar,
}: {
  pregunta: Pregunta;
  alCancelar: () => void;
  alGuardar: () => void;
}) {
  const [filas, setFilas] = useState<FilaOpcion[]>(() =>
    pregunta.opciones.map((o) => ({ clave: o.id, id: o.id, texto: o.texto })),
  );
  const { error, enviando, enviar } = useAccion(alGuardar);

  function mover(i: number, delta: -1 | 1) {
    setFilas((actuales) => {
      const nuevas = [...actuales];
      [nuevas[i], nuevas[i + delta]] = [nuevas[i + delta], nuevas[i]];
      return nuevas;
    });
  }

  return (
    <form action={enviar(editarPregunta)} className="confirmacion ajuste-grupo">
      <input type="hidden" name="preguntaId" value={pregunta.id} />
      <label>
        Enunciado
        <input name="enunciado" required defaultValue={pregunta.enunciado} autoComplete="off" />
      </label>
      <fieldset className="opciones-edicion">
        <legend>Opciones</legend>
        {filas.map((fila, i) => (
          <div key={fila.clave} className="fila-opcion">
            <input type="hidden" name="opcionId" value={fila.id ?? ""} />
            <input
              name="opcionTexto"
              aria-label={`Opción ${i + 1}`}
              value={fila.texto}
              autoComplete="off"
              onChange={(e) =>
                setFilas((actuales) => actuales.map((f) => (f.clave === fila.clave ? { ...f, texto: e.target.value } : f)))
              }
            />
            <button type="button" className="secundario" aria-label="Subir" disabled={i === 0} onClick={() => mover(i, -1)}>
              ↑
            </button>
            <button
              type="button"
              className="secundario"
              aria-label="Bajar"
              disabled={i === filas.length - 1}
              onClick={() => mover(i, 1)}
            >
              ↓
            </button>
            <button
              type="button"
              className="secundario"
              aria-label={`Eliminar opción ${i + 1}`}
              onClick={() => setFilas((actuales) => actuales.filter((f) => f.clave !== fila.clave))}
            >
              ✕
            </button>
          </div>
        ))}
        <button
          type="button"
          className="secundario"
          onClick={() => setFilas((actuales) => [...actuales, { clave: crypto.randomUUID(), texto: "" }])}
        >
          Agregar opción
        </button>
      </fieldset>
      <p className="suave">Las opciones eliminadas pierden su imagen. Las imágenes se cambian después de guardar.</p>
      <MensajeError error={error} />
      <div className="fila-botones">
        <button type="button" className="secundario" disabled={enviando} onClick={alCancelar}>
          Cancelar
        </button>
        <button type="submit" disabled={enviando}>
          {enviando ? "Guardando…" : "Guardar cambios"}
        </button>
      </div>
    </form>
  );
}

/** Elimina una pregunta cerrada (por ejemplo, lanzada por error) con sus votos, tras confirmar. */
export function BotonEliminarCerrada({ preguntaId }: { preguntaId: string }) {
  const [confirmando, setConfirmando] = useState(false);
  const { error, enviando, enviar, limpiar } = useAccion();

  if (!confirmando) {
    return (
      <button type="button" className="secundario" onClick={() => setConfirmando(true)}>
        Eliminar
      </button>
    );
  }

  return (
    <form action={enviar(eliminarPregunta)} className="confirmacion">
      <input type="hidden" name="preguntaId" value={preguntaId} />
      <p>¿Eliminar esta pregunta con todos sus votos? Sus resultados desaparecen y no se puede deshacer.</p>
      <MensajeError error={error} />
      <div className="fila-botones">
        <button
          type="button"
          className="secundario"
          disabled={enviando}
          onClick={() => {
            limpiar();
            setConfirmando(false);
          }}
        >
          Cancelar
        </button>
        <button type="submit" disabled={enviando}>
          {enviando ? "Eliminando…" : "Sí, eliminar"}
        </button>
      </div>
    </form>
  );
}

/** Crea un Borrador nuevo con el mismo enunciado, opciones e imágenes (para una segunda vuelta). */
export function BotonDuplicar({ preguntaId }: { preguntaId: string }) {
  const [hecho, setHecho] = useState(false);
  const { error, enviando, enviar } = useAccion(() => setHecho(true));

  return (
    <form action={enviar(duplicarPregunta)} className="accion-pregunta">
      <input type="hidden" name="preguntaId" value={preguntaId} />
      <button type="submit" className="secundario" disabled={enviando}>
        {enviando ? "Duplicando…" : "Duplicar"}
      </button>
      {hecho && !error && (
        <p className="exito" role="status">
          Se creó un Borrador nuevo al final de la lista.
        </p>
      )}
      <MensajeError error={error} />
    </form>
  );
}
