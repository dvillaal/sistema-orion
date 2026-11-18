import { randomUUID } from "node:crypto";
import {
  ConflictoDeUnicidad,
  type GrupoGuardado,
  type PreguntaGuardada,
  type Repositorio,
} from "./repositorio";

/**
 * Repositorio en memoria para las pruebas. Imita las restricciones de unicidad
 * de la base de datos (nombre de grupo sin distinguir mayúsculas y código de puesto).
 */
/**
 * Cede el turno al event loop, como haría una consulta real a la base. Así las pruebas de
 * operaciones simultáneas (dos votos, dos lanzamientos) ejercitan las guardas atómicas.
 */
function cederTurno(): Promise<void> {
  return Promise.resolve();
}

export function crearRepositorioEnMemoria(): Repositorio {
  const grupos: GrupoGuardado[] = [];
  const preguntas: PreguntaGuardada[] = [];
  const votos: { puestoId: string; grupoId: string; preguntaId: string; opcionId: string }[] = [];
  const imagenes = new Map<string, Uint8Array>();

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
      await cederTurno();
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

    async buscarPuesto(codigo) {
      for (const grupo of grupos) {
        const puesto = grupo.puestos.find((p) => p.codigo === codigo);
        if (puesto) return structuredClone({ puesto, grupo: { id: grupo.id, nombre: grupo.nombre } });
      }
      return undefined;
    },

    async listarPreguntas() {
      return structuredClone(preguntas);
    },

    async obtenerPregunta(id) {
      const pregunta = preguntas.find((p) => p.id === id);
      return pregunta && structuredClone(pregunta);
    },

    async lanzarPregunta(id, votosHabilitadosAlLanzar) {
      await cederTurno();
      const pregunta = preguntas.find((p) => p.id === id);
      if (!pregunta || pregunta.estado !== "borrador") return false;
      pregunta.estado = "abierta";
      pregunta.votosHabilitadosAlLanzar = structuredClone(votosHabilitadosAlLanzar);
      return true;
    },

    async insertarPregunta({ enunciado, opciones }) {
      const pregunta: PreguntaGuardada = {
        id: randomUUID(),
        enunciado,
        estado: "borrador",
        opciones: opciones.map((o) => ({ id: randomUUID(), ...o })),
        votosHabilitadosAlLanzar: [],
      };
      preguntas.push(pregunta);
      return structuredClone(pregunta);
    },

    async preguntasVotadasPorPuesto(puestoId) {
      return new Set(votos.filter((v) => v.puestoId === puestoId).map((v) => v.preguntaId));
    },

    async cerrarPregunta(id) {
      await cederTurno();
      const pregunta = preguntas.find((p) => p.id === id);
      if (pregunta?.estado !== "abierta") return false;
      pregunta.estado = "cerrada";
      return true;
    },

    async votosEmitidosPorGrupo(preguntaId) {
      const conteo = new Map<string, number>();
      for (const v of votos.filter((v) => v.preguntaId === preguntaId)) {
        conteo.set(v.grupoId, (conteo.get(v.grupoId) ?? 0) + 1);
      }
      return conteo;
    },

    async subirImagen({ preguntaId, opcionId, contenido }) {
      const ruta = `${preguntaId}/${opcionId}-${crypto.randomUUID()}`;
      imagenes.set(ruta, contenido);
      return ruta;
    },

    async borrarImagen(ruta) {
      imagenes.delete(ruta);
    },

    async asignarImagenDeOpcion({ preguntaId, opcionId, ruta }) {
      await cederTurno();
      const pregunta = preguntas.find((p) => p.id === preguntaId);
      const opcion = pregunta?.opciones.find((o) => o.id === opcionId);
      if (pregunta?.estado !== "borrador" || !opcion) return false;
      opcion.imagen = ruta ? { ruta, url: `memoria://${ruta}` } : undefined;
      return true;
    },

    async votosPorOpcion(preguntaId) {
      const conteo = new Map<string, number>();
      for (const v of votos.filter((v) => v.preguntaId === preguntaId)) {
        conteo.set(v.opcionId, (conteo.get(v.opcionId) ?? 0) + 1);
      }
      return conteo;
    },

    async insertarVoto(voto) {
      await cederTurno();
      // Todo lo que sigue es síncrono, así que es atómico como la función emitir_voto de la base.
      const pregunta = preguntas.find((p) => p.id === voto.preguntaId);
      if (pregunta?.estado !== "abierta") return "pregunta_no_abierta";
      const habilitados =
        pregunta.votosHabilitadosAlLanzar.find((g) => g.grupoId === voto.grupoId)?.votosHabilitados ?? 0;
      const usados = votos.filter((v) => v.preguntaId === voto.preguntaId && v.grupoId === voto.grupoId).length;
      if (usados >= habilitados) return "sin_votos_habilitados";
      if (votos.some((v) => v.puestoId === voto.puestoId && v.preguntaId === voto.preguntaId)) {
        throw new ConflictoDeUnicidad("voto");
      }
      votos.push({ ...voto });
      return "registrado";
    },
  };
}
