import type { SupabaseClient } from "@supabase/supabase-js";
import type { Repositorio } from "./repositorio";

export function crearRepositorioSupabase(db: SupabaseClient): Repositorio {
  return {
    async listarGrupos() {
      const { data, error } = await db
        .from("grupos")
        .select("id, nombre, votos_habilitados")
        .order("creado_en");
      if (error) throw new Error(`No se pudieron leer los grupos: ${error.message}`);
      return data.map((fila) => ({
        id: fila.id,
        nombre: fila.nombre,
        votosHabilitados: fila.votos_habilitados,
      }));
    },
  };
}
