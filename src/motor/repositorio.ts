import type { CodigoDePuesto, DatosNuevoGrupo, EstadoPregunta } from "./dominio";
import type { TipoDeImagen } from "./reglas-imagen";

/** Puesto tal como está guardado, incluidos los invalidados. */
export interface PuestoGuardado {
  id: string;
  numero: number;
  codigo: CodigoDePuesto;
  invalidado: boolean;
}

export interface GrupoGuardado {
  id: string;
  nombre: string;
  votosHabilitados: number;
  puestos: PuestoGuardado[];
}

export interface OpcionGuardada {
  id: string;
  texto: string;
  orden: number;
  /** Imagen en el almacenamiento: ruta interna y URL pública. */
  imagen?: { ruta: string; url: string };
}

export interface PreguntaGuardada {
  id: string;
  enunciado: string;
  estado: EstadoPregunta;
  opciones: OpcionGuardada[];
  /** Votos habilitados de cada grupo al momento de lanzar (vacío mientras es Borrador). */
  votosHabilitadosAlLanzar: { grupoId: string; votosHabilitados: number }[];
}

/**
 * El almacenamiento rechazó un dato repetido (nombre de grupo o código de puesto).
 * No es una regla: solo informa qué restricción de unicidad saltó.
 */
export class ConflictoDeUnicidad extends Error {
  constructor(readonly campo: "nombre" | "codigo" | "voto") {
    super(`Valor repetido en ${campo}`);
    this.name = "ConflictoDeUnicidad";
  }
}

/**
 * Almacenamiento que usa el motor de votación. Tiene dos implementaciones:
 * en memoria (pruebas) y sobre Supabase Postgres (producción).
 * No contiene reglas: solo guarda y lee lo que el motor decide.
 */
export type ResultadoInsertarVoto = "registrado" | "pregunta_no_abierta" | "sin_votos_habilitados";

export interface Repositorio {
  listarGrupos(): Promise<GrupoGuardado[]>;
  /** Todos los códigos de puesto, incluidos los invalidados: un código nunca se reutiliza. */
  codigosEnUso(): Promise<Set<CodigoDePuesto>>;
  /**
   * Guarda el grupo y sus puestos de forma atómica.
   * Lanza ConflictoDeUnicidad si el nombre o algún código ya existen.
   */
  insertarGrupo(
    nuevo: DatosNuevoGrupo & { puestos: { numero: number; codigo: CodigoDePuesto }[] },
  ): Promise<GrupoGuardado>;
  buscarPuesto(
    codigo: CodigoDePuesto,
  ): Promise<{ puesto: PuestoGuardado; grupo: { id: string; nombre: string } } | undefined>;
  listarPreguntas(): Promise<PreguntaGuardada[]>;
  obtenerPregunta(id: string): Promise<PreguntaGuardada | undefined>;
  /**
   * Pasa la pregunta de Borrador a Abierta y fija los votos habilitados de cada grupo,
   * de forma atómica. Devuelve false si la pregunta ya no estaba en Borrador.
   */
  lanzarPregunta(id: string, votosHabilitadosAlLanzar: PreguntaGuardada["votosHabilitadosAlLanzar"]): Promise<boolean>;
  insertarPregunta(nueva: { enunciado: string; opciones: { texto: string; orden: number }[] }): Promise<PreguntaGuardada>;
  /** Pasa la pregunta de Abierta a Cerrada de forma atómica. Devuelve false si no estaba Abierta. */
  cerrarPregunta(id: string): Promise<boolean>;
  /** Votos emitidos por cada grupo en la pregunta (grupoId → cantidad). No dice qué votaron. */
  votosEmitidosPorGrupo(preguntaId: string): Promise<Map<string, number>>;
  /** Guarda el archivo de imagen de una opción y devuelve su ruta en el almacenamiento. */
  subirImagen(imagen: { preguntaId: string; opcionId: string; contenido: Uint8Array; tipo: TipoDeImagen }): Promise<string>;
  borrarImagen(ruta: string): Promise<void>;
  /**
   * Asigna (o quita, con null) la imagen de una opción, de forma atómica: solo si la pregunta
   * sigue en Borrador. Devuelve false si ya no lo estaba.
   */
  asignarImagenDeOpcion(cambio: { preguntaId: string; opcionId: string; ruta: string | null }): Promise<boolean>;
  /** Votos recibidos por cada opción de la pregunta (opcionId → cantidad). */
  votosPorOpcion(preguntaId: string): Promise<Map<string, number>>;
  /** Preguntas en las que el puesto ya votó. Nunca expone qué opción eligió. */
  preguntasVotadasPorPuesto(puestoId: string): Promise<Set<string>>;
  /**
   * Guarda el voto de forma atómica: solo si la pregunta sigue Abierta y el grupo no ha usado
   * todos sus votos habilitados al lanzar. Lanza ConflictoDeUnicidad("voto") si el puesto ya votó.
   */
  insertarVoto(voto: {
    puestoId: string;
    grupoId: string;
    preguntaId: string;
    opcionId: string;
  }): Promise<ResultadoInsertarVoto>;
}
