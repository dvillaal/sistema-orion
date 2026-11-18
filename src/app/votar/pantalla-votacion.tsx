"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import type { Pregunta, Resultados } from "@/motor/motor";
import { ImagenOpcion } from "../componentes/imagen-opcion";
import { ResultadosPregunta } from "../componentes/resultados-pregunta";
import { consultarVotacion, ingresarVotante, votar, type VotanteVisible } from "./acciones";

const CLAVE_CODIGO = "orion.codigoDePuesto";
const INTERVALO_MS = 2500;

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
        else if (r) guardarCodigo(null);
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

  if (cargandoInicial) return <p className="suave">Cargando…</p>;

  if (!votante) {
    return (
      <>
        {aviso && <AvisoVisible aviso={aviso} />}
        <FormularioCodigo
          codigoInicial={codigoInicial}
          alIngresar={(v) => {
            guardarCodigo(v.codigo);
            setAviso(null);
            setVotante(v);
          }}
        />
      </>
    );
  }

  return <SesionVotante votante={votante} alSalir={salir} />;
}

function AvisoVisible({ aviso }: { aviso: Aviso }) {
  return (
    <p className={aviso.tipo} role={aviso.tipo === "error" ? "alert" : "status"}>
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
      className="tarjeta"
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
      <label>
        Código de puesto
        <input
          name="codigo"
          required
          autoFocus
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          placeholder="ABC-234"
          defaultValue={codigoInicial}
          className="entrada-codigo"
        />
      </label>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <button type="submit" disabled={enviando}>
        {enviando ? "Verificando…" : "Ingresar"}
      </button>
    </form>
  );
}

function SesionVotante({ votante, alSalir }: { votante: VotanteVisible; alSalir: (motivo?: Aviso) => void }) {
  const [pendientes, setPendientes] = useState<Pregunta[] | null>(null);
  const [resultados, setResultados] = useState<Resultados[]>([]);
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const [sinConexion, setSinConexion] = useState(false);

  const actualizar = useCallback(async () => {
    try {
      const r = await consultarVotacion(votante.codigo);
      setSinConexion(false);
      if (r.ok) {
        setPendientes(r.preguntas);
        setResultados(r.resultados);
      }
      // El código dejó de ser válido (por ejemplo, fue invalidado).
      else alSalir({ tipo: "error", texto: r.error });
    } catch {
      // Se reintenta solo en la próxima actualización.
      setSinConexion(true);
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

  return (
    <>
      <div className="tarjeta identidad-votante">
        <div>
          <strong>{votante.grupo}</strong>
          <span className="suave"> · Puesto {votante.puesto}</span>
        </div>
        <button type="button" className="secundario" onClick={() => alSalir()}>
          Cambiar código
        </button>
      </div>

      {sinConexion && <AvisoVisible aviso={{ tipo: "error", texto: "Sin conexión con el servidor. Reintentando…" }} />}
      {aviso && <AvisoVisible aviso={aviso} />}

      {pendientes === null ? (
        <p className="suave">Buscando preguntas…</p>
      ) : pendientes.length === 0 ? (
        <p className="tarjeta suave">No tienes preguntas pendientes. Esta pantalla se actualiza sola.</p>
      ) : (
        pendientes.map((pregunta) => (
          <TarjetaPregunta
            key={pregunta.id}
            pregunta={pregunta}
            codigo={votante.codigo}
            alTerminar={(resultado) => {
              setAviso(resultado);
              void actualizar();
            }}
          />
        ))
      )}

      {resultados.length > 0 && (
        <section className="tarjeta">
          <h2>Resultados</h2>
          {resultados.map((r) => (
            <div key={r.preguntaId} className="resultado-votante">
              <h3>{r.enunciado}</h3>
              <ResultadosPregunta resultados={r} />
            </div>
          ))}
        </section>
      )}
    </>
  );
}

function TarjetaPregunta({
  pregunta,
  codigo,
  alTerminar,
}: {
  pregunta: Pregunta;
  codigo: string;
  alTerminar: (aviso: Aviso) => void;
}) {
  const [elegida, setElegida] = useState<string | null>(null);
  const [confirmando, setConfirmando] = useState(false);
  const [enviando, iniciar] = useTransition();
  const opcionElegida = pregunta.opciones.find((o) => o.id === elegida);

  function enviar() {
    if (!elegida) return;
    iniciar(async () => {
      try {
        const r = await votar({ codigo, preguntaId: pregunta.id, opcionId: elegida });
        alTerminar(
          r.ok
            ? { tipo: "exito", texto: `Tu voto en «${pregunta.enunciado}» fue registrado.` }
            : { tipo: "error", texto: r.error },
        );
      } catch {
        // No sabemos si el voto llegó: al actualizar, la pregunta desaparece si quedó registrado.
        setConfirmando(false);
        alTerminar({
          tipo: "error",
          texto: "No hubo conexión al enviar. Si la pregunta sigue aquí, tu voto no se registró: vuelve a intentarlo.",
        });
      }
    });
  }

  return (
    <section className="tarjeta pregunta-votante">
      <h2>{pregunta.enunciado}</h2>
      <fieldset disabled={confirmando || enviando} className="opciones-votante">
        <legend className="suave">Elige una opción</legend>
        {pregunta.opciones.map((opcion) => (
          <label key={opcion.id} className={`opcion-votante${elegida === opcion.id ? " elegida" : ""}`}>
            <input
              type="radio"
              name={`pregunta-${pregunta.id}`}
              value={opcion.id}
              checked={elegida === opcion.id}
              onChange={() => setElegida(opcion.id)}
            />
            <span className="contenido-opcion">
              {opcion.imagen && <ImagenOpcion src={opcion.imagen} />}
              {opcion.texto}
            </span>
          </label>
        ))}
      </fieldset>

      {!confirmando ? (
        <button type="button" disabled={!elegida} onClick={() => setConfirmando(true)}>
          Votar
        </button>
      ) : (
        <div className="confirmacion">
          <p>
            ¿Confirmas tu voto por <strong>{opcionElegida?.texto}</strong>? No se podrá cambiar.
          </p>
          <div className="fila-botones">
            <button type="button" className="secundario" disabled={enviando} onClick={() => setConfirmando(false)}>
              Volver
            </button>
            <button type="button" disabled={enviando} onClick={enviar}>
              {enviando ? "Enviando…" : "Confirmar voto"}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
