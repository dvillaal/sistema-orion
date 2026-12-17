"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import type { Pregunta } from "@/motor/motor";
import { ImagenOpcion } from "../componentes/imagen-opcion";
import { LogoBogota, TituloImpulso } from "../componentes/marca";
import { consultarVotacion, ingresarVotante, votar, type VotanteVisible } from "./acciones";

const CLAVE_CODIGO = "orion.codigoDePuesto";
const INTERVALO_MS = 8000;

type Aviso = { tipo: "exito" | "error"; texto: string };

const SIN_CONEXION = "No hay conexión con el servidor. Revisa tu internet e inténtalo de nuevo.";

function leerCodigoGuardado(): string | null {
  try {
    return localStorage.getItem(CLAVE_CODIGO);
  } catch {
    return null;
  }
}

function guardarCodigo(codigo: string | null) {
  try {
    if (codigo) localStorage.setItem(CLAVE_CODIGO, codigo);
    else localStorage.removeItem(CLAVE_CODIGO);
  } catch {
    // Sin almacenamiento (modo privado): el votante volverá a escribir su código.
  }
}

export function PantallaVotacion() {
  const [votante, setVotante] = useState<VotanteVisible | null>(null);
  const [cargandoInicial, setCargandoInicial] = useState(true);
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const [codigoInicial, setCodigoInicial] = useState("");

  // Al abrir, recupera el código recordado en este dispositivo y lo valida en el servidor.
  useEffect(() => {
    const guardado = leerCodigoGuardado();
    const validar = guardado ? ingresarVotante(guardado) : Promise.resolve(null);
    validar
      .then((r) => {
        if (r?.ok) setVotante(r.votante);
        else if (r?.bloqueado) {
          // No se comprobó el código: se conserva para reintentar.
          setCodigoInicial(guardado ?? "");
          setAviso({ tipo: "error", texto: r.error });
        } else if (r) guardarCodigo(null);
      })
      .catch(() => {
        // Sin conexión: deja el código escrito para que el votante solo pulse Ingresar.
        setCodigoInicial(guardado ?? "");
        setAviso({ tipo: "error", texto: SIN_CONEXION });
      })
      .finally(() => setCargandoInicial(false));
  }, []);

  const salir = useCallback((motivo?: Aviso) => {
    guardarCodigo(null);
    setVotante(null);
    setAviso(motivo ?? null);
  }, []);

  if (!votante) {
    return (
      <PortadaInicio>
        {aviso && <AvisoVisible aviso={aviso} />}
        {cargandoInicial ? (
          <p className="aviso cargando">Cargando…</p>
        ) : (
          <FormularioCodigo
            codigoInicial={codigoInicial}
            alIngresar={(v) => {
              guardarCodigo(v.codigo);
              setAviso(null);
              setVotante(v);
            }}
          />
        )}
      </PortadaInicio>
    );
  }

  return <SesionVotante votante={votante} alSalir={salir} />;
}

/**
 * Inicio del diseño. En PC es la imagen del Canva con los controles encima (en el lugar de las
 * barras naranjas); en celular, franjas recortadas del diseño vertical con los botones en medio.
 */
function PortadaInicio({ children }: { children: ReactNode }) {
  return (
    <div className="inicio">
      <main className="lienzo-inicio">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/diseno/impulso/movil-cabecera.webp"
          alt="Scouts de Colombia"
          className="solo-movil franja-movil cabecera-movil"
          width={1080}
          height={228}
        />
        <TituloImpulso />
        <div className="acciones-inicio">
          {children}
          <Link href="/resultados" className="barra-naranja enlace-resultados">
            Consulte los Resultados
          </Link>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/diseno/impulso/movil-ilustracion.webp"
          alt=""
          className="solo-movil franja-movil ilustracion-movil"
          width={1080}
          height={544}
        />
        <p className="asamblea">Asamblea Regional Rover</p>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/diseno/impulso/movil-bogota.webp"
          alt="Scouts de Colombia, Región Bogotá"
          className="solo-movil franja-movil bogota-movil"
          width={1080}
          height={190}
        />
        <footer className="creditos-inicio">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/diseno/impulso/movil-creditos.webp"
            alt=""
            className="solo-movil franja-movil"
            width={1080}
            height={159}
          />
          <div>
            <div className="texto-creditos">
              <p>
                Desarrollado por la Comisión Regional de Proyectos de Antioquia Scout con amor para los Jóvenes de
                nuestro País
              </p>
              <p>David Henao Londoño - Comisionado</p>
              <p>David Villa Alzate - Desarrollo Tecnológico</p>
            </div>
            <Link href="/admin" className="acceso-admin">
              Administración
            </Link>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/diseno/impulso/logo-antioquia.webp"
            alt="Antioquia Scout"
            className="solo-movil logo-antioquia"
            width={255}
            height={115}
          />
        </footer>
      </main>
    </div>
  );
}

