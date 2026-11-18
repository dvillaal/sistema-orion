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
