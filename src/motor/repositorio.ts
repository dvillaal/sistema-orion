import type { Grupo } from "./dominio";

/**
 * Almacenamiento que usa el motor de votación. Tiene dos implementaciones:
 * en memoria (pruebas) y sobre Supabase Postgres (producción).
 */
export interface Repositorio {
  listarGrupos(): Promise<Grupo[]>;
}
