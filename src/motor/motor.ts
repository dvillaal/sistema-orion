import type { Grupo } from "./dominio";
import type { Repositorio } from "./repositorio";

export type { Grupo } from "./dominio";

/**
 * Motor de votación: concentra todas las reglas de la asamblea.
 * Las rutas y páginas solo traducen HTTP a llamadas a este módulo.
 */
export interface Motor {
  listarGrupos(): Promise<Grupo[]>;
}

export function crearMotor(repositorio: Repositorio): Motor {
  return {
    listarGrupos: () => repositorio.listarGrupos(),
  };
}
