import "server-only";
import { crearMotor, type Motor } from "@/motor/motor";
import { crearRepositorioSupabase } from "@/motor/repositorio-supabase";
import { supabaseServidor } from "./supabase-servidor";

/** Motor de votación conectado a Supabase, para usar en páginas, acciones y rutas del servidor. */
export function motorServidor(): Motor {
  return crearMotor(crearRepositorioSupabase(supabaseServidor()));
}
