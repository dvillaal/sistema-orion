import "server-only";
import { headers } from "next/headers";

/**
 * Límite de intentos fallidos por IP (contraseña de administrador y código de puesto), en memoria.
 * Es una protección de mejor esfuerzo: en Vercel cada instancia tiene su propio contador
 * y se reinicia con cada arranque en frío, pero frena la fuerza bruta casual.
 */
const MAX_FALLOS = 5;
const VENTANA_MS = 10 * 60 * 1000;
export const RETARDO_FALLO_MS = 1000;

/** Más alto que el del administrador: en la asamblea muchos celulares comparten la misma IP. */
export const MAX_FALLOS_VOTANTE = 30;

export async function ipCliente(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "desconocida";
}

const fallos = new Map<string, { cantidad: number; desde: number }>();

function vigente(clave: string, ahora: number) {
  const registro = fallos.get(clave);
  if (!registro || ahora - registro.desde > VENTANA_MS) {
    fallos.delete(clave);
    return undefined;
  }
  return registro;
}

export function intentosAgotados(clave: string, maximo = MAX_FALLOS, ahora = Date.now()): boolean {
  return (vigente(clave, ahora)?.cantidad ?? 0) >= maximo;
}

export function registrarFallo(clave: string, ahora = Date.now()): void {
  const registro = vigente(clave, ahora);
  if (registro) registro.cantidad += 1;
  else fallos.set(clave, { cantidad: 1, desde: ahora });
}

export function limpiarFallos(clave: string): void {
  fallos.delete(clave);
}
