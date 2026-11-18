import type { Grupo } from "./dominio";
import type { Repositorio } from "./repositorio";

export function crearRepositorioEnMemoria(): Repositorio {
  const grupos: Grupo[] = [];

  return {
    async listarGrupos() {
      return [...grupos];
    },
  };
}
