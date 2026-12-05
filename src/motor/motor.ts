import { generarCodigoDePuesto, normalizarCodigoDePuesto } from "./codigo-de-puesto";
import type {
  Avance,
  Resultados,
  CodigoDePuesto,
  DatosNuevaPregunta,
  DatosNuevoGrupo,
  EdicionPregunta,
  Grupo,
  ImagenNueva,
  Pregunta,
  PuestoSinVotar,
  Votante,
  VistaDeProyeccion,
} from "./dominio";
import { ErrorDeDominio } from "./errores";
import { esTipoDeImagenPermitido, MENSAJES_IMAGEN, TAMANO_MAXIMO_IMAGEN_BYTES } from "./reglas-imagen";
import {
  ConflictoDeUnicidad,
  type GrupoGuardado,
  type PreguntaGuardada,
  type Repositorio,
  type ResultadoInsertarVoto,
} from "./repositorio";

export type {
  Avance,
  Resultados,
  CodigoDePuesto,
  DatosNuevaPregunta,
  DatosNuevoGrupo,
  EdicionPregunta,
  EstadoPregunta,
  ImagenNueva,
  Grupo,
  Opcion,
  Pregunta,
  Puesto,
  PuestoSinVotar,
  Votante,
  VistaDeProyeccion,
  VotosEmitidos,
} from "./dominio";
export { ErrorDeDominio } from "./errores";
export { MENSAJES_IMAGEN, TAMANO_MAXIMO_IMAGEN_BYTES, TIPOS_DE_IMAGEN_PERMITIDOS } from "./reglas-imagen";

/**
 * Motor de votación: concentra todas las reglas de la asamblea.
 * Las rutas y páginas solo traducen HTTP a llamadas a este módulo.
 */
export interface Motor {
  listarGrupos(): Promise<Grupo[]>;
  registrarGrupo(datos: DatosNuevoGrupo): Promise<Grupo>;
  /** Sube los votos habilitados del grupo: genera un puesto nuevo por cada voto agregado. */
  agregarVotosHabilitados(grupoId: string, cantidad: number): Promise<void>;
  /**
   * Baja un voto habilitado del grupo invalidando el puesto elegido: su código deja de votar,
   * incluso en preguntas abiertas, pero sus votos ya emitidos se conservan.
   */
  invalidarPuesto(grupoId: string, puestoId: string): Promise<void>;
  /** Corrige el nombre del grupo; sus códigos de puesto no cambian. */
  renombrarGrupo(grupoId: string, nombre: string): Promise<void>;
  /**
   * Elimina un grupo que todavía no ha votado (para corregir errores de registro). Deja de contar
   * en las preguntas abiertas; las cerradas conservan sus resultados. Un grupo que ya votó no se elimina.
   */
  eliminarGrupo(grupoId: string): Promise<void>;
  /** Puestos que ya votaron en alguna pregunta abierta, para decidir cuál invalidar. */
  puestosQueVotaronEnAbiertas(): Promise<Set<string>>;
  /** Por pregunta abierta, los puestos que pueden votar y aún no lo han hecho, ordenados por grupo y número. */
  puestosSinVotar(): Promise<Map<string, PuestoSinVotar[]>>;
  listarPreguntas(): Promise<Pregunta[]>;
  crearPregunta(datos: DatosNuevaPregunta): Promise<Pregunta>;
  /**
   * Cambia el enunciado y las opciones (texto, orden, agregar y eliminar) de una pregunta en
   * Borrador. Las opciones que se conservan mantienen su imagen.
   */
  editarPregunta(edicion: EdicionPregunta): Promise<void>;
  /**
   * Elimina una pregunta en Borrador o Cerrada, con sus opciones, imágenes y votos; sus resultados
   * desaparecen. Es irreversible. Una pregunta abierta no se elimina: primero se cierra.
   */
  eliminarPregunta(preguntaId: string): Promise<void>;
  /**
   * Crea un Borrador nuevo e independiente con el mismo enunciado, opciones e imágenes (copiadas),
   * a partir de cualquier pregunta, incluso cerrada: sirve para preparar una segunda vuelta.
   */
  duplicarPregunta(preguntaId: string): Promise<Pregunta>;
  /**
   * Adjunta, cambia o quita (con null) la imagen de una opción. Solo en Borrador: una vez
   * lanzada, las imágenes de la pregunta no cambian.
   */
  cambiarImagenDeOpcion(cambio: { preguntaId: string; opcionId: string; imagen: ImagenNueva | null }): Promise<void>;
  /** Abre la pregunta y fija los votos habilitados que tiene cada grupo en este momento. */
  lanzarPregunta(preguntaId: string): Promise<void>;
  /** Cierra una pregunta abierta. Es irreversible: una pregunta cerrada no se reabre. */
  cerrarPregunta(preguntaId: string): Promise<void>;
  /** Votos emitidos frente a votos habilitados de una pregunta abierta, y grupos que faltan. */
  avance(preguntaId: string): Promise<Avance>;
  /** Avance de cada pregunta abierta (preguntaId → avance), para el panel. */
  avanceDePreguntasAbiertas(): Promise<Map<string, Avance>>;
  /** Resultados de una pregunta. Solo existen cuando está Cerrada. */
  resultados(preguntaId: string): Promise<Resultados>;
  /** Resultados de todas las preguntas cerradas, en el orden en que se crearon. */
  resultadosDePreguntasCerradas(): Promise<Resultados[]>;
  /** Avance de las preguntas abiertas y resultados de las cerradas, para proyectar. */
  vistaDeProyeccion(): Promise<VistaDeProyeccion>;
  /** Identifica al votante por su código de puesto (acepta minúsculas, espacios o sin guion). */
  ingresar(codigoEscrito: string): Promise<Votante>;
  /** Preguntas abiertas en las que el puesto todavía puede votar. */
  preguntasPendientes(codigoEscrito: string): Promise<Pregunta[]>;
  /** Registra un voto definitivo y secreto: no devuelve ni expone la opción elegida. */
  emitirVoto(voto: { codigo: string; preguntaId: string } & ({ opcionId: string } | { opcionIds: string[] })): Promise<void>;
}

