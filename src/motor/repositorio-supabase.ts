import type { PostgrestError, SupabaseClient } from "@supabase/supabase-js";
import { ConflictoDeUnicidad, type GrupoGuardado, type Repositorio } from "./repositorio";

interface FilaGrupo {
  id: string;
  nombre: string;
  votos_habilitados: number;
  puestos: { id: string; numero: number; codigo: string; invalidado: boolean }[];
}

const COLUMNAS_GRUPO = "id, nombre, votos_habilitados, puestos (id, numero, codigo, invalidado)";

function aGrupoGuardado(fila: FilaGrupo): GrupoGuardado {
  return {
    id: fila.id,
    nombre: fila.nombre,
    votosHabilitados: fila.votos_habilitados,
    puestos: fila.puestos.map((p) => ({ ...p })),
  };
}

/** 23505 = unique_violation en Postgres. */
function conflictoDeUnicidad(error: PostgrestError): ConflictoDeUnicidad | undefined {
  if (error.code !== "23505") return undefined;
  return new ConflictoDeUnicidad(error.message.includes("grupos_nombre_unico") ? "nombre" : "codigo");
}

export function crearRepositorioSupabase(db: SupabaseClient): Repositorio {
  function consultarGrupos() {
    return db.from("grupos").select(COLUMNAS_GRUPO).order("creado_en");
  }

  return {
    async listarGrupos() {
      const { data, error } = await consultarGrupos().returns<FilaGrupo[]>();
      if (error) throw new Error(`No se pudieron leer los grupos: ${error.message}`);
      return data.map(aGrupoGuardado);
    },

    async codigosEnUso() {
      const { data, error } = await db.from("puestos").select("codigo");
      if (error) throw new Error(`No se pudieron leer los códigos de puesto: ${error.message}`);
      return new Set(data.map((fila) => fila.codigo as string));
    },

    async insertarGrupo({ nombre, votosHabilitados, puestos }) {
      const { data: grupoId, error } = await db.rpc("registrar_grupo", {
        p_nombre: nombre,
        p_votos_habilitados: votosHabilitados,
        p_numeros: puestos.map((p) => p.numero),
        p_codigos: puestos.map((p) => p.codigo),
      });
      if (error) {
        throw conflictoDeUnicidad(error) ?? new Error(`No se pudo registrar el grupo: ${error.message}`);
      }

      const { data, error: errorLectura } = await consultarGrupos().eq("id", grupoId).single<FilaGrupo>();
      if (errorLectura) throw new Error(`No se pudo leer el grupo registrado: ${errorLectura.message}`);
      return aGrupoGuardado(data);
    },
  };
}
