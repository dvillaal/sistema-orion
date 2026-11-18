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
