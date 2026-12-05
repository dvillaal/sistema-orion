import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { motorServidor } from "@/lib/motor-servidor";
import type { PuestoSinVotar } from "@/motor/dominio";
import { TituloImpulso } from "../componentes/marca";
import { RefrescoPeriodico } from "../componentes/refresco-periodico";
import { ResultadosPregunta } from "../componentes/resultados-pregunta";

export const metadata: Metadata = { title: "Resultados · Sistema IMPULSO" };

/**
 * Resultados públicos, sin código: los votos solo de las preguntas cerradas. De una pregunta
 * abierta se muestra quién falta por votar, pero sus votos no se revelan hasta que se cierra.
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
  const motor = motorServidor();
  const [cerradas, preguntas, sinVotar] = await Promise.all([
    motor.resultadosDePreguntasCerradas(),
    motor.listarPreguntas(),
    motor.puestosSinVotar(),
  ]);
  const abiertas = preguntas.filter((p) => p.estado === "abierta");

  return (
    <>
      <RefrescoPeriodico />
      {abiertas.map((pregunta) => (
        <article key={pregunta.id} className="tarjeta-impulso resultado-publico">
          <h2>{pregunta.enunciado}</h2>
          <FaltanPorVotar puestos={sinVotar.get(pregunta.id) ?? []} />
        </article>
      ))}
      {cerradas.length === 0 && abiertas.length === 0 ? (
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

/**
 * Quién falta por votar en una pregunta abierta: grupo y número de puesto, nunca el código
 * (el código es la credencial del votante y solo lo ve el administrador). No revela votos.
 */
function FaltanPorVotar({ puestos }: { puestos: PuestoSinVotar[] }) {
  if (puestos.length === 0) {
    return <p className="faltan-votar">Votación abierta · Ya votaron todos.</p>;
  }
  const porGrupo = new Map<string, number[]>();
  for (const { grupo, numero } of puestos) {
    porGrupo.set(grupo, [...(porGrupo.get(grupo) ?? []), numero]);
  }
  return (
    <div className="faltan-votar">
      <p>
        Votación abierta · Faltan por votar <strong>{puestos.length}</strong>:
      </p>
      <ul>
        {[...porGrupo].map(([grupo, numeros]) => (
          <li key={grupo}>
            <strong>{grupo}</strong> — {numeros.length === 1 ? "puesto" : "puestos"} {numeros.join(", ")}
          </li>
        ))}
      </ul>
    </div>
  );
}
