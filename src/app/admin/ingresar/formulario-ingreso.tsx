"use client";

import { useActionState } from "react";
import { ingresarAdministrador, type EstadoIngreso } from "../acciones";

export function FormularioIngreso() {
  const [estado, accion, enviando] = useActionState<EstadoIngreso, FormData>(ingresarAdministrador, {});

  return (
    <form action={accion} className="tarjeta">
      <label>
        Contraseña de administración
        <input type="password" name="contrasena" required autoFocus autoComplete="current-password" />
      </label>
      {estado.error && (
        <p className="error" role="alert">
          {estado.error}
        </p>
      )}
      <button type="submit" disabled={enviando}>
        {enviando ? "Ingresando…" : "Ingresar"}
      </button>
    </form>
  );
}
