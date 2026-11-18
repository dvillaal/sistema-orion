"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { intentosAgotados, limpiarFallos, registrarFallo, RETARDO_FALLO_MS } from "@/lib/limite-intentos";
import { RUTA_INGRESO_ADMINISTRADOR, RUTA_PANEL_ADMINISTRADOR } from "@/lib/rutas";
import { cerrarSesionAdministrador, iniciarSesionAdministrador } from "@/lib/sesion-administrador";
import { contrasenaAdministradorCorrecta } from "@/lib/token-administrador";

export type EstadoIngreso = { error?: string };

async function ipCliente(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "desconocida";
}

export async function ingresarAdministrador(
  _estado: EstadoIngreso,
  datos: FormData,
): Promise<EstadoIngreso> {
  const ip = await ipCliente();
  if (intentosAgotados(ip)) {
    return { error: "Demasiados intentos fallidos. Espera unos minutos." };
  }

  const contrasena = String(datos.get("contrasena") ?? "");
  if (!contrasenaAdministradorCorrecta(contrasena)) {
    registrarFallo(ip);
    await new Promise((resolver) => setTimeout(resolver, RETARDO_FALLO_MS));
    return { error: "Contraseña incorrecta." };
  }

  limpiarFallos(ip);
  await iniciarSesionAdministrador();
  redirect(RUTA_PANEL_ADMINISTRADOR);
}

export async function salirAdministrador(): Promise<void> {
  await cerrarSesionAdministrador();
  redirect(RUTA_INGRESO_ADMINISTRADOR);
}
