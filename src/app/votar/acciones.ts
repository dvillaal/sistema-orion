"use server";

import { ErrorDeDominio, type Pregunta, type Resultados } from "@/motor/motor";
import { intentosAgotados, ipCliente, MAX_FALLOS_VOTANTE, registrarFallo } from "@/lib/limite-intentos";
import { motorServidor } from "@/lib/motor-servidor";

/**
 * Acciones públicas del votante. No hay sesión: cada llamada lleva el código de puesto
 * y el motor lo valida en el servidor. Ninguna respuesta revela qué opción se eligió.
 */

export type VotanteVisible = { codigo: string; grupo: string; puesto: number; votosHabilitados: number };

type Resultado<T> = ({ ok: true } & T) | { ok: false; error: string };

async function conErroresDeDominio<T>(fn: () => Promise<T>): Promise<Resultado<T>> {
  try {
    return { ok: true, ...(await fn()) };
  } catch (error) {
    if (error instanceof ErrorDeDominio) return { ok: false, error: error.message };
    throw error;
  }
}

/**
 * Con demasiados códigos equivocados desde la misma red se frena el ingreso, para que no se adivinen.
 * Solo el ingreso: quien ya entró sigue votando aunque otro en su red agote los intentos.
 * `bloqueado` indica que el código no se llegó a comprobar, así que puede ser válido.
 */
export async function ingresarVotante(
  codigo: string,
): Promise<{ ok: true; votante: VotanteVisible } | { ok: false; error: string; bloqueado?: boolean }> {
  const clave = `votante:${await ipCliente()}`;
  if (intentosAgotados(clave, MAX_FALLOS_VOTANTE)) {
    return {
      ok: false,
      bloqueado: true,
      error: "Demasiados códigos equivocados desde esta red. Espera unos minutos o usa tus datos móviles.",
    };
  }
  const resultado = await conErroresDeDominio(async () => {
    const motor = motorServidor();
    const votante = await motor.ingresar(codigo);
    // Solo para mostrar: los votos habilitados del grupo al ingresar.
    const grupo = (await motor.listarGrupos()).find((g) => g.id === votante.grupo.id);
    return {
      votante: {
        codigo: votante.codigo,
        grupo: votante.grupo.nombre,
        puesto: votante.puesto.numero,
        votosHabilitados: grupo?.votosHabilitados ?? 0,
      },
    };
  });
  if (!resultado.ok) registrarFallo(clave);
  return resultado;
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
  /** Una sola, salvo en preguntas de selección múltiple. */
  opcionIds: string[];
}): Promise<Resultado<object>> {
  return conErroresDeDominio(async () => {
    await motorServidor().emitirVoto(voto);
    return {};
  });
}
