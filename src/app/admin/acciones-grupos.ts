"use server";

import { refresh } from "next/cache";
import { ErrorDeDominio } from "@/motor/motor";
import { motorServidor } from "@/lib/motor-servidor";
import { verificarAdministrador } from "@/lib/sesion-administrador";

export type EstadoRegistroGrupo = {
  error?: string;
  grupoRegistrado?: string;
  /** Lo que se envió, para no borrarlo del formulario cuando hay un error. */
  valores?: { nombre: string; votosHabilitados: string };
};

export async function registrarGrupo(
  _estado: EstadoRegistroGrupo,
  datos: FormData,
): Promise<EstadoRegistroGrupo> {
  await verificarAdministrador();

  const nombre = String(datos.get("nombre") ?? "");
  const votosTexto = String(datos.get("votosHabilitados") ?? "");
  const votosHabilitados = Number(votosTexto);

  try {
    const grupo = await motorServidor().registrarGrupo({ nombre, votosHabilitados });
    refresh();
    return { grupoRegistrado: grupo.nombre };
  } catch (error) {
    if (error instanceof ErrorDeDominio) {
      return { error: error.message, valores: { nombre, votosHabilitados: votosTexto } };
    }
    throw error;
  }
}

/** Resultado de un ajuste sobre un grupo existente. */
export type EstadoAjusteGrupo = { error?: string };

async function ajustarGrupo(
  datos: FormData,
  ajuste: (grupoId: string) => Promise<void>,
): Promise<EstadoAjusteGrupo> {
  await verificarAdministrador();

  try {
    await ajuste(String(datos.get("grupoId") ?? ""));
    refresh();
    return {};
  } catch (error) {
    if (error instanceof ErrorDeDominio) return { error: error.message };
    throw error;
  }
}

export async function agregarVotosHabilitados(datos: FormData) {
  return ajustarGrupo(datos, (grupoId) =>
    motorServidor().agregarVotosHabilitados(grupoId, Number(datos.get("cantidad") ?? "")),
  );
}

export async function invalidarPuesto(datos: FormData) {
  return ajustarGrupo(datos, (grupoId) => motorServidor().invalidarPuesto(grupoId, String(datos.get("puestoId") ?? "")));
}

export async function renombrarGrupo(datos: FormData) {
  return ajustarGrupo(datos, (grupoId) => motorServidor().renombrarGrupo(grupoId, String(datos.get("nombre") ?? "")));
}

export async function eliminarGrupo(datos: FormData) {
  return ajustarGrupo(datos, (grupoId) => motorServidor().eliminarGrupo(grupoId));
}
