import { randomInt } from "node:crypto";

/** Sin 0/O, 1/I/L ni otros caracteres que se confunden al dictar o copiar a mano. */
const ALFABETO_CODIGO = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

/** Código de puesto aleatorio con formato "XXX-XXX". */
export function generarCodigoDePuesto(): string {
  let codigo = "";
  for (let i = 0; i < 6; i++) {
    if (i === 3) codigo += "-";
    codigo += ALFABETO_CODIGO[randomInt(ALFABETO_CODIGO.length)];
  }
  return codigo;
}

/**
 * Lleva un código escrito a mano a su forma canónica "XXX-XXX":
 * mayúsculas, sin espacios y con el guion en su lugar. No valida que exista.
 */
export function normalizarCodigoDePuesto(escrito: string): string {
  const limpio = escrito.toUpperCase().replace(/[^A-Z0-9]/g, "");
  return limpio.length === 6 ? `${limpio.slice(0, 3)}-${limpio.slice(3)}` : limpio;
}
