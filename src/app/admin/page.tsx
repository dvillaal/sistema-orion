import Link from "next/link";
import { Suspense } from "react";
import { motorServidor } from "@/lib/motor-servidor";
import { verificarAdministrador } from "@/lib/sesion-administrador";
import { salirAdministrador } from "./acciones";
import { FormularioGrupo } from "./formulario-grupo";
import { FormularioPregunta } from "./formulario-pregunta";
import { ActualizacionAutomatica } from "./actualizacion-automatica";
import { EditorGrupo } from "./editor-grupo";
import { ListaPreguntas } from "./lista-preguntas";

export default function PanelAdministrador() {
  return (
    <main>
      <div className="encabezado-seccion">
        <h1>Panel de administración</h1>
        <div className="enlaces-panel">
          <Link href="/admin/proyeccion" target="_blank">
            Abrir vista de proyección
          </Link>
          <Link href="/admin/resultados" target="_blank">
            Resultados para el acta
          </Link>
        </div>
      </div>
      <Suspense fallback={<p className="suave">Cargando…</p>}>
        <ContenidoPanel />
      </Suspense>
    </main>
  );
}

async function ContenidoPanel() {
  const sesionVenceEn = await verificarAdministrador();
  const motor = motorServidor();
  const [grupos, puestosQueVotaron, preguntas, avances, sinVotar, cerradas] = await Promise.all([
    motor.listarGrupos(),
    motor.puestosQueVotaronEnAbiertas(),
    motor.listarPreguntas(),
    motor.avanceDePreguntasAbiertas(),
    motor.puestosSinVotar(),
    motor.resultadosDePreguntasCerradas(),
  ]);
  const resultados = new Map(cerradas.map((r) => [r.preguntaId, r]));

  return (
    <>
      <FormularioPregunta />
      <ActualizacionAutomatica sesionVenceEn={sesionVenceEn} />
      <ListaPreguntas preguntas={preguntas} avances={avances} sinVotar={sinVotar} resultados={resultados} />
      <FormularioGrupo />
      <section className="tarjeta">
        <div className="encabezado-seccion">
          <h2>Grupos</h2>
          {grupos.length > 0 && (
            <Link href="/admin/codigos" target="_blank">
              Imprimir códigos de puesto
            </Link>
          )}
        </div>
        {grupos.length === 0 ? (
          <p className="suave">Todavía no hay grupos registrados.</p>
        ) : (
          <ul className="lista-grupos">
            {grupos.map((grupo) => (
              <EditorGrupo key={grupo.id} grupo={grupo} puestosQueVotaron={puestosQueVotaron} />
            ))}
          </ul>
        )}
      </section>
      <form action={salirAdministrador}>
        <button type="submit" className="secundario">
          Salir
        </button>
      </form>
    </>
  );
}
