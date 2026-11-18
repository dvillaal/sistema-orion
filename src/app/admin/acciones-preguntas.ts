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

export type EstadoLanzamiento = { error?: string };

export async function lanzarPregunta(
  _estado: EstadoLanzamiento,
  datos: FormData,
): Promise<EstadoLanzamiento> {
  await verificarAdministrador();

  try {
    await motorServidor().lanzarPregunta(String(datos.get("preguntaId") ?? ""));
    refresh();
    return {};
  } catch (error) {
    if (error instanceof ErrorDeDominio) return { error: error.message };
    throw error;
  }
}
