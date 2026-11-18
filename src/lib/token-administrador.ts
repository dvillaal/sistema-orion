import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Token de sesión de administrador: "<expiraEnMs>.<firma HMAC-SHA256>".
 * No guarda datos personales; solo prueba que alguien ingresó la contraseña compartida.
 * No tiene estado: salir borra la cookie, pero un token copiado vale hasta que expira
 * (o hasta rotar SESSION_SECRET).
 */
export const COOKIE_SESION_ADMINISTRADOR = "sesion_administrador";
/** 30 días: en la práctica no vence durante la asamblea (el proyecto se apaga después). */
export const DURACION_SESION_MS = 30 * 24 * 60 * 60 * 1000;

// Contextos distintos para que una firma de un uso nunca sea válida en el otro.
type Contexto = "token" | "contrasena";

function secreto(): string {
  const valor = process.env.SESSION_SECRET;
  if (!valor || valor.length < 32) {
    throw new Error("SESSION_SECRET debe existir y tener al menos 32 caracteres");
  }
  return valor;
}

function firmar(contexto: Contexto, valor: string): string {
  return createHmac("sha256", secreto()).update(`${contexto}:${valor}`).digest("base64url");
}

function igualesSeguro(a: string, b: string): boolean {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  return ba.length === bb.length && timingSafeEqual(ba, bb);
}

export function crearTokenAdministrador(ahora = Date.now()): { token: string; expira: Date } {
  const expira = ahora + DURACION_SESION_MS;
  return { token: `${expira}.${firmar("token", String(expira))}`, expira: new Date(expira) };
}

export function tokenAdministradorValido(token: string | undefined, ahora = Date.now()): boolean {
  if (!token) return false;
  const [expira, firma] = token.split(".");
  if (!expira || !firma) return false;
  if (!igualesSeguro(firma, firmar("token", expira))) return false;
  return Number(expira) > ahora;
}

/** Instante (ms) en que vence un token ya validado con tokenAdministradorValido. */
export function vencimientoTokenAdministrador(token: string): number {
  return Number(token.split(".")[0]);
}

/** Compara la contraseña ingresada con ADMINISTRADOR_PASSWORD en tiempo constante. */
export function contrasenaAdministradorCorrecta(ingresada: string): boolean {
  const esperada = process.env.ADMINISTRADOR_PASSWORD;
  if (!esperada) throw new Error("Falta ADMINISTRADOR_PASSWORD en las variables de entorno");
  // Se comparan firmas para que la longitud de la contraseña no se filtre por tiempo.
  return igualesSeguro(firmar("contrasena", ingresada), firmar("contrasena", esperada));
}