function AvisoVisible({ aviso }: { aviso: Aviso }) {
  return (
    <p className={`aviso ${aviso.tipo}`} role={aviso.tipo === "error" ? "alert" : "status"}>
      {aviso.texto}
    </p>
  );
}

function FormularioCodigo({
  codigoInicial,
  alIngresar,
}: {
  codigoInicial: string;
  alIngresar: (v: VotanteVisible) => void;
}) {
  const [error, setError] = useState<string>();
  const [enviando, iniciar] = useTransition();

  return (
    <form
      className="formulario-codigo"
      action={(datos) =>
        iniciar(async () => {
          try {
            const r = await ingresarVotante(String(datos.get("codigo") ?? ""));
            if (r.ok) alIngresar(r.votante);
            else setError(r.error);
          } catch {
            setError(SIN_CONEXION);
          }
        })
      }
    >
      <label htmlFor="codigo" className="solo-lectores">
        Ingrese su código de votación
      </label>
      <div className="barra-naranja">
        <input
          id="codigo"
          name="codigo"
          required
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          // Los códigos son de 4 números: abre el teclado numérico en el celular.
          inputMode="numeric"
          placeholder="Ingrese su Código de Votación"
          defaultValue={codigoInicial}
          className="entrada-codigo"
        />
        <button type="submit" className="boton-entrar" disabled={enviando} aria-label="Ingresar a votar">
          {enviando ? "…" : "→"}
        </button>
      </div>
      {error && (
        <p className="aviso error" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}

function SesionVotante({ votante, alSalir }: { votante: VotanteVisible; alSalir: (motivo?: Aviso) => void }) {
  const [pendientes, setPendientes] = useState<Pregunta[] | null>(null);
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const [sinConexion, setSinConexion] = useState(false);

  // Preguntas ya votadas aquí: una consulta que salió antes del voto no debe volver a mostrarlas.
  const votadas = useRef(new Set<string>());
  const consultando = useRef(false);
  const repetir = useRef(false);
  const actualizar = useCallback(async () => {
    // Sin pedidos mientras la pestaña está oculta ni encima de uno que aún no responde: no ahogar la base.
    if (consultando.current || document.hidden) return;
    consultando.current = true;
    try {
      do {
        repetir.current = false;
        const r = await consultarVotacion(votante.codigo);
        setSinConexion(false);
        if (!r.ok) {
          // El código dejó de ser válido (por ejemplo, fue invalidado).
          alSalir({ tipo: "error", texto: r.error });
          return;
        }
        setPendientes(r.preguntas.filter((p) => !votadas.current.has(p.id)));
      } while (repetir.current);
    } catch {
      // Se reintenta solo en la próxima actualización.
      setSinConexion(true);
    } finally {
      consultando.current = false;
    }
  }, [votante.codigo, alSalir]);

  // Se actualiza sola cada pocos segundos para mostrar las preguntas recién lanzadas.
  useEffect(() => {
    const primera = setTimeout(actualizar, 0);
    const intervalo = setInterval(actualizar, INTERVALO_MS);
    return () => {
      clearTimeout(primera);
      clearInterval(intervalo);
    };
  }, [actualizar]);

  // Se vota una pregunta a la vez, en el orden en que se lanzaron.
  const actual = pendientes?.[0];

  return (
    <div className="escenario-votacion">
      <main className="sesion-votante">
        <LogoBogota className="solo-movil logo-bogota-votacion" />
        <header className="cabecera-impulso">
          <p>Está votando: {votante.grupo}</p>
          <p>Votos Habilitados: {String(votante.votosHabilitados).padStart(2, "0")}</p>
        </header>

        {sinConexion && <AvisoVisible aviso={{ tipo: "error", texto: "Sin conexión con el servidor. Reintentando…" }} />}
        {aviso && <AvisoVisible aviso={aviso} />}

        {pendientes === null ? (
          <p className="tarjeta-impulso">Buscando preguntas…</p>
        ) : !actual ? (
          <div className="tarjeta-impulso sin-pendientes">
            <p>No tienes preguntas pendientes.</p>
            <p className="suave">Esta pantalla se actualiza sola cuando se lance una pregunta.</p>
          </div>
        ) : (
          <TarjetaPregunta
            // La clave reinicia la elección y el carrusel al pasar a otra pregunta.
            key={actual.id}
            pregunta={actual}
            restantes={pendientes.length - 1}
            codigo={votante.codigo}
            alTerminar={(resultado) => {
              setAviso(resultado);
              if (resultado.tipo === "exito") {
                votadas.current.add(actual.id);
                setPendientes((previas) => previas?.filter((p) => p.id !== actual.id) ?? null);
              }
              // Si hay una consulta en curso, se repite al terminar: la actual pudo salir antes del voto.
              repetir.current = true;
              void actualizar();
            }}
          />
        )}

        <footer className="pie-votante">
          <p className="puesto">Puesto {votante.puesto}</p>
          <div className="enlaces-votante">
            <Link href="/resultados" className="boton-pildora secundario">
              Ver resultados
            </Link>
            <button type="button" className="boton-pildora secundario" onClick={() => alSalir()}>
              Cambiar código
            </button>
          </div>
        </footer>
      </main>
    </div>
  );
}

function TarjetaPregunta({
  pregunta,
  restantes,
  codigo,
  alTerminar,
}: {
  pregunta: Pregunta;
  restantes: number;
  codigo: string;
  alTerminar: (aviso: Aviso) => void;
}) {
  const [elegidas, setElegidas] = useState<string[]>([]);
  const [confirmando, setConfirmando] = useState(false);
  const [enviando, iniciar] = useTransition();
  // En el orden de la pregunta, no en el que se tocaron.
  const opcionesElegidas = pregunta.opciones.filter((o) => elegidas.includes(o.id));
  const conImagenes = pregunta.opciones.some((o) => o.imagen);
  const hayEleccion = elegidas.length > 0;

  function alternar(opcionId: string) {
    if (!pregunta.multiple) return setElegidas([opcionId]);
    setElegidas((actuales) =>
      actuales.includes(opcionId) ? actuales.filter((id) => id !== opcionId) : [...actuales, opcionId],
    );
  }

  function enviar() {
    if (!hayEleccion) return;
    iniciar(async () => {
      try {
        const r = await votar({ codigo, preguntaId: pregunta.id, opcionIds: opcionesElegidas.map((o) => o.id) });
        alTerminar(
          r.ok
            ? { tipo: "exito", texto: "✓ Tu voto quedó registrado." }
            : { tipo: "error", texto: r.error },
        );
      } catch {
        // No sabemos si el voto llegó: al actualizar, la pregunta desaparece si quedó registrado.
        // Reintentar es seguro: el servidor acepta un solo voto por puesto y pregunta.
        setConfirmando(false);
        alTerminar({
          tipo: "error",
          texto: "No hubo conexión al enviar y no sabemos si tu voto llegó. Si la pregunta sigue aquí, vuelve a intentarlo: solo se cuenta un voto.",
        });
      }
    });
  }

  return (
    <section className="pregunta-votante" aria-labelledby={`enunciado-${pregunta.id}`}>
      <p className="etiqueta-pregunta">Pregunta:</p>
      <div className="caja-pregunta">
        <h2 id={`enunciado-${pregunta.id}`}>{pregunta.enunciado}</h2>
        {pregunta.multiple && <p className="suave">Puedes elegir varias opciones.</p>}
        {restantes > 0 && (
          <p className="suave">
            Después de esta {restantes === 1 ? "queda 1 pregunta" : `quedan ${restantes} preguntas`}.
          </p>
        )}
      </div>

      <div className="columna-opciones">
        {conImagenes ? (
          <CarruselOpciones
            pregunta={pregunta}
            elegidas={elegidas}
            deshabilitado={confirmando || enviando}
            alElegir={alternar}
          />
        ) : (
          <fieldset disabled={confirmando || enviando} className="opciones-votante">
            <legend className="solo-lectores">{pregunta.multiple ? "Elige una o varias opciones" : "Elige una opción"}</legend>
            {pregunta.opciones.map((opcion) => (
              <label
                key={opcion.id}
                className={`opcion-votante${elegidas.includes(opcion.id) ? " elegida" : ""}`}
              >
                <input
                  type={pregunta.multiple ? "checkbox" : "radio"}
                  name={`pregunta-${pregunta.id}`}
                  value={opcion.id}
                  checked={elegidas.includes(opcion.id)}
                  onChange={() => alternar(opcion.id)}
                />
                <span>{opcion.texto}</span>
              </label>
            ))}
          </fieldset>
        )}

        {!confirmando ? (
          <button type="button" className="boton-pildora" disabled={!hayEleccion} onClick={() => setConfirmando(true)}>
            {hayEleccion ? "Votar" : pregunta.multiple ? "Elige una o varias opciones" : "Elige una opción"}
          </button>
        ) : (
          <div className="confirmacion tarjeta-impulso">
            <p>
              ¿Confirmas tu voto por <strong>{opcionesElegidas.map((o) => o.texto).join(", ")}</strong>? No se podrá
              cambiar.
            </p>
            <div className="fila-botones">
              <button
                type="button"
                className="boton-pildora secundario"
                disabled={enviando}
                onClick={() => setConfirmando(false)}
              >
                Volver
              </button>
              <button type="button" className="boton-pildora" disabled={enviando} onClick={enviar}>
                {enviando ? "Enviando…" : "Confirmar voto"}
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

/**
 * Una opción a la vez, con su imagen grande: se pasa con las flechas o deslizando el dedo,
 * y se elige tocando el nombre.
 */
function CarruselOpciones({
  pregunta,
  elegidas,
  deshabilitado,
  alElegir,
}: {
  pregunta: Pregunta;
  elegidas: string[];
  deshabilitado: boolean;
  alElegir: (opcionId: string) => void;
}) {
  const [indice, setIndice] = useState(0);
  const inicioToque = useRef<number | null>(null);
  const total = pregunta.opciones.length;
  const opcion = pregunta.opciones[indice];
  const elegida = elegidas.includes(opcion.id);
  const mover = (delta: number) => setIndice((i) => (i + delta + total) % total);

  return (
    <div
      className="carrusel"
      onTouchStart={(e) => {
        inicioToque.current = e.touches[0].clientX;
      }}
      onTouchEnd={(e) => {
        if (inicioToque.current === null) return;
        const desplazamiento = e.changedTouches[0].clientX - inicioToque.current;
        inicioToque.current = null;
        if (Math.abs(desplazamiento) > 40) mover(desplazamiento < 0 ? 1 : -1);
      }}
    >
      <div className="marco-carrusel">
        <button type="button" className="flecha" aria-label="Opción anterior" onClick={() => mover(-1)}>
          ←
        </button>
        <div className="imagen-carrusel">
          {opcion.imagen ? <ImagenOpcion src={opcion.imagen} /> : <p className="sin-imagen">{opcion.texto}</p>}
        </div>
        <button type="button" className="flecha" aria-label="Opción siguiente" onClick={() => mover(1)}>
          →
        </button>
      </div>
      <button
        type="button"
        className={`boton-pildora nombre-opcion${elegida ? " elegida" : ""}`}
        aria-pressed={elegida}
        disabled={deshabilitado}
        onClick={() => alElegir(opcion.id)}
      >
        {elegida ? `✓ ${opcion.texto}` : opcion.texto}
      </button>
      <p className="suave contador-carrusel" aria-live="polite">
        Opción {indice + 1} de {total} ·{" "}
        {pregunta.multiple
          ? `toca el nombre para elegirla o quitarla (${elegidas.length} elegida${elegidas.length === 1 ? "" : "s"})`
          : "toca el nombre para elegirla"}
      </p>
    </div>
  );
}
