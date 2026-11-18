import type { Resultados } from "@/motor/motor";
import { ImagenOpcion } from "./imagen-opcion";
import { TextoVotosEmitidos } from "./texto-votos-emitidos";

/**
 * Totales por opción en el orden de la pregunta. No resalta ganador ni resuelve empates:
 * la asamblea interpreta los resultados según sus reglas.
 */
export function ResultadosPregunta({ resultados }: { resultados: Resultados }) {
  const { opciones, votosEmitidos, votosHabilitados } = resultados;
  return (
    <div className="resultados">
      <ul>
        {opciones.map((opcion) => (
          <li key={opcion.id}>
            <div className="fila-resultado">
              <span className="contenido-opcion">
                {opcion.imagen && <ImagenOpcion src={opcion.imagen} className="miniatura" />}
                {opcion.texto}
              </span>
              <strong>
                {opcion.votos} {opcion.votos === 1 ? "voto" : "votos"}
              </strong>
            </div>
            <div className="barra" aria-hidden="true">
              <div style={{ width: `${votosEmitidos ? (opcion.votos / votosEmitidos) * 100 : 0}%` }} />
            </div>
          </li>
        ))}
      </ul>
      <TextoVotosEmitidos className="suave" votosEmitidos={votosEmitidos} votosHabilitados={votosHabilitados} />
    </div>
  );
}
