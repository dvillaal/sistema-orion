import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { motorServidor } from "@/lib/motor-servidor";
import { Escenario, Pildora } from "../componentes/marca";
import { RefrescoPeriodico } from "../componentes/refresco-periodico";
import { ResultadosPregunta } from "../componentes/resultados-pregunta";

export const metadata: Metadata = { title: "Resultados · Sistema Orión" };

/**
 * Resultados públicos, sin código: solo las preguntas cerradas. Los votos de una pregunta
 * abierta no se revelan hasta que el administrador la cierra.
 */
export default function PaginaResultados() {
  return (
    <Escenario fondo={4} className="pagina-resultados">
      <section className="columna-resultados">
        <Pildora>Resultados de la Asamblea</Pildora>
        <Suspense fallback={<p className="suave">Cargando…</p>}>
          <ListaResultados />
        </Suspense>
      </section>
      <aside className="columna-foto">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/diseno/foto-banderas.webp" alt="" className="foto-resultados" width={653} height={768} />
        <Link href="/" className="boton-pildora">
          Volver al inicio
        </Link>
      </aside>
    </Escenario>
  );
}

async function ListaResultados() {
  await connection();
  const cerradas = await motorServidor().resultadosDePreguntasCerradas();

  return (
    <>
      <RefrescoPeriodico />
      {cerradas.length === 0 ? (
        <p className="tarjeta-diseno suave">
          Todavía no hay preguntas cerradas. Los resultados aparecen aquí cuando se cierra cada votación.
        </p>
      ) : (
        cerradas.map((resultados) => (
          <article key={resultados.preguntaId} className="tarjeta-diseno resultado-publico">
            <h2>{resultados.enunciado}</h2>
            <ResultadosPregunta resultados={resultados} />
          </article>
        ))
      )}
    </>
  );
}
