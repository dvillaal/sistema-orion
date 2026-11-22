"use server";

import { refresh } from "next/cache";
import { ErrorDeDominio } from "@/motor/motor";
import { motorServidor } from "@/lib/motor-servidor";
import { verificarAdministrador } from "@/lib/sesion-administrador";

export type EstadoCreacionPregunta = {
  error?: string;
  preguntaCreada?: string;
  /** Lo que se envió, para no borrarlo del formulario cuando hay un error. */
  valores?: { enunciado: string; opciones: string };
};

export async function crearPregunta(
  _estado: EstadoCreacionPregunta,
  datos: FormData,
): Promise<EstadoCreacionPregunta> {
  await verificarAdministrador();

  const enunciado = String(datos.get("enunciado") ?? "");
  const opcionesTexto = String(datos.get("opciones") ?? "");
  const multiple = datos.get("multiple") === "on";

  try {
    const pregunta = await motorServidor().crearPregunta({
      enunciado,
      opciones: opcionesTexto.split(/\r?\n/),
      multiple,
    });
    refresh();
    return { preguntaCreada: pregunta.enunciado };
  } catch (error) {
    if (error instanceof ErrorDeDominio) {
      return { error: error.message, valores: { enunciado, opciones: opcionesTexto } };
    }
    throw error;
  }
}

/** Resultado de una acción sobre una pregunta existente (lanzar, cerrar, editar, eliminar o duplicar). */
export type EstadoAccionPregunta = { error?: string };

async function accionSobrePregunta(
  datos: FormData,
  accion: (preguntaId: string) => Promise<void>,
): Promise<EstadoAccionPregunta> {
  await verificarAdministrador();

  try {
    await accion(String(datos.get("preguntaId") ?? ""));
    refresh();
    return {};
  } catch (error) {
    if (error instanceof ErrorDeDominio) return { error: error.message };
    throw error;
  }
}

export async function lanzarPregunta(_estado: EstadoAccionPregunta, datos: FormData) {
  return accionSobrePregunta(datos, (id) => motorServidor().lanzarPregunta(id));
}

export async function cerrarPregunta(_estado: EstadoAccionPregunta, datos: FormData) {
  return accionSobrePregunta(datos, (id) => motorServidor().cerrarPregunta(id));
}

/** Adjunta o cambia la imagen de una opción (campo "imagen"), o la quita (campo "quitar"). */
export async function cambiarImagenDeOpcion(
  _estado: EstadoAccionPregunta,
  datos: FormData,
): Promise<EstadoAccionPregunta> {
  await verificarAdministrador();

  const archivo = datos.get("imagen");
  const quitar = datos.get("quitar") === "1";

  try {
    await motorServidor().cambiarImagenDeOpcion({
      preguntaId: String(datos.get("preguntaId") ?? ""),
      opcionId: String(datos.get("opcionId") ?? ""),
      // Sin archivo elegido llega una imagen vacía, y el motor pide elegir uno.
      imagen: quitar
        ? null
        : archivo instanceof File
          ? { contenido: new Uint8Array(await archivo.arrayBuffer()), tipo: archivo.type }
          : { contenido: new Uint8Array(0), tipo: "" },
    });
    refresh();
    return {};
  } catch (error) {
    if (error instanceof ErrorDeDominio) return { error: error.message };
    throw error;
  }
}

/**
 * Edita una pregunta en Borrador. Las opciones llegan como campos paralelos "opcionId" (vacío
 * para una nueva) y "opcionTexto", en su nuevo orden.
 */
export async function editarPregunta(datos: FormData): Promise<EstadoAccionPregunta> {
  const ids = datos.getAll("opcionId").map(String);
  const textos = datos.getAll("opcionTexto").map(String);
  return accionSobrePregunta(datos, (preguntaId) =>
    motorServidor().editarPregunta({
      preguntaId,
      enunciado: String(datos.get("enunciado") ?? ""),
      opciones: textos.map((texto, i) => (ids[i] ? { id: ids[i], texto } : { texto })),
    }),
  );
}

export async function eliminarPregunta(datos: FormData): Promise<EstadoAccionPregunta> {
  return accionSobrePregunta(datos, (id) => motorServidor().eliminarPregunta(id));
}

export async function duplicarPregunta(datos: FormData): Promise<EstadoAccionPregunta> {
  return accionSobrePregunta(datos, async (id) => {
    await motorServidor().duplicarPregunta(id);
  });
}
