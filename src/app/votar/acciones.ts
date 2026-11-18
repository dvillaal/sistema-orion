"use server";

import { ErrorDeDominio, type Pregunta, type Resultados } from "@/motor/motor";
import { motorServidor } from "@/lib/motor-servidor";

/**
 * Acciones públicas del votante. No hay sesión: cada llamada lleva el código de puesto
 * y el motor lo valida en el servidor. Ninguna respuesta revela qué opción se eligió.
 */

export type VotanteVisible = { codigo: string; grupo: string; puesto: number };

type Resultado<T> = ({ ok: true } & T) | { ok: false; error: string };

async function conErroresDeDominio<T>(fn: () => Promise<T>): Promise<Resultado<T>> {
  try {
    return { ok: true, ...(await fn()) };
  } catch (error) {
    if (error instanceof ErrorDeDominio) return { ok: false, error: error.message };
    throw error;
  }
}

export async function ingresarVotante(codigo: string): Promise<Resultado<{ votante: VotanteVisible }>> {
  return conErroresDeDominio(async () => {
    const votante = await motorServidor().ingresar(codigo);
    return { votante: { codigo: votante.codigo, grupo: votante.grupo.nombre, puesto: votante.puesto.numero } };
  });
}

/** Preguntas que el puesto puede votar, y resultados de las preguntas ya cerradas. */
export async function consultarVotacion(
  codigo: string,
): Promise<Resultado<{ preguntas: Pregunta[]; resultados: Resultados[] }>> {
  return conErroresDeDominio(async () => {
    const motor = motorServidor();
    const [preguntas, resultados] = await Promise.all([
      motor.preguntasPendientes(codigo),
      motor.resultadosDePreguntasCerradas(),
    ]);
    return { preguntas, resultados };
  });
}

export async function votar(voto: {
  codigo: string;
  preguntaId: string;
  opcionId: string;
}): Promise<Resultado<object>> {
  return conErroresDeDominio(async () => {
    await motorServidor().emitirVoto(voto);
    return {};
  });
}
