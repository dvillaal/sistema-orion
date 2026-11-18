import "server-only";

/**
 * Límite de intentos fallidos de contraseña por IP, en memoria.
 * Es una protección de mejor esfuerzo: en Vercel cada instancia tiene su propio contador
 * y se reinicia con cada arranque en frío, pero frena la fuerza bruta casual.
 */
const MAX_FALLOS = 5;
const VENTANA_MS = 10 * 60 * 1000;
export const RETARDO_FALLO_MS = 1000;

const fallos = new Map<string, { cantidad: number; desde: number }>();

function vigente(clave: string, ahora: number) {
  const registro = fallos.get(clave);
  if (!registro || ahora - registro.desde > VENTANA_MS) {
    fallos.delete(clave);
    return undefined;
  }
  return registro;
}

export function intentosAgotados(clave: string, ahora = Date.now()): boolean {
  return (vigente(clave, ahora)?.cantidad ?? 0) >= MAX_FALLOS;
}

export function registrarFallo(clave: string, ahora = Date.now()): void {
  const registro = vigente(clave, ahora);
  if (registro) registro.cantidad += 1;
  else fallos.set(clave, { cantidad: 1, desde: ahora });
}

export function limpiarFallos(clave: string): void {
  fallos.delete(clave);
}
