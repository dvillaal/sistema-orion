/** Grupo rover que participa en la asamblea (ver GLOSSARY.md). */
export interface Grupo {
  id: string;
  nombre: string;
  votosHabilitados: number;
  /** Puestos vigentes del grupo: uno por cada voto habilitado. */
  puestos: Puesto[];
}

/** Uno de los votos habilitados de un grupo, representado por su código de puesto. */
export interface Puesto {
  id: string;
  /** Número fijo dentro del grupo (1, 2, 3…); no cambia aunque se invaliden otros puestos. */
  numero: number;
  codigo: CodigoDePuesto;
}

/** Código con el que se vota en nombre de un puesto: 4 números ("0482"); los antiguos, "XXX-XXX". */
export type CodigoDePuesto = string;

export interface DatosNuevoGrupo {
  nombre: string;
  votosHabilitados: number;
}

export type EstadoPregunta = "borrador" | "abierta" | "cerrada";

/** Enunciado con opciones que el administrador lanza para que se vote (ver GLOSSARY.md). */
export interface Pregunta {
  id: string;
  enunciado: string;
  estado: EstadoPregunta;
  /** Selección múltiple: cada puesto puede elegir varias opciones en su único voto. */
  multiple: boolean;
  opciones: Opcion[];
}

/** Una de las respuestas posibles de una pregunta. */
export interface Opcion {
  id: string;
  texto: string;
  /** URL pública de la imagen opcional de la opción. */
  imagen?: string;
}

/** Archivo de imagen que el administrador adjunta a una opción. */
export interface ImagenNueva {
  contenido: Uint8Array;
  /** Tipo MIME declarado por el navegador, p. ej. "image/png". El motor lo valida. */
  tipo: string;
}

/** Cambios a una pregunta en Borrador: las opciones, en su nuevo orden. */
export interface EdicionPregunta {
  preguntaId: string;
  enunciado: string;
  /** Con id, una opción que ya existe (conserva su imagen); sin id, una nueva. Las que faltan se eliminan. */
  opciones: { id?: string; texto: string }[];
}

export interface DatosNuevaPregunta {
  enunciado: string;
  /** Textos de las opciones, en el orden en que se mostrarán. */
  opciones: string[];
  /** Selección múltiple (por defecto, una sola opción). */
  multiple?: boolean;
}

/** Quien vota usando un código de puesto; el sistema no lo identifica como persona. */
export interface Votante {
  codigo: CodigoDePuesto;
  puesto: { id: string; numero: number };
  grupo: { id: string; nombre: string };
}

/** Votos emitidos frente a los votos habilitados fijados al lanzar una pregunta. */
export interface VotosEmitidos {
  votosEmitidos: number;
  /** Suma de los votos habilitados fijados al lanzar. */
  votosHabilitados: number;
}

/** Cómo va una pregunta abierta. Nunca dice qué se votó. */
export interface Avance extends VotosEmitidos {
  gruposPendientes: { nombre: string; votosPendientes: number }[];
}

/**
 * Puesto que aún no vota en una pregunta abierta, para darle asistencia. Incluye el código:
 * solo para el panel de administración, nunca para la proyección.
 */
export interface PuestoSinVotar {
  grupo: string;
  numero: number;
  codigo: CodigoDePuesto;
}

/** Resultados de una pregunta cerrada: totales por opción, sin declarar ganador. */
export interface Resultados extends VotosEmitidos {
  preguntaId: string;
  enunciado: string;
  /** En el orden de la pregunta; las pantallas las muestran de la más votada a la menos votada. */
  opciones: (Opcion & { votos: number })[];
  /** Fecha y hora del cierre, en formato ISO 8601 (UTC). Falta solo si no quedó registrada. */
  cerradaEn?: string;
}

/**
 * Lo que se proyecta en la asamblea: nunca códigos de puesto, ni totales de preguntas abiertas,
 * ni qué grupos faltan por votar (eso solo lo ve el administrador en el panel).
 */
export interface VistaDeProyeccion {
  abiertas: (VotosEmitidos & { preguntaId: string; enunciado: string })[];
  /** Las preguntas cerradas, de la creada más recientemente a la más antigua. */
  cerradas: Resultados[];
}
