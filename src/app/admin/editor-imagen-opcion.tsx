"use client";

import { useActionState, useState } from "react";
// Directo de reglas-imagen (sin dependencias) para no llevar el motor completo al navegador.
import { MENSAJES_IMAGEN, TAMANO_MAXIMO_IMAGEN_BYTES, TIPOS_DE_IMAGEN_PERMITIDOS } from "@/motor/reglas-imagen";
import type { Opcion } from "@/motor/motor";
import { ImagenOpcion } from "../componentes/imagen-opcion";
import { cambiarImagenDeOpcion, type EstadoAccionPregunta } from "./acciones-preguntas";

/** Adjuntar, cambiar o quitar la imagen de una opción de una pregunta en Borrador. */
export function EditorImagenOpcion({ preguntaId, opcion }: { preguntaId: string; opcion: Opcion }) {
  const [estado, accion, enviando] = useActionState<EstadoAccionPregunta, FormData>(cambiarImagenDeOpcion, {});
  // Aviso inmediato en el navegador para no enviar archivos que el servidor rechazaría.
  const [errorLocal, setErrorLocal] = useState<string>();
  const error = errorLocal ?? estado.error;

  return (
    <form
      action={accion}
      className="editor-imagen"
      onSubmit={(evento) => {
        const archivo = new FormData(evento.currentTarget).get("imagen");
        const quitar = (evento.nativeEvent as SubmitEvent).submitter?.getAttribute("value") === "1";
        if (!quitar && archivo instanceof File && archivo.size > TAMANO_MAXIMO_IMAGEN_BYTES) {
          evento.preventDefault();
          setErrorLocal(MENSAJES_IMAGEN.demasiadoGrande);
          return;
        }
        setErrorLocal(undefined);
      }}
    >
      <input type="hidden" name="preguntaId" value={preguntaId} />
      <input type="hidden" name="opcionId" value={opcion.id} />
      <span className="texto-opcion">{opcion.texto}</span>
      {opcion.imagen && <ImagenOpcion src={opcion.imagen} className="miniatura" />}
      <input
        type="file"
        name="imagen"
        accept={TIPOS_DE_IMAGEN_PERMITIDOS.join(",")}
        aria-label={`Imagen para «${opcion.texto}»`}
        disabled={enviando}
      />
      <button type="submit" className="secundario" disabled={enviando}>
        {enviando ? "Guardando…" : opcion.imagen ? "Cambiar imagen" : "Subir imagen"}
      </button>
      {opcion.imagen && (
        <button type="submit" name="quitar" value="1" className="secundario" disabled={enviando}>
          Quitar imagen
        </button>
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}