export interface OpcionesMotor {
  generarCodigo?: () => CodigoDePuesto;
  /** Hora actual; las pruebas la fijan para comprobar la fecha de cierre. */
  reloj?: () => Date;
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

function aPregunta(guardada: PreguntaGuardada): Pregunta {
  return {
    id: guardada.id,
    enunciado: guardada.enunciado,
    estado: guardada.estado,
    multiple: guardada.multiple,
    opciones: [...guardada.opciones]
      .sort((a, b) => a.orden - b.orden)
      .map(({ id, texto, imagen }) => ({ id, texto, ...(imagen && { imagen: imagen.url }) })),
  };
}

function mismoNombre(a: string, b: string): boolean {
  return a.toLocaleLowerCase("es") === b.toLocaleLowerCase("es");
}

const CODIGO_NO_VALIDO = "Ese código de puesto no es válido. Revísalo o pide uno nuevo a los administradores.";

const SOLO_EN_BORRADOR = "Solo se puede editar una pregunta mientras está en Borrador.";

const ELIMINAR_ABIERTA = "La pregunta está abierta: ciérrala primero y luego elimínala.";

const GRUPO_NO_EXISTE = "El grupo no existe.";

function nombreRepetido(nombre: string): string {
  return `Ya existe un grupo llamado "${nombre}".`;
}

/** Tope de votos que se agregan de una vez, para que un error de tipeo no genere miles de códigos. */
const MAXIMO_VOTOS_A_AGREGAR = 50;

const PUESTO_NO_VIGENTE = "Ese código de puesto no está vigente en este grupo.";

const ULTIMO_PUESTO =
  "Un grupo necesita al menos un voto habilitado. Si el grupo ya no participa, puedes eliminar el grupo.";

const YA_VOTO = "Tu puesto ya votó en esta pregunta. El voto es definitivo.";

export function crearMotor(repositorio: Repositorio, opciones: OpcionesMotor = {}): Motor {
  const generarCodigo = opciones.generarCodigo ?? generarCodigoDePuesto;
  const reloj = opciones.reloj ?? (() => new Date());

  /** Códigos nuevos, que no usa ningún puesto (ni siquiera uno invalidado). */
  async function generarCodigosNuevos(cantidad: number): Promise<CodigoDePuesto[]> {
    const enUso = await repositorio.codigosEnUso();
    const codigos: CodigoDePuesto[] = [];
    // Con 10.000 códigos posibles y pocos puestos, los choques se resuelven reintentando; el límite solo evita
    // un bucle infinito si el generador deja de producir códigos nuevos.
    let intentosRestantes = cantidad * 100;
    while (codigos.length < cantidad) {
      if (intentosRestantes-- <= 0) {
        throw new Error("No se pudieron generar códigos de puesto nuevos.");
      }
      const codigo = generarCodigo();
      if (!enUso.has(codigo)) {
        enUso.add(codigo);
        codigos.push(codigo);
      }
    }
    return codigos;
  }

  async function grupoExistente(grupoId: string): Promise<GrupoGuardado> {
    const grupo = (await repositorio.listarGrupos()).find((g) => g.id === grupoId);
    if (!grupo) throw new ErrorDeDominio(GRUPO_NO_EXISTE);
    return grupo;
  }

  /** Borra los archivos de imagen de opciones que ya no existen. Si falla, solo queda un archivo sin uso. */
  async function borrarImagenesSinUso(opciones: PreguntaGuardada["opciones"]) {
    for (const opcion of opciones) {
      if (opcion.imagen) await repositorio.borrarImagen(opcion.imagen.ruta).catch(() => undefined);
    }
  }

  async function preguntaExistente(preguntaId: string): Promise<PreguntaGuardada> {
    const pregunta = await repositorio.obtenerPregunta(preguntaId);
    if (!pregunta) throw new ErrorDeDominio("La pregunta no existe.");
    return pregunta;
  }

  /** Avance contra los votos habilitados fijados al lanzar; los nombres vienen de los grupos actuales. */
  async function calcularAvance(pregunta: PreguntaGuardada, nombres: Map<string, string>): Promise<Avance> {
    const emitidosPorGrupo = await repositorio.votosEmitidosPorGrupo(pregunta.id);
    let votosEmitidos = 0;
    let votosHabilitados = 0;
    const gruposPendientes: Avance["gruposPendientes"] = [];
    for (const { grupoId, votosHabilitados: habilitados } of pregunta.votosHabilitadosAlLanzar) {
      const emitidos = emitidosPorGrupo.get(grupoId) ?? 0;
      votosEmitidos += emitidos;
      votosHabilitados += habilitados;
      if (emitidos < habilitados) {
        gruposPendientes.push({
          nombre: nombres.get(grupoId) ?? "Grupo eliminado",
          votosPendientes: habilitados - emitidos,
        });
      }
    }
    gruposPendientes.sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
    return { votosEmitidos, votosHabilitados, gruposPendientes };
  }

  async function nombresDeGrupos(): Promise<Map<string, string>> {
    return new Map((await repositorio.listarGrupos()).map((g) => [g.id, g.nombre]));
  }

  async function avancesDeAbiertas(preguntas: PreguntaGuardada[]): Promise<Map<string, Avance>> {
    const abiertas = preguntas.filter((p) => p.estado === "abierta");
    if (abiertas.length === 0) return new Map();
    const nombres = await nombresDeGrupos();
    return new Map(
      await Promise.all(abiertas.map(async (p) => [p.id, await calcularAvance(p, nombres)] as const)),
    );
  }

  function resultadosDeCerradas(preguntas: PreguntaGuardada[]): Promise<Resultados[]> {
    return Promise.all(preguntas.filter((p) => p.estado === "cerrada").map(calcularResultados));
  }

  async function calcularResultados(pregunta: PreguntaGuardada): Promise<Resultados> {
    const [porOpcion, porGrupo] = await Promise.all([
      repositorio.votosPorOpcion(pregunta.id),
      repositorio.votosEmitidosPorGrupo(pregunta.id),
    ]);
    const opciones = aPregunta(pregunta).opciones.map((o) => ({ ...o, votos: porOpcion.get(o.id) ?? 0 }));
    return {
      preguntaId: pregunta.id,
      enunciado: pregunta.enunciado,
      opciones,
      // Puestos que votaron: en selección múltiple, un voto suma en varias opciones.
      votosEmitidos: [...porGrupo.values()].reduce((total, n) => total + n, 0),
      votosHabilitados: pregunta.votosHabilitadosAlLanzar.reduce((total, g) => total + g.votosHabilitados, 0),
      ...(pregunta.cerradaEn && { cerradaEn: pregunta.cerradaEn }),
    };
  }

  async function ingresar(codigoEscrito: string): Promise<Votante> {
    const codigo = normalizarCodigoDePuesto(codigoEscrito);
    const encontrado = await repositorio.buscarPuesto(codigo);
    if (!encontrado || encontrado.puesto.invalidado) throw new ErrorDeDominio(CODIGO_NO_VALIDO);
    return {
      codigo,
      puesto: { id: encontrado.puesto.id, numero: encontrado.puesto.numero },
      grupo: encontrado.grupo,
    };
  }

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
        throw new ErrorDeDominio(nombreRepetido(nombre));
      }

