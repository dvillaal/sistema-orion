"use client";

import { startTransition, useActionState, useState } from "react";
// Directo de reglas-imagen (sin dependencias) para no llevar el motor completo al navegador.
import { MENSAJES_IMAGEN, TAMANO_MAXIMO_IMAGEN_BYTES, TIPOS_DE_IMAGEN_PERMITIDOS } from "@/motor/reglas-imagen";
import type { Opcion } from "@/motor/motor";
import { ImagenOpcion } from "../componentes/imagen-opcion";
import { cambiarImagenDeOpcion, type EstadoAccionPregunta } from "./acciones-preguntas";
import { reducirImagen } from "./reducir-imagen";

/** Adjuntar, cambiar o quitar la imagen de una opción de una pregunta en Borrador. */
export function EditorImagenOpcion({ preguntaId, opcion }: { preguntaId: string; opcion: Opcion }) {
  const [estado, accion, enviando] = useActionState<EstadoAccionPregunta, FormData>(cambiarImagenDeOpcion, {});
  const [errorLocal, setErrorLocal] = useState<string>();
  const [reduciendo, setReduciendo] = useState(false);
  const error = errorLocal ?? estado.error;
  const ocupado = enviando || reduciendo;

  return (
    <form
      action={accion}
      className="editor-imagen"
      onSubmit={(evento) => {
        const datos = new FormData(evento.currentTarget);
        const archivo = datos.get("imagen");
        const quitar = (evento.nativeEvent as SubmitEvent).submitter?.getAttribute("value") === "1";
        setErrorLocal(undefined);
        if (quitar || !(archivo instanceof File) || archivo.size <= TAMANO_MAXIMO_IMAGEN_BYTES) return;
        // Sin límite de peso para quien sube: una imagen pesada se reduce aquí antes de enviarla.
        evento.preventDefault();
        setReduciendo(true);
        void reducirImagen(archivo).then((reducida) => {
          setReduciendo(false);
          if (!reducida) {
            setErrorLocal(MENSAJES_IMAGEN.noSePudoReducir);
            return;
          }
          datos.set("imagen", reducida);
          startTransition(() => accion(datos));
        });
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
        disabled={ocupado}
      />
      <button type="submit" className="secundario" disabled={ocupado}>
        {reduciendo ? "Reduciendo…" : enviando ? "Guardando…" : opcion.imagen ? "Cambiar imagen" : "Subir imagen"}
      </button>
      {opcion.imagen && (
        <button type="submit" name="quitar" value="1" className="secundario" disabled={ocupado}>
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
