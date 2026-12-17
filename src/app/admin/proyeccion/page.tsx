import type { Metadata } from "next";
import { Suspense } from "react";
import { motorServidor } from "@/lib/motor-servidor";
import { verificarAdministrador } from "@/lib/sesion-administrador";
import { FaltanPorVotar } from "../../componentes/faltan-por-votar";
import { ResultadosPregunta } from "../../componentes/resultados-pregunta";
import { TextoVotosEmitidos } from "../../componentes/texto-votos-emitidos";
import { ActualizacionAutomatica } from "../actualizacion-automatica";

export const metadata: Metadata = { title: "Vista de proyección · Sistema IMPULSO" };

/**
 * Vista de proyección: solo lectura, sin códigos de puesto ni controles de administración.
 * Las preguntas abiertas muestran su avance y quién falta por votar (grupo y número de puesto);
 * los totales aparecen al cerrarlas.
 */
export default function PaginaProyeccion() {
  return (
    <main className="proyeccion">
      <Suspense fallback={<p className="suave">Cargando…</p>}>
        <ContenidoProyeccion />
      </Suspense>
    </main>
  );
}

async function ContenidoProyeccion() {
  const sesionVenceEn = await verificarAdministrador();
  const motor = motorServidor();
  const [{ abiertas, cerradas }, sinVotar] = await Promise.all([motor.vistaDeProyeccion(), motor.puestosSinVotar()]);

  return (
    <>
      <ActualizacionAutomatica sesionVenceEn={sesionVenceEn} />

      {abiertas.length === 0 && cerradas.length === 0 && (
        <p className="suave espera">Esperando la primera pregunta…</p>
      )}

      {abiertas.length > 0 && (
        <section>
          <h1>Preguntas abiertas</h1>
          {abiertas.map((p) => (
            <article key={p.preguntaId} className="tarjeta-proyeccion">
              <h2>{p.enunciado}</h2>
              <TextoVotosEmitidos
                className="avance-grande"
                votosEmitidos={p.votosEmitidos}
                votosHabilitados={p.votosHabilitados}
              />
              <div className="barra" aria-hidden="true">
                <div style={{ width: `${p.votosHabilitados ? (p.votosEmitidos / p.votosHabilitados) * 100 : 0}%` }} />
              </div>
              <FaltanPorVotar
                votosFaltantes={p.votosHabilitados - p.votosEmitidos}
                puestos={sinVotar.get(p.preguntaId) ?? []}
              />
            </article>
          ))}
        </section>
      )}

      {cerradas.length > 0 && (
        <section>
          <h1>Resultados</h1>
          {cerradas.map((r) => (
            <article key={r.preguntaId} className="tarjeta-proyeccion">
              <h2>{r.enunciado}</h2>
              <ResultadosPregunta resultados={r} />
            </article>
          ))}
        </section>
      )}
    </>
  );
}
