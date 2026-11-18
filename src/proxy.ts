import { NextResponse, type NextRequest } from "next/server";
import { RUTA_INGRESO_ADMINISTRADOR } from "@/lib/rutas";
import { COOKIE_SESION_ADMINISTRADOR, tokenAdministradorValido } from "@/lib/token-administrador";

/** Primera barrera: redirige al ingreso si no hay sesión de administrador válida. */
export function proxy(request: NextRequest) {
  if (request.nextUrl.pathname === RUTA_INGRESO_ADMINISTRADOR) return NextResponse.next();

  const token = request.cookies.get(COOKIE_SESION_ADMINISTRADOR)?.value;
  if (!tokenAdministradorValido(token)) {
    return NextResponse.redirect(new URL(RUTA_INGRESO_ADMINISTRADOR, request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin", "/admin/:path*"],
};
