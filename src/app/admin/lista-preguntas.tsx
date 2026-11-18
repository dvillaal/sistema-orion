import type { EstadoPregunta, Pregunta } from "@/motor/motor";
import { BotonLanzar } from "./boton-lanzar";

const ETIQUETA_ESTADO: Record<EstadoPregunta, string> = {
  borrador: "Borrador",
  abierta: "Abierta",
  cerrada: "Cerrada",
};

export function ListaPreguntas({ preguntas }: { preguntas: Pregunta[] }) {
  return (
    <section className="tarjeta">
      <h2>Preguntas</h2>
      {preguntas.length === 0 ? (
        <p className="suave">Todavía no hay preguntas.</p>
      ) : (
        <ol className="lista-preguntas">
          {preguntas.map((pregunta) => (
            <li key={pregunta.id}>
              <div className="encabezado-seccion">
                <strong>{pregunta.enunciado}</strong>
                <span className={`estado estado-${pregunta.estado}`}>{ETIQUETA_ESTADO[pregunta.estado]}</span>
              </div>
              <ul className="opciones-resumen">
                {pregunta.opciones.map((opcion) => (
                  <li key={opcion.id}>{opcion.texto}</li>
                ))}
              </ul>
              {pregunta.estado === "borrador" && <BotonLanzar preguntaId={pregunta.id} />}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
