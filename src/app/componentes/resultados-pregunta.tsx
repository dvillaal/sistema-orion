import type { Resultados } from "@/motor/motor";
import { ImagenOpcion } from "./imagen-opcion";
import { TextoVotosEmitidos } from "./texto-votos-emitidos";

/**
 * Totales por opción, de la más votada a la menos votada; en un empate se conserva el orden de la
 * pregunta. No resalta ganador ni resuelve empates: la asamblea interpreta los resultados.
 */
export function ResultadosPregunta({ resultados }: { resultados: Resultados }) {
  const { votosEmitidos, votosHabilitados } = resultados;
  // sort es estable: las opciones empatadas quedan en el orden de la pregunta.
  const opciones = [...resultados.opciones].sort((a, b) => b.votos - a.votos);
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
