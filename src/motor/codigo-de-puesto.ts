import { randomInt } from "node:crypto";

/** Sin 0/O, 1/I/L ni otros caracteres que se confunden al dictar o copiar a mano. */
const ALFABETO_CODIGO = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

/** Largo del código: 4 caracteres, fácil de dictar y escribir (~920 mil combinaciones). */
const LARGO_CODIGO = 4;

/** Código de puesto aleatorio de 4 caracteres, por ejemplo "K7PQ". */
export function generarCodigoDePuesto(): string {
  let codigo = "";
  for (let i = 0; i < LARGO_CODIGO; i++) {
    codigo += ALFABETO_CODIGO[randomInt(ALFABETO_CODIGO.length)];
  }
  return codigo;
}

/**
 * Lleva un código escrito a mano a su forma canónica: mayúsculas, sin espacios ni guiones.
 * Los códigos antiguos de 6 caracteres conservan su forma "XXX-XXX". No valida que exista.
 */
export function normalizarCodigoDePuesto(escrito: string): string {
  const limpio = escrito.toUpperCase().replace(/[^A-Z0-9]/g, "");
  return limpio.length === 6 ? `${limpio.slice(0, 3)}-${limpio.slice(3)}` : limpio;
}
