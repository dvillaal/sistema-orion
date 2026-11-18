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

  try {
    const pregunta = await motorServidor().crearPregunta({
      enunciado,
      opciones: opcionesTexto.split(/\r?\n/),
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

/** Resultado de una acción sobre una pregunta existente (lanzar o cerrar). */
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
