import type { Metadata } from "next";
import { Suspense } from "react";
import { BotonImprimir } from "@/app/componentes/boton-imprimir";
import { ResultadosPregunta } from "@/app/componentes/resultados-pregunta";
import { motorServidor } from "@/lib/motor-servidor";
import { verificarAdministrador } from "@/lib/sesion-administrador";

export const metadata: Metadata = {
  title: "Resultados para el acta · Sistema IMPULSO",
};

/** La asamblea es en Colombia; el servidor (Vercel) corre en UTC. */
const formatoFechaHora = new Intl.DateTimeFormat("es-CO", {
  dateStyle: "long",
  timeStyle: "short",
  timeZone: "America/Bogota",
});

export default function ResultadosParaElActa() {
  return (
    <main className="pagina-impresion acta">
      <div className="encabezado-seccion no-imprimir">
        <h1>Resultados para el acta</h1>
        <BotonImprimir />
      </div>
      <p className="suave no-imprimir">
        Para guardarla como PDF, pulsa Imprimir y elige «Guardar como PDF» como destino.
      </p>
      <Suspense fallback={<p className="suave">Cargando…</p>}>
        <Resultados />
      </Suspense>
    </main>
  );
}

async function Resultados() {
  await verificarAdministrador();
  const cerradas = await motorServidor().resultadosDePreguntasCerradas();
  const generadoEn = formatoFechaHora.format(new Date());

  return (
    <>
      <header className="encabezado-acta">
        <h2>Asamblea rover · Resultados de las votaciones</h2>
        <p className="suave">
          {cerradas.length} {cerradas.length === 1 ? "pregunta cerrada" : "preguntas cerradas"} · Generado el{" "}
          {generadoEn}
        </p>
      </header>
      {cerradas.length === 0 ? (
        <p className="suave">Todavía no hay preguntas cerradas.</p>
      ) : (
        cerradas.map((resultados, i) => (
          <section key={resultados.preguntaId} className="pregunta-acta">
            <h3>
              {i + 1}. {resultados.enunciado}
            </h3>
            <p className="suave">
              {resultados.cerradaEn
                ? `Cerrada el ${formatoFechaHora.format(new Date(resultados.cerradaEn))}`
                : "Cerrada (sin hora registrada)"}
            </p>
            <ResultadosPregunta resultados={resultados} />
          </section>
        ))
      )}
    </>
  );
}
