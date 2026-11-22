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
  multiple: boolean;
  opciones: OpcionGuardada[];
  /** Fecha y hora del cierre en ISO 8601 (solo en las cerradas). */
  cerradaEn?: string;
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

export type ResultadoEliminarGrupo = "eliminado" | "tiene_votos" | "no_existe";

export type ResultadoInvalidarPuesto = "invalidado" | "no_vigente" | "ultimo_puesto";

export type ResultadoInsertarVoto =
  | "registrado"
  | "pregunta_no_abierta"
  | "sin_votos_habilitados"
  | "puesto_invalidado"
  | "opciones_no_validas";

/** Puesto por crear: el motor elige su número dentro del grupo y su código. */
export interface PuestoNuevo {
  numero: number;
  codigo: CodigoDePuesto;
}

/**
 * Almacenamiento que usa el motor de votación. Tiene dos implementaciones:
 * en memoria (pruebas) y sobre Supabase Postgres (producción).
 * No contiene reglas: solo guarda y lee lo que el motor decide, con guardas atómicas
 * para los cambios que podrían cruzarse con otros simultáneos.
 */
export interface Repositorio {
  listarGrupos(): Promise<GrupoGuardado[]>;
  /** Todos los códigos de puesto, incluidos los invalidados: un código nunca se reutiliza. */
  codigosEnUso(): Promise<Set<CodigoDePuesto>>;
  /**
   * Guarda el grupo y sus puestos de forma atómica.
   * Lanza ConflictoDeUnicidad si el nombre o algún código ya existen.
   */
  insertarGrupo(nuevo: DatosNuevoGrupo & { puestos: PuestoNuevo[] }): Promise<GrupoGuardado>;
  /**
   * Agrega puestos a un grupo y suma esa cantidad a sus votos habilitados, de forma atómica.
   * Devuelve false si el grupo no existe. Lanza ConflictoDeUnicidad si un código o número ya existe.
   */
  agregarPuestos(cambio: { grupoId: string; puestos: PuestoNuevo[] }): Promise<boolean>;
  /**
   * Invalida un puesto vigente del grupo y resta un voto habilitado, de forma atómica: solo si
   * el grupo conserva al menos otro puesto vigente. Los votos ya emitidos por el puesto se conservan.
   */
  invalidarPuesto(cambio: { grupoId: string; puestoId: string }): Promise<ResultadoInvalidarPuesto>;
  /** Cambia el nombre. Devuelve false si el grupo no existe; lanza ConflictoDeUnicidad("nombre") si está repetido. */
  renombrarGrupo(cambio: { grupoId: string; nombre: string }): Promise<boolean>;
  /**
   * Elimina el grupo con sus puestos y lo quita de los votos habilitados al lanzar de las preguntas
   * abiertas (las cerradas los conservan), de forma atómica: solo si ninguno de sus puestos ha votado.
   */
  eliminarGrupo(grupoId: string): Promise<ResultadoEliminarGrupo>;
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
  insertarPregunta(nueva: { enunciado: string; multiple: boolean; opciones: { texto: string; orden: number }[] }): Promise<PreguntaGuardada>;
  /**
   * Reemplaza el enunciado y las opciones de forma atómica: solo si la pregunta sigue en Borrador.
   * Las opciones con id se actualizan, las nuevas se crean y las que no aparecen se eliminan.
   * Devuelve false si ya no estaba en Borrador.
   */
  editarPregunta(edicion: {
    preguntaId: string;
    enunciado: string;
    opciones: { id?: string; texto: string; orden: number }[];
  }): Promise<boolean>;
  /** Elimina la pregunta con sus opciones y votos, de forma atómica: solo si no está Abierta. */
  eliminarPregunta(id: string): Promise<boolean>;
  /** Pasa la pregunta de Abierta a Cerrada de forma atómica. Devuelve false si no estaba Abierta. */
  cerrarPregunta(id: string, cerradaEn: string): Promise<boolean>;
  /** Votos emitidos por cada grupo en la pregunta (grupoId → puestos que votaron). No dice qué votaron. */
  votosEmitidosPorGrupo(preguntaId: string): Promise<Map<string, number>>;
  /** Guarda el archivo de imagen de una opción y devuelve su ruta en el almacenamiento. */
  subirImagen(imagen: { preguntaId: string; opcionId: string; contenido: Uint8Array; tipo: TipoDeImagen }): Promise<string>;
  borrarImagen(ruta: string): Promise<void>;
  /** Copia un archivo de imagen para otra opción (al duplicar) y devuelve la ruta de la copia. */
  copiarImagen(copia: { ruta: string; preguntaId: string; opcionId: string }): Promise<string>;
  /**
   * Asigna (o quita, con null) la imagen de una opción, de forma atómica: solo si la pregunta
   * sigue en Borrador. Devuelve false si ya no lo estaba.
   */
  asignarImagenDeOpcion(cambio: { preguntaId: string; opcionId: string; ruta: string | null }): Promise<boolean>;
  /** Votos recibidos por cada opción de la pregunta (opcionId → cantidad). */
  votosPorOpcion(preguntaId: string): Promise<Map<string, number>>;
  /** Puestos que votaron en alguna de las preguntas dadas. Nunca expone qué opción eligieron. */
  puestosQueVotaron(preguntaIds: string[]): Promise<Set<string>>;
  /** Preguntas en las que el puesto ya votó. Nunca expone qué opción eligió. */
  preguntasVotadasPorPuesto(puestoId: string): Promise<Set<string>>;
  /**
   * Guarda el voto de forma atómica: solo si la pregunta sigue Abierta, el puesto sigue vigente
   * y el grupo no ha usado todos sus votos habilitados al lanzar. Lanza ConflictoDeUnicidad("voto") si el puesto ya votó.
   */
  insertarVoto(voto: {
    puestoId: string;
    grupoId: string;
    preguntaId: string;
    /** Una sola, salvo en preguntas de selección múltiple. */
    opcionIds: string[];
  }): Promise<ResultadoInsertarVoto>;
}
