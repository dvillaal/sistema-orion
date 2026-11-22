import type { PostgrestError, SupabaseClient } from "@supabase/supabase-js";
import type { EstadoPregunta } from "./dominio";
import { EXTENSION_POR_TIPO_DE_IMAGEN } from "./reglas-imagen";
import {
  ConflictoDeUnicidad,
  type GrupoGuardado,
  type PreguntaGuardada,
  type Repositorio,
  type ResultadoEliminarGrupo,
  type ResultadoInsertarVoto,
  type ResultadoInvalidarPuesto,
} from "./repositorio";

interface FilaGrupo {
  id: string;
  nombre: string;
  votos_habilitados: number;
  puestos: { id: string; numero: number; codigo: string; invalidado: boolean }[];
}

interface FilaPregunta {
  id: string;
  enunciado: string;
  estado: EstadoPregunta;
  multiple: boolean;
  cerrada_en: string | null;
  opciones: { id: string; texto: string; orden: number; imagen_ruta: string | null }[];
  votos_habilitados_al_lanzar: { grupo_id: string; votos_habilitados: number }[];
}

const COLUMNAS_PREGUNTA =
  "id, enunciado, estado, multiple, cerrada_en, opciones (id, texto, orden, imagen_ruta), votos_habilitados_al_lanzar (grupo_id, votos_habilitados)";

const BUCKET_IMAGENES = "imagenes-opciones";


function aPreguntaGuardada(fila: FilaPregunta, urlPublica: (ruta: string) => string): PreguntaGuardada {
  return {
    id: fila.id,
    enunciado: fila.enunciado,
    estado: fila.estado,
    multiple: fila.multiple === true,
    // Postgres la devuelve con su propio formato ("+00:00"); se normaliza a ISO 8601.
    ...(fila.cerrada_en && { cerradaEn: new Date(fila.cerrada_en).toISOString() }),
    opciones: fila.opciones.map(({ imagen_ruta, ...o }) => ({
      ...o,
      ...(imagen_ruta && { imagen: { ruta: imagen_ruta, url: urlPublica(imagen_ruta) } }),
    })),
    votosHabilitadosAlLanzar: fila.votos_habilitados_al_lanzar.map((i) => ({
      grupoId: i.grupo_id,
      votosHabilitados: i.votos_habilitados,
    })),
  };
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
  if (error.message.includes("grupos_nombre_unico")) return new ConflictoDeUnicidad("nombre");
  if (error.message.includes("votos_un_voto_por_puesto")) return new ConflictoDeUnicidad("voto");
  return new ConflictoDeUnicidad("codigo");
}