      const codigos = await generarCodigosNuevos(votosHabilitados);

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
              ? nombreRepetido(nombre)
              : "Se repitió un código de puesto por casualidad. Intenta registrar el grupo de nuevo.",
          );
        }
        throw error;
      }
    },

    async agregarVotosHabilitados(grupoId, cantidad) {
      if (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > MAXIMO_VOTOS_A_AGREGAR) {
        throw new ErrorDeDominio(
          `La cantidad de votos a agregar debe ser un número entero entre 1 y ${MAXIMO_VOTOS_A_AGREGAR}.`,
        );
      }
      const grupo = await grupoExistente(grupoId);
      // Los números siguen después del mayor, incluidos los invalidados: un número nunca se reutiliza.
      const ultimoNumero = Math.max(0, ...grupo.puestos.map((p) => p.numero));
      const codigos = await generarCodigosNuevos(cantidad);

      let agregados: boolean;
      try {
        agregados = await repositorio.agregarPuestos({
          grupoId,
          puestos: codigos.map((codigo, i) => ({ numero: ultimoNumero + i + 1, codigo })),
        });
      } catch (error) {
        // Otro cambio simultáneo usó el mismo número o código.
        if (error instanceof ConflictoDeUnicidad) {
          throw new ErrorDeDominio("Otro cambio se hizo al mismo tiempo. Intenta agregar los votos de nuevo.");
        }
        throw error;
      }
      if (!agregados) throw new ErrorDeDominio(GRUPO_NO_EXISTE);
    },

    async invalidarPuesto(grupoId, puestoId) {
      const grupo = await grupoExistente(grupoId);
      const vigentes = grupo.puestos.filter((p) => !p.invalidado);
      if (!vigentes.some((p) => p.id === puestoId)) throw new ErrorDeDominio(PUESTO_NO_VIGENTE);
      if (vigentes.length <= 1) throw new ErrorDeDominio(ULTIMO_PUESTO);

      // Otro administrador pudo invalidar un puesto entre la lectura y el cambio.
      const resultado = await repositorio.invalidarPuesto({ grupoId, puestoId });
      if (resultado === "no_vigente") throw new ErrorDeDominio(PUESTO_NO_VIGENTE);
      if (resultado === "ultimo_puesto") throw new ErrorDeDominio(ULTIMO_PUESTO);
    },

    async renombrarGrupo(grupoId, nombreEscrito) {
      const nombre = nombreEscrito.trim();
      if (!nombre) throw new ErrorDeDominio("El grupo necesita un nombre.");
      await grupoExistente(grupoId);
      const existentes = await repositorio.listarGrupos();
      if (existentes.some((g) => g.id !== grupoId && mismoNombre(g.nombre, nombre))) {
        throw new ErrorDeDominio(nombreRepetido(nombre));
      }

      let renombrado: boolean;
      try {
        renombrado = await repositorio.renombrarGrupo({ grupoId, nombre });
      } catch (error) {
        // Otro cambio simultáneo tomó ese nombre.
        if (error instanceof ConflictoDeUnicidad) throw new ErrorDeDominio(nombreRepetido(nombre));
        throw error;
      }
      if (!renombrado) throw new ErrorDeDominio(GRUPO_NO_EXISTE);
    },

    async eliminarGrupo(grupoId) {
      const grupo = await grupoExistente(grupoId);
      // La comprobación de votos y el borrado van juntos en el repositorio, por si vota a la vez.
      const resultado = await repositorio.eliminarGrupo(grupoId);
      if (resultado === "no_existe") throw new ErrorDeDominio(GRUPO_NO_EXISTE);
      if (resultado === "tiene_votos") {
        throw new ErrorDeDominio(
          `No se puede eliminar ${grupo.nombre}: ya votó en al menos una pregunta y eliminarlo cambiaría los resultados.`,
        );
      }
    },

    async puestosQueVotaronEnAbiertas() {
      const abiertas = (await repositorio.listarPreguntas()).filter((p) => p.estado === "abierta");
      if (abiertas.length === 0) return new Set();
      return repositorio.puestosQueVotaron(abiertas.map((p) => p.id));
    },

    async puestosSinVotar() {
      const abiertas = (await repositorio.listarPreguntas()).filter((p) => p.estado === "abierta");
      if (abiertas.length === 0) return new Map();
      const grupos = new Map((await repositorio.listarGrupos()).map((g) => [g.id, g]));
      return new Map(
        await Promise.all(
          abiertas.map(async (pregunta) => {
            const [votaron, emitidosPorGrupo] = await Promise.all([
              repositorio.puestosQueVotaron([pregunta.id]),
              repositorio.votosEmitidosPorGrupo(pregunta.id),
            ]);
            const pendientes: PuestoSinVotar[] = [];
            for (const { grupoId, votosHabilitados } of pregunta.votosHabilitadosAlLanzar) {
              const grupo = grupos.get(grupoId);
              // Un grupo que ya usó todos sus votos no tiene puestos que puedan votar.
              if (!grupo || (emitidosPorGrupo.get(grupoId) ?? 0) >= votosHabilitados) continue;
              for (const puesto of grupo.puestos) {
                if (!puesto.invalidado && !votaron.has(puesto.id)) {
                  pendientes.push({ grupo: grupo.nombre, numero: puesto.numero, codigo: puesto.codigo });
                }
              }
            }
            pendientes.sort((a, b) => a.grupo.localeCompare(b.grupo, "es") || a.numero - b.numero);
            return [pregunta.id, pendientes] as const;
          }),
        ),
      );
    },

    async listarPreguntas() {
      return (await repositorio.listarPreguntas()).map(aPregunta);
    },

    async crearPregunta(datos) {
      const enunciado = datos.enunciado.trim();
      if (!enunciado) throw new ErrorDeDominio("La pregunta necesita un enunciado.");
      const opciones = datos.opciones.map((texto) => texto.trim()).filter(Boolean);

      const guardada = await repositorio.insertarPregunta({
        enunciado,
        multiple: datos.multiple === true,
        opciones: opciones.map((texto, i) => ({ texto, orden: i + 1 })),
      });
      return aPregunta(guardada);
    },

    async editarPregunta({ preguntaId, enunciado: enunciadoEscrito, opciones: escritas }) {
      const enunciado = enunciadoEscrito.trim();
      if (!enunciado) throw new ErrorDeDominio("La pregunta necesita un enunciado.");
      const pregunta = await preguntaExistente(preguntaId);
      if (pregunta.estado !== "borrador") throw new ErrorDeDominio(SOLO_EN_BORRADOR);

      const opciones = escritas
        .map(({ id, texto }) => ({ id, texto: texto.trim() }))
        .filter((o) => o.texto)
        .map((o, i) => ({ ...o, orden: i + 1 }));
      const propias = new Set(pregunta.opciones.map((o) => o.id));
      const ids = opciones.flatMap((o) => (o.id ? [o.id] : []));
      if (ids.some((id) => !propias.has(id)) || new Set(ids).size !== ids.length) {
        throw new ErrorDeDominio("Las opciones no coinciden con las de esta pregunta. Recarga el panel e inténtalo de nuevo.");
      }

      if (!(await repositorio.editarPregunta({ preguntaId, enunciado, opciones }))) {
        // Se lanzó mientras se editaba.
        throw new ErrorDeDominio(SOLO_EN_BORRADOR);
      }
      const conservadas = new Set(ids);
      await borrarImagenesSinUso(pregunta.opciones.filter((o) => !conservadas.has(o.id)));
    },

    async eliminarPregunta(preguntaId) {
      const pregunta = await preguntaExistente(preguntaId);
      if (pregunta.estado === "abierta") throw new ErrorDeDominio(ELIMINAR_ABIERTA);
      // Se lanzó mientras se eliminaba.
      if (!(await repositorio.eliminarPregunta(preguntaId))) throw new ErrorDeDominio(ELIMINAR_ABIERTA);
      await borrarImagenesSinUso(pregunta.opciones);
    },

    async duplicarPregunta(preguntaId) {
      const original = await preguntaExistente(preguntaId);
      const ordenadas = [...original.opciones].sort((a, b) => a.orden - b.orden);
      const copia = await repositorio.insertarPregunta({
        enunciado: original.enunciado,
        multiple: original.multiple,
        opciones: ordenadas.map((o, i) => ({ texto: o.texto, orden: i + 1 })),
      });
      // Cada imagen se copia: así el duplicado puede cambiarla o eliminarla sin tocar la original.
      const opcionesCopia = [...copia.opciones].sort((a, b) => a.orden - b.orden);
      for (const [i, opcion] of ordenadas.entries()) {
        if (!opcion.imagen) continue;
        const opcionId = opcionesCopia[i].id;
        const ruta = await repositorio.copiarImagen({ ruta: opcion.imagen.ruta, preguntaId: copia.id, opcionId });
        if (!(await repositorio.asignarImagenDeOpcion({ preguntaId: copia.id, opcionId, ruta }))) {
          // El duplicado se lanzó mientras se copiaban las imágenes: la copia ya no se usa.
          await repositorio.borrarImagen(ruta).catch(() => undefined);
        }
      }
      return aPregunta(await preguntaExistente(copia.id));
    },

    async lanzarPregunta(preguntaId) {
      const pregunta = await preguntaExistente(preguntaId);
      if (pregunta.estado !== "borrador") {
        throw new ErrorDeDominio("Solo se puede lanzar una pregunta en Borrador.");
      }
      if (pregunta.opciones.length < 2) {
        throw new ErrorDeDominio("Una pregunta necesita al menos dos opciones para lanzarse.");
      }

      const votosHabilitadosAlLanzar = (await repositorio.listarGrupos()).map((g) => ({
        grupoId: g.id,
        votosHabilitados: g.votosHabilitados,
      }));
      if (!(await repositorio.lanzarPregunta(preguntaId, votosHabilitadosAlLanzar))) {
        // Otro administrador la lanzó al mismo tiempo.
        throw new ErrorDeDominio("Solo se puede lanzar una pregunta en Borrador.");
      }
    },

    async cambiarImagenDeOpcion({ preguntaId, opcionId, imagen }) {
      const pregunta = await preguntaExistente(preguntaId);
      if (pregunta.estado !== "borrador") throw new ErrorDeDominio(MENSAJES_IMAGEN.soloEnBorrador);
      const opcion = pregunta.opciones.find((o) => o.id === opcionId);
      if (!opcion) throw new ErrorDeDominio(MENSAJES_IMAGEN.opcionInexistente);

      let nuevaRuta: string | null = null;
      if (imagen) {
        if (imagen.contenido.byteLength === 0) throw new ErrorDeDominio(MENSAJES_IMAGEN.vacia);
        if (!esTipoDeImagenPermitido(imagen.tipo)) throw new ErrorDeDominio(MENSAJES_IMAGEN.tipoNoPermitido);
        if (imagen.contenido.byteLength > TAMANO_MAXIMO_IMAGEN_BYTES) {
          throw new ErrorDeDominio(MENSAJES_IMAGEN.demasiadoGrande);
        }
        nuevaRuta = await repositorio.subirImagen({ preguntaId, opcionId, contenido: imagen.contenido, tipo: imagen.tipo });
      }

      if (!(await repositorio.asignarImagenDeOpcion({ preguntaId, opcionId, ruta: nuevaRuta }))) {
        // Cambió mientras subía la imagen (se lanzó, o la opción ya no existe): no deja archivos huérfanos.
        if (nuevaRuta) await repositorio.borrarImagen(nuevaRuta);
        const actual = await preguntaExistente(preguntaId);
        throw new ErrorDeDominio(
          actual.estado !== "borrador" ? MENSAJES_IMAGEN.soloEnBorrador : MENSAJES_IMAGEN.opcionInexistente,
        );
      }
      // La imagen anterior ya no se usa; si no se puede borrar, solo queda un archivo sin uso.
      if (opcion.imagen) await repositorio.borrarImagen(opcion.imagen.ruta).catch(() => undefined);
    },

    async cerrarPregunta(preguntaId) {
      const pregunta = await preguntaExistente(preguntaId);
      if (pregunta.estado === "cerrada") throw new ErrorDeDominio("La pregunta ya está cerrada.");
      if (pregunta.estado !== "abierta") throw new ErrorDeDominio("La pregunta no está abierta.");
      if (!(await repositorio.cerrarPregunta(preguntaId, reloj().toISOString()))) {
        // Otro administrador la cerró al mismo tiempo.
        throw new ErrorDeDominio("La pregunta ya está cerrada.");
      }
    },

    async avance(preguntaId) {
      const pregunta = await preguntaExistente(preguntaId);
      if (pregunta.estado !== "abierta") throw new ErrorDeDominio("La pregunta no está abierta.");

      return calcularAvance(pregunta, await nombresDeGrupos());
    },

    async avanceDePreguntasAbiertas() {
      return avancesDeAbiertas(await repositorio.listarPreguntas());
    },

    async resultados(preguntaId) {
      const pregunta = await preguntaExistente(preguntaId);
      if (pregunta.estado !== "cerrada") {
        throw new ErrorDeDominio("Los resultados se muestran cuando la pregunta se cierra.");
      }
      return calcularResultados(pregunta);
    },

    async resultadosDePreguntasCerradas() {
      return resultadosDeCerradas(await repositorio.listarPreguntas());
    },

    async vistaDeProyeccion() {
      const preguntas = await repositorio.listarPreguntas();
      const [avances, cerradas] = await Promise.all([avancesDeAbiertas(preguntas), resultadosDeCerradas(preguntas)]);
      return {
        // Del avance solo se proyectan los números: los grupos pendientes quedan en el panel.
        abiertas: preguntas
          .filter((p) => avances.has(p.id))
          .map((p) => {
            const { votosEmitidos, votosHabilitados } = avances.get(p.id)!;
            return { preguntaId: p.id, enunciado: p.enunciado, votosEmitidos, votosHabilitados };
          }),
        cerradas: cerradas.reverse(),
      };
    },

    ingresar,

    async preguntasPendientes(codigoEscrito) {
      const votante = await ingresar(codigoEscrito);
      const votadas = await repositorio.preguntasVotadasPorPuesto(votante.puesto.id);
      return (await repositorio.listarPreguntas())
        .filter(
          (p) =>
            p.estado === "abierta" &&
            !votadas.has(p.id) &&
            p.votosHabilitadosAlLanzar.some((i) => i.grupoId === votante.grupo.id),
        )
        .map(aPregunta);
    },

    async emitirVoto(voto) {
      const { codigo, preguntaId } = voto;
      const opcionIds = "opcionIds" in voto ? voto.opcionIds : [voto.opcionId];
      const votante = await ingresar(codigo);
      const pregunta = await preguntaExistente(preguntaId);
      if (pregunta.estado === "cerrada") throw new ErrorDeDominio("Esta pregunta ya se cerró; tu voto no se registró.");
      if (pregunta.estado !== "abierta") throw new ErrorDeDominio("Esta pregunta todavía no está abierta.");
      if (opcionIds.length === 0) throw new ErrorDeDominio("Elige al menos una opción.");
      if (!pregunta.multiple && opcionIds.length > 1) {
        throw new ErrorDeDominio("En esta pregunta solo se puede elegir una opción.");
      }
      if (new Set(opcionIds).size !== opcionIds.length) throw new ErrorDeDominio("Elegiste la misma opción dos veces.");
      if (opcionIds.some((id) => !pregunta.opciones.some((o) => o.id === id))) {
        throw new ErrorDeDominio("Esa opción no pertenece a esta pregunta.");
      }

      const participa = pregunta.votosHabilitadosAlLanzar.some((g) => g.grupoId === votante.grupo.id);
      if (!participa) {
        throw new ErrorDeDominio("Tu grupo se registró después de lanzar esta pregunta, así que no participa en ella.");
      }
      if ((await repositorio.preguntasVotadasPorPuesto(votante.puesto.id)).has(preguntaId)) {
        throw new ErrorDeDominio(YA_VOTO);
      }

      let resultado: ResultadoInsertarVoto;
      try {
        resultado = await repositorio.insertarVoto({
          puestoId: votante.puesto.id,
          grupoId: votante.grupo.id,
          preguntaId,
          opcionIds,
        });
      } catch (error) {
        if (error instanceof ConflictoDeUnicidad) throw new ErrorDeDominio(YA_VOTO);
        throw error;
      }
      // La pregunta pudo cerrarse, o el grupo agotar sus votos, entre la lectura y el voto.
      if (resultado === "pregunta_no_abierta") {
        throw new ErrorDeDominio("Esta pregunta ya se cerró; tu voto no se registró.");
      }
      if (resultado === "puesto_invalidado") throw new ErrorDeDominio(CODIGO_NO_VALIDO);
      if (resultado === "opciones_no_validas") throw new ErrorDeDominio("Las opciones elegidas no son válidas.");
      if (resultado === "sin_votos_habilitados") {
        throw new ErrorDeDominio("Tu grupo ya usó todos sus votos habilitados en esta pregunta.");
      }
    },
  };
}
