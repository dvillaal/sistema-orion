import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { motorServidor } from "@/lib/motor-servidor";
import { TituloImpulso } from "../componentes/marca";
import { RefrescoPeriodico } from "../componentes/refresco-periodico";
import { ResultadosPregunta } from "../componentes/resultados-pregunta";

export const metadata: Metadata = { title: "Resultados · Sistema IMPULSO" };

/**
 * Resultados públicos, sin código: solo las preguntas cerradas. Los votos de una pregunta
 * abierta no se revelan hasta que el administrador la cierra.
 */
export default function PaginaResultados() {
  return (
    <div className="escenario-resultados">
      <main className="pagina-resultados">
        <TituloImpulso>
          <span className="tiempo-real">Resultados en Tiempo Real</span>
        </TituloImpulso>
        <Suspense fallback={<p className="tarjeta-impulso">Cargando…</p>}>
          <ListaResultados />
        </Suspense>
        <Link href="/" className="boton-pildora">
          Volver al inicio
        </Link>
      </main>
    </div>
  );
}

async function ListaResultados() {
  await connection();
  const cerradas = await motorServidor().resultadosDePreguntasCerradas();

  return (
    <>
      <RefrescoPeriodico />
      {cerradas.length === 0 ? (
        <p className="tarjeta-impulso">
          Todavía no hay preguntas cerradas. Los resultados aparecen aquí cuando se cierra cada votación.
        </p>
      ) : (
        cerradas.map((resultados) => (
          <article key={resultados.preguntaId} className="tarjeta-impulso resultado-publico">
            <h2>{resultados.enunciado}</h2>
            <ResultadosPregunta resultados={resultados} />
          </article>
        ))
      )}
    </>
  );
}
