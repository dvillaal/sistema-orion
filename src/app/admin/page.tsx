import Link from "next/link";
import { Suspense } from "react";
import { motorServidor } from "@/lib/motor-servidor";
import { verificarAdministrador } from "@/lib/sesion-administrador";
import { salirAdministrador } from "./acciones";
import { FormularioGrupo } from "./formulario-grupo";
import { FormularioPregunta } from "./formulario-pregunta";
import { ListaPreguntas } from "./lista-preguntas";

export default function PanelAdministrador() {
  return (
    <main>
      <h1>Panel de administración</h1>
      <Suspense fallback={<p className="suave">Cargando…</p>}>
        <ContenidoPanel />
      </Suspense>
    </main>
  );
}

async function ContenidoPanel() {
  await verificarAdministrador();
  const motor = motorServidor();
  const [grupos, preguntas] = await Promise.all([motor.listarGrupos(), motor.listarPreguntas()]);

  return (
    <>
      <FormularioPregunta />
      <ListaPreguntas preguntas={preguntas} />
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
              <li key={grupo.id}>
                <strong>{grupo.nombre}</strong>{" "}
                <span className="suave">
                  · {grupo.votosHabilitados} {grupo.votosHabilitados === 1 ? "voto habilitado" : "votos habilitados"}
                </span>
                <div className="codigos">
                  {grupo.puestos.map((puesto) => (
                    <code key={puesto.id} className="codigo">
                      {puesto.codigo}
                    </code>
                  ))}
                </div>
              </li>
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
