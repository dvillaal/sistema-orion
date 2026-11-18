import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let cliente: SupabaseClient | undefined;

/** Las claves públicas no pueden leer ni escribir con RLS activado y sin políticas. */
function esClavePublica(key: string): boolean {
  if (key.startsWith("sb_publishable_")) return true;
  const partes = key.split(".");
  if (partes.length !== 3) return false;
  try {
    return JSON.parse(Buffer.from(partes[1], "base64url").toString()).role === "anon";
  } catch {
    return false;
  }
}

/** Cliente de Supabase solo para el servidor: usa la service role key, nunca llega al navegador. */
export function supabaseServidor(): SupabaseClient {
  if (!cliente) {
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !key) {
      throw new Error("Faltan SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY en las variables de entorno");
    }
    if (esClavePublica(key)) {
      throw new Error(
        "SUPABASE_SERVICE_ROLE_KEY tiene una clave pública (publishable/anon). " +
          "Usa la clave secret (sb_secret_...) o service_role de Project Settings → API Keys.",
      );
    }
    cliente = createClient(url, key, { auth: { persistSession: false } });
  }
  return cliente;
}