export function crearRepositorioSupabase(db: SupabaseClient): Repositorio {
  function consultarGrupos() {
    return db.from("grupos").select(COLUMNAS_GRUPO).order("creado_en");
  }

  function urlPublica(ruta: string): string {
    return db.storage.from(BUCKET_IMAGENES).getPublicUrl(ruta).data.publicUrl;
  }

  function consultarPreguntas() {
    return db.from("preguntas").select(COLUMNAS_PREGUNTA).order("creada_en");
  }

  /**
   * Cuenta los votos de una pregunta agrupados por una sola columna (nunca expone puestos).
   * Por grupo cuenta puestos distintos: en selección múltiple un voto ocupa varias filas.
   */
  async function contarVotos(preguntaId: string, columna: "grupo_id" | "opcion_id") {
    const { data, error } = await db.from("votos").select(`${columna}, puesto_id`).eq("pregunta_id", preguntaId);
    if (error) throw new Error(`No se pudieron contar los votos: ${error.message}`);
    const conteo = new Map<string, number>();
    const vistos = new Set<string>();
    for (const fila of data as unknown as Record<string, string>[]) {
      if (columna === "grupo_id") {
        if (vistos.has(fila.puesto_id)) continue;
        vistos.add(fila.puesto_id);
      }
      conteo.set(fila[columna], (conteo.get(fila[columna]) ?? 0) + 1);
    }
    return conteo;
  }

  async function obtenerPregunta(id: string) {
    const { data, error } = await consultarPreguntas().eq("id", id).maybeSingle<FilaPregunta>();
    if (error) throw new Error(`No se pudo leer la pregunta: ${error.message}`);
    return data ? aPreguntaGuardada(data, urlPublica) : undefined;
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

    async agregarPuestos({ grupoId, puestos }) {
      const { data, error } = await db.rpc("agregar_puestos", {
        p_grupo_id: grupoId,
        p_numeros: puestos.map((p) => p.numero),
        p_codigos: puestos.map((p) => p.codigo),
      });
      if (error) {
        throw conflictoDeUnicidad(error) ?? new Error(`No se pudieron agregar los puestos: ${error.message}`);
      }
      return data === true;
    },

    async invalidarPuesto({ grupoId, puestoId }) {
      const { data, error } = await db.rpc("invalidar_puesto", { p_grupo_id: grupoId, p_puesto_id: puestoId });
      if (error) throw new Error(`No se pudo invalidar el puesto: ${error.message}`);
      return data as ResultadoInvalidarPuesto;
    },

    async renombrarGrupo({ grupoId, nombre }) {
      const { data, error } = await db.from("grupos").update({ nombre }).eq("id", grupoId).select("id");
      if (error) {
        throw conflictoDeUnicidad(error) ?? new Error(`No se pudo renombrar el grupo: ${error.message}`);
      }
      return data.length === 1;
    },

    async eliminarGrupo(grupoId) {
      const { data, error } = await db.rpc("eliminar_grupo", { p_grupo_id: grupoId });
      if (error) throw new Error(`No se pudo eliminar el grupo: ${error.message}`);
      return data as ResultadoEliminarGrupo;
    },

    async buscarPuesto(codigo) {
      const { data, error } = await db
        .from("puestos")
        .select("id, numero, codigo, invalidado, grupos (id, nombre)")
        .eq("codigo", codigo)
        .maybeSingle<{
          id: string;
          numero: number;
          codigo: string;
          invalidado: boolean;
          grupos: { id: string; nombre: string };
        }>();
      if (error) throw new Error(`No se pudo buscar el código de puesto: ${error.message}`);
      if (!data) return undefined;
      const { grupos: grupo, ...puesto } = data;
      return { puesto, grupo };
    },

    async listarPreguntas() {
      const { data, error } = await consultarPreguntas().returns<FilaPregunta[]>();
      if (error) throw new Error(`No se pudieron leer las preguntas: ${error.message}`);
      return data.map((fila) => aPreguntaGuardada(fila, urlPublica));
    },

    obtenerPregunta,

    async insertarPregunta({ enunciado, multiple, opciones }) {
      const ordenadas = [...opciones].sort((a, b) => a.orden - b.orden);
      const { data: preguntaId, error } = await db.rpc("crear_pregunta", {
        p_enunciado: enunciado,
        p_opciones: ordenadas.map((o) => o.texto),
      });
      if (error) throw new Error(`No se pudo crear la pregunta: ${error.message}`);
      if (multiple) {
        const { error: errorMultiple } = await db.from("preguntas").update({ multiple: true }).eq("id", preguntaId);
        if (errorMultiple) throw new Error(`No se pudo marcar la pregunta como múltiple: ${errorMultiple.message}`);
      }
      const creada = await obtenerPregunta(preguntaId);
      if (!creada) throw new Error("No se pudo leer la pregunta creada");
      return creada;
    },

    async editarPregunta({ preguntaId, enunciado, opciones }) {
      const ordenadas = [...opciones].sort((a, b) => a.orden - b.orden);
      const { data, error } = await db.rpc("editar_pregunta", {
        p_pregunta_id: preguntaId,
        p_enunciado: enunciado,
        p_ids: ordenadas.map((o) => o.id ?? null),
        p_textos: ordenadas.map((o) => o.texto),
      });
      if (error) throw new Error(`No se pudo editar la pregunta: ${error.message}`);
      return data === true;
    },

    async eliminarPregunta(id) {
      const { data, error } = await db.rpc("eliminar_pregunta", { p_pregunta_id: id });
      if (error) throw new Error(`No se pudo eliminar la pregunta: ${error.message}`);
      return data === true;
    },

    async lanzarPregunta(id, votosHabilitadosAlLanzar) {
      const { data, error } = await db.rpc("lanzar_pregunta", {
        p_pregunta_id: id,
        p_grupos: votosHabilitadosAlLanzar.map((i) => i.grupoId),
        p_votos_habilitados: votosHabilitadosAlLanzar.map((i) => i.votosHabilitados),
      });
      if (error) throw new Error(`No se pudo lanzar la pregunta: ${error.message}`);
      return data === true;
    },

    async subirImagen({ preguntaId, opcionId, contenido, tipo }) {
      const ruta = `${preguntaId}/${opcionId}-${crypto.randomUUID()}.${EXTENSION_POR_TIPO_DE_IMAGEN[tipo]}`;
      const { error } = await db.storage.from(BUCKET_IMAGENES).upload(ruta, contenido, { contentType: tipo });
      if (error) throw new Error(`No se pudo subir la imagen: ${error.message}`);
      return ruta;
    },

    async borrarImagen(ruta) {
      const { error } = await db.storage.from(BUCKET_IMAGENES).remove([ruta]);
      if (error) throw new Error(`No se pudo borrar la imagen: ${error.message}`);
    },

    async copiarImagen({ ruta, preguntaId, opcionId }) {
      const extension = ruta.split(".").pop();
      const copia = `${preguntaId}/${opcionId}-${crypto.randomUUID()}.${extension}`;
      const { error } = await db.storage.from(BUCKET_IMAGENES).copy(ruta, copia);
      if (error) throw new Error(`No se pudo copiar la imagen: ${error.message}`);
      return copia;
    },

    async asignarImagenDeOpcion({ preguntaId, opcionId, ruta }) {
      const { data, error } = await db.rpc("asignar_imagen_opcion", {
        p_pregunta_id: preguntaId,
        p_opcion_id: opcionId,
        p_ruta: ruta,
      });
      if (error) throw new Error(`No se pudo asignar la imagen: ${error.message}`);
      return data === true;
    },

    async cerrarPregunta(id, cerradaEn) {
      // El filtro por estado hace el cambio atómico; emitir_voto bloquea la pregunta mientras vota.
      const { data, error } = await db
        .from("preguntas")
        .update({ estado: "cerrada", cerrada_en: cerradaEn })
        .eq("id", id)
        .eq("estado", "abierta")
        .select("id");
      if (error) throw new Error(`No se pudo cerrar la pregunta: ${error.message}`);
      return data.length === 1;
    },

    async votosEmitidosPorGrupo(preguntaId) {
      return contarVotos(preguntaId, "grupo_id");
    },

    async votosPorOpcion(preguntaId) {
      return contarVotos(preguntaId, "opcion_id");
    },

    async puestosQueVotaron(preguntaIds) {
      const { data, error } = await db.from("votos").select("puesto_id").in("pregunta_id", preguntaIds);
      if (error) throw new Error(`No se pudieron leer los votos: ${error.message}`);
      return new Set(data.map((v) => v.puesto_id as string));
    },

    async preguntasVotadasPorPuesto(puestoId) {
      const { data, error } = await db.from("votos").select("pregunta_id").eq("puesto_id", puestoId);
      if (error) throw new Error(`No se pudieron leer los votos del puesto: ${error.message}`);
      return new Set(data.map((v) => v.pregunta_id as string));
    },

    async insertarVoto({ puestoId, grupoId, preguntaId, opcionIds }) {
      const { data, error } = await db.rpc("emitir_votos", {
        p_puesto_id: puestoId,
        p_grupo_id: grupoId,
        p_pregunta_id: preguntaId,
        p_opcion_ids: opcionIds,
      });
      if (error) {
        throw conflictoDeUnicidad(error) ?? new Error(`No se pudo registrar el voto: ${error.message}`);
      }
      return data as ResultadoInsertarVoto;
    },
  };
}
