import type { CodigoDePuesto, DatosNuevoGrupo } from "./dominio";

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

/**
 * El almacenamiento rechazó un dato repetido (nombre de grupo o código de puesto).
 * No es una regla: solo informa qué restricción de unicidad saltó.
 */
export class ConflictoDeUnicidad extends Error {
  constructor(readonly campo: "nombre" | "codigo") {
    super(`Valor repetido en ${campo}`);
    this.name = "ConflictoDeUnicidad";
  }
}

/**
 * Almacenamiento que usa el motor de votación. Tiene dos implementaciones:
 * en memoria (pruebas) y sobre Supabase Postgres (producción).
 * No contiene reglas: solo guarda y lee lo que el motor decide.
 */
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
}
