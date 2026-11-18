import { generarCodigoDePuesto } from "./codigo-de-puesto";
import type { CodigoDePuesto, DatosNuevoGrupo, Grupo } from "./dominio";
import { ErrorDeDominio } from "./errores";
import { ConflictoDeUnicidad, type GrupoGuardado, type Repositorio } from "./repositorio";

export type { CodigoDePuesto, DatosNuevoGrupo, Grupo, Puesto } from "./dominio";
export { ErrorDeDominio } from "./errores";

/**
 * Motor de votación: concentra todas las reglas de la asamblea.
 * Las rutas y páginas solo traducen HTTP a llamadas a este módulo.
 */
export interface Motor {
  listarGrupos(): Promise<Grupo[]>;
  registrarGrupo(datos: DatosNuevoGrupo): Promise<Grupo>;
}

export interface OpcionesMotor {
  generarCodigo?: () => CodigoDePuesto;
}

/** Un grupo, con solo sus puestos vigentes (los invalidados no se muestran ni votan). */
function aGrupo(guardado: GrupoGuardado): Grupo {
  return {
    id: guardado.id,
    nombre: guardado.nombre,
    votosHabilitados: guardado.votosHabilitados,
    puestos: guardado.puestos
      .filter((p) => !p.invalidado)
      .map(({ id, numero, codigo }) => ({ id, numero, codigo }))
      .sort((a, b) => a.numero - b.numero),
  };
}

function mismoNombre(a: string, b: string): boolean {
  return a.toLocaleLowerCase("es") === b.toLocaleLowerCase("es");
}

export function crearMotor(repositorio: Repositorio, opciones: OpcionesMotor = {}): Motor {
  const generarCodigo = opciones.generarCodigo ?? generarCodigoDePuesto;

  return {
    async listarGrupos() {
      return (await repositorio.listarGrupos()).map(aGrupo);
    },

    async registrarGrupo(datos) {
      const nombre = datos.nombre.trim();
      const { votosHabilitados } = datos;
      if (!nombre) {
        throw new ErrorDeDominio("El grupo necesita un nombre.");
      }
      if (!Number.isInteger(votosHabilitados) || votosHabilitados < 1) {
        throw new ErrorDeDominio("Los votos habilitados deben ser un número entero mayor o igual a 1.");
      }
      const existentes = await repositorio.listarGrupos();
      if (existentes.some((g) => mismoNombre(g.nombre, nombre))) {
        throw new ErrorDeDominio(`Ya existe un grupo llamado "${nombre}".`);
      }

      const enUso = await repositorio.codigosEnUso();
      const codigos: CodigoDePuesto[] = [];
      // Con ~900 millones de códigos posibles, un choque es rarísimo; el límite solo evita
      // un bucle infinito si el generador deja de producir códigos nuevos.
      let intentosRestantes = votosHabilitados * 100;
      while (codigos.length < votosHabilitados) {
        if (intentosRestantes-- <= 0) {
          throw new Error("No se pudieron generar códigos de puesto nuevos.");
        }
        const codigo = generarCodigo();
        if (!enUso.has(codigo)) {
          enUso.add(codigo);
          codigos.push(codigo);
        }
      }

      try {
        const guardado = await repositorio.insertarGrupo({
          nombre,
          votosHabilitados,
          puestos: codigos.map((codigo, i) => ({ numero: i + 1, codigo })),
        });
        return aGrupo(guardado);
      } catch (error) {
        // Otro registro simultáneo ganó la carrera.
        if (error instanceof ConflictoDeUnicidad) {
          throw new ErrorDeDominio(
            error.campo === "nombre"
              ? `Ya existe un grupo llamado "${nombre}".`
              : "Se repitió un código de puesto por casualidad. Intenta registrar el grupo de nuevo.",
          );
        }
        throw error;
      }
    },
  };
}
