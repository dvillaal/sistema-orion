import type { Avance, EstadoPregunta, Pregunta, Resultados } from "@/motor/motor";
import { ImagenOpcion } from "../componentes/imagen-opcion";
import { ResultadosPregunta } from "../componentes/resultados-pregunta";
import { TextoVotosEmitidos } from "../componentes/texto-votos-emitidos";
import { BotonCerrar } from "./boton-cerrar";
import { BotonLanzar } from "./boton-lanzar";
import { EditorImagenOpcion } from "./editor-imagen-opcion";
import { BotonDuplicar, BotonEliminarCerrada, EditorPregunta } from "./editor-pregunta";

const ETIQUETA_ESTADO: Record<EstadoPregunta, string> = {
  borrador: "Borrador",
  abierta: "Abierta",
  cerrada: "Cerrada",
};

export function ListaPreguntas({
  preguntas,
  avances,
  resultados,
}: {
  preguntas: Pregunta[];
  /** Avance de cada pregunta abierta, por id. */
  avances: Map<string, Avance>;
  /** Resultados de cada pregunta cerrada, por id. */
  resultados: Map<string, Resultados>;
}) {
  return (
    <section className="tarjeta">
      <h2>Preguntas</h2>
      {preguntas.length === 0 ? (
        <p className="suave">Todavía no hay preguntas.</p>
      ) : (
        <ol className="lista-preguntas">
          {preguntas.map((pregunta) => {
            const avance = avances.get(pregunta.id);
            const resultado = resultados.get(pregunta.id);
            return (
              <li key={pregunta.id}>
                <div className="encabezado-seccion">
                  <strong>{pregunta.enunciado}</strong>
                  {pregunta.multiple && <span className="suave">Selección múltiple</span>}
                  <span className={`estado estado-${pregunta.estado}`}>{ETIQUETA_ESTADO[pregunta.estado]}</span>
                </div>

                {resultado ? (
                  <ResultadosPregunta resultados={resultado} />
                ) : pregunta.estado === "borrador" ? (
                  <EditorPregunta pregunta={pregunta}>
                    <ul className="opciones-resumen">
                      {pregunta.opciones.map((opcion) => (
                        <li key={opcion.id}>
                          <EditorImagenOpcion preguntaId={pregunta.id} opcion={opcion} />
                        </li>
                      ))}
                    </ul>
                  </EditorPregunta>
                ) : (
                  <ul className="opciones-resumen">
                    {pregunta.opciones.map((opcion) => (
                      <li key={opcion.id}>
                        {opcion.texto}
                        {opcion.imagen && <ImagenOpcion src={opcion.imagen} className="miniatura" />}
                      </li>
                    ))}
                  </ul>
                )}

                {avance && <AvancePregunta avance={avance} />}
                {pregunta.estado === "borrador" && <BotonLanzar preguntaId={pregunta.id} />}
                {pregunta.estado === "abierta" && <BotonCerrar preguntaId={pregunta.id} />}
                <BotonDuplicar preguntaId={pregunta.id} />
                {pregunta.estado === "cerrada" && <BotonEliminarCerrada preguntaId={pregunta.id} />}
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}

function AvancePregunta({ avance }: { avance: Avance }) {
  return (
    <div className="avance">
      <TextoVotosEmitidos votosEmitidos={avance.votosEmitidos} votosHabilitados={avance.votosHabilitados} />
      {avance.gruposPendientes.length === 0 ? (
        <p className="exito">Todos los grupos votaron.</p>
      ) : (
        <p className="suave">
          Faltan:{" "}
          {avance.gruposPendientes
            .map((g) => `${g.nombre} (${g.votosPendientes})`)
            .join(", ")}
        </p>
      )}
    </div>
  );
}
