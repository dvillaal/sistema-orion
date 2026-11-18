import { randomUUID } from "node:crypto";
import { ConflictoDeUnicidad, type GrupoGuardado, type Repositorio } from "./repositorio";

/**
 * Repositorio en memoria para las pruebas. Imita las restricciones de unicidad
 * de la base de datos (nombre de grupo sin distinguir mayúsculas y código de puesto).
 */
export function crearRepositorioEnMemoria(): Repositorio {
  const grupos: GrupoGuardado[] = [];

  return {
    async listarGrupos() {
      return structuredClone(grupos);
    },

    async codigosEnUso() {
      return new Set(grupos.flatMap((g) => g.puestos.map((p) => p.codigo)));
    },

    async insertarGrupo({ nombre, votosHabilitados, puestos }) {
      // Cede el turno como lo haría una consulta real, para que las pruebas
      // puedan simular registros simultáneos.
      await Promise.resolve();
      if (grupos.some((g) => g.nombre.toLowerCase() === nombre.toLowerCase())) {
        throw new ConflictoDeUnicidad("nombre");
      }
      const enUso = new Set(grupos.flatMap((g) => g.puestos.map((p) => p.codigo)));
      if (puestos.some((p) => enUso.has(p.codigo))) {
        throw new ConflictoDeUnicidad("codigo");
      }

      const grupo: GrupoGuardado = {
        id: randomUUID(),
        nombre,
        votosHabilitados,
        puestos: puestos.map((p) => ({ id: randomUUID(), ...p, invalidado: false })),
      };
      grupos.push(grupo);
      return structuredClone(grupo);
    },
  };
}
