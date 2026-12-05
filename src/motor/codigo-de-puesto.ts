import { randomInt } from "node:crypto";

/** Largo del código: 4 números, fácil de dictar y de escribir en el teclado numérico del celular. */
const LARGO_CODIGO = 4;

/** Código de puesto aleatorio de 4 números, por ejemplo "0482" (10.000 combinaciones). */
export function generarCodigoDePuesto(): string {
  return String(randomInt(10 ** LARGO_CODIGO)).padStart(LARGO_CODIGO, "0");
}

/**
 * Lleva un código escrito a mano a su forma canónica: mayúsculas, sin espacios ni guiones.
 * Los códigos antiguos de 6 caracteres conservan su forma "XXX-XXX". No valida que exista.
 */
export function normalizarCodigoDePuesto(escrito: string): string {
  const limpio = escrito.toUpperCase().replace(/[^A-Z0-9]/g, "");
  return limpio.length === 6 ? `${limpio.slice(0, 3)}-${limpio.slice(3)}` : limpio;
}
