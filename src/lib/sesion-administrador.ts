import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { RUTA_INGRESO_ADMINISTRADOR } from "./rutas";
import {
  COOKIE_SESION_ADMINISTRADOR,
  crearTokenAdministrador,
  tokenAdministradorValido,
  vencimientoTokenAdministrador,
} from "./token-administrador";

export async function iniciarSesionAdministrador(): Promise<void> {
  const { token, expira } = crearTokenAdministrador();
  (await cookies()).set(COOKIE_SESION_ADMINISTRADOR, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expira,
  });
}

export async function cerrarSesionAdministrador(): Promise<void> {
  (await cookies()).delete(COOKIE_SESION_ADMINISTRADOR);
}

/**
 * Verificación autoritativa de la sesión de administrador. Usar en cada página,
 * Server Action y ruta de administración; el proxy es solo una primera barrera.
 * Devuelve el instante (ms) en que vence la sesión.
 */
export const verificarAdministrador = cache(async (): Promise<number> => {
  // La validez depende de la hora actual: se evalúa siempre en tiempo de solicitud.
  await connection();
  const token = (await cookies()).get(COOKIE_SESION_ADMINISTRADOR)?.value;
  if (!token || !tokenAdministradorValido(token)) redirect(RUTA_INGRESO_ADMINISTRADOR);
  return vencimientoTokenAdministrador(token);
});
