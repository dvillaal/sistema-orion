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
  // Una fila por opción elegida, como en la base: un voto múltiple ocupa varias filas.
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

    async agregarPuestos({ grupoId, puestos }) {
      await cederTurno();
      const grupo = grupos.find((g) => g.id === grupoId);
      if (!grupo) return false;
      const enUso = new Set(grupos.flatMap((g) => g.puestos.map((p) => p.codigo)));
      const numeros = new Set(grupo.puestos.map((p) => p.numero));
      if (puestos.some((p) => enUso.has(p.codigo) || numeros.has(p.numero))) {
        throw new ConflictoDeUnicidad("codigo");
      }
      grupo.puestos.push(...puestos.map((p) => ({ id: randomUUID(), ...p, invalidado: false })));
      grupo.votosHabilitados += puestos.length;
      return true;
    },

    async invalidarPuesto({ grupoId, puestoId }) {
      await cederTurno();
      // Todo lo que sigue es síncrono, así que es atómico como la función invalidar_puesto de la base.
      const grupo = grupos.find((g) => g.id === grupoId);
      const puesto = grupo?.puestos.find((p) => p.id === puestoId && !p.invalidado);
      if (!grupo || !puesto) return "no_vigente";
      if (grupo.puestos.filter((p) => !p.invalidado).length <= 1) return "ultimo_puesto";
      puesto.invalidado = true;
      grupo.votosHabilitados -= 1;
      return "invalidado";
    },

    async renombrarGrupo({ grupoId, nombre }) {
      await cederTurno();
      const grupo = grupos.find((g) => g.id === grupoId);
      if (!grupo) return false;
      if (grupos.some((g) => g.id !== grupoId && g.nombre.toLowerCase() === nombre.toLowerCase())) {
        throw new ConflictoDeUnicidad("nombre");
      }
      grupo.nombre = nombre;
      return true;
    },

    async eliminarGrupo(grupoId) {
      await cederTurno();
      // Todo lo que sigue es síncrono, así que es atómico como el borrado en la base.
      const indice = grupos.findIndex((g) => g.id === grupoId);
      if (indice < 0) return "no_existe";
      if (votos.some((v) => v.grupoId === grupoId)) return "tiene_votos";
      grupos.splice(indice, 1);
      for (const pregunta of preguntas.filter((p) => p.estado === "abierta")) {
        pregunta.votosHabilitadosAlLanzar = pregunta.votosHabilitadosAlLanzar.filter((g) => g.grupoId !== grupoId);
      }
      return "eliminado";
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

    async insertarPregunta({ enunciado, multiple, opciones }) {
      const pregunta: PreguntaGuardada = {
        id: randomUUID(),
        enunciado,
        estado: "borrador",
        multiple,
        opciones: opciones.map((o) => ({ id: randomUUID(), ...o })),
        votosHabilitadosAlLanzar: [],
      };
      preguntas.push(pregunta);
      return structuredClone(pregunta);
    },

    async puestosQueVotaron(preguntaIds) {
      return new Set(votos.filter((v) => preguntaIds.includes(v.preguntaId)).map((v) => v.puestoId));
    },

    async editarPregunta({ preguntaId, enunciado, opciones }) {
      await cederTurno();
      const pregunta = preguntas.find((p) => p.id === preguntaId);
      if (pregunta?.estado !== "borrador") return false;
      const anteriores = new Map(pregunta.opciones.map((o) => [o.id, o]));
      pregunta.enunciado = enunciado;
      pregunta.opciones = opciones.map(({ id, texto, orden }) => {
        const anterior = id ? anteriores.get(id) : undefined;
        return anterior ? { ...anterior, texto, orden } : { id: randomUUID(), texto, orden };
      });
      return true;
    },

    async eliminarPregunta(id) {
      await cederTurno();
      const indice = preguntas.findIndex((p) => p.id === id);
      if (indice === -1 || preguntas[indice].estado === "abierta") return false;
      preguntas.splice(indice, 1);
      for (let i = votos.length - 1; i >= 0; i--) if (votos[i].preguntaId === id) votos.splice(i, 1);
      return true;
    },

    async preguntasVotadasPorPuesto(puestoId) {
      return new Set(votos.filter((v) => v.puestoId === puestoId).map((v) => v.preguntaId));
    },

    async cerrarPregunta(id, cerradaEn) {
      await cederTurno();
      const pregunta = preguntas.find((p) => p.id === id);
      if (pregunta?.estado !== "abierta") return false;
      pregunta.estado = "cerrada";
      pregunta.cerradaEn = cerradaEn;
      return true;
    },

    async votosEmitidosPorGrupo(preguntaId) {
      const conteo = new Map<string, number>();
      const vistos = new Set<string>();
      for (const v of votos.filter((v) => v.preguntaId === preguntaId)) {
        if (vistos.has(v.puestoId)) continue;
        vistos.add(v.puestoId);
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

    async copiarImagen({ ruta, preguntaId, opcionId }) {
      const copia = `${preguntaId}/${opcionId}-${crypto.randomUUID()}`;
      imagenes.set(copia, new Uint8Array(imagenes.get(ruta) ?? []));
      return copia;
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
      const { opcionIds, ...datos } = voto;
      if (opcionIds.length < 1 || (!pregunta.multiple && opcionIds.length > 1) || new Set(opcionIds).size !== opcionIds.length) {
        return "opciones_no_validas";
      }
      const puesto = grupos.find((g) => g.id === voto.grupoId)?.puestos.find((p) => p.id === voto.puestoId);
      if (!puesto || puesto.invalidado) return "puesto_invalidado";
      const habilitados =
        pregunta.votosHabilitadosAlLanzar.find((g) => g.grupoId === voto.grupoId)?.votosHabilitados ?? 0;
      const usados = new Set(
        votos.filter((v) => v.preguntaId === voto.preguntaId && v.grupoId === voto.grupoId).map((v) => v.puestoId),
      ).size;
      if (usados >= habilitados) return "sin_votos_habilitados";
      if (votos.some((v) => v.puestoId === voto.puestoId && v.preguntaId === voto.preguntaId)) {
        throw new ConflictoDeUnicidad("voto");
      }
      votos.push(...opcionIds.map((opcionId) => ({ ...datos, opcionId })));
      return "registrado";
    },
  };
}
