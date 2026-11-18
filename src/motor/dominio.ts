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

/** Código con el que se vota en nombre de un puesto, con formato "XXX-XXX". */
export type CodigoDePuesto = string;

export interface DatosNuevoGrupo {
  nombre: string;
  votosHabilitados: number;
}
