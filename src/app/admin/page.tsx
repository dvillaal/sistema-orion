import { Suspense } from "react";
import { motorServidor } from "@/lib/motor-servidor";
import { verificarAdministrador } from "@/lib/sesion-administrador";
import { salirAdministrador } from "./acciones";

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
  const grupos = await motorServidor().listarGrupos();

  return (
    <>
      <section className="tarjeta">
        <h2>Grupos</h2>
        {grupos.length === 0 ? (
          <p className="suave">Todavía no hay grupos registrados.</p>
        ) : (
          <ul>
            {grupos.map((g) => (
              <li key={g.id}>
                {g.nombre} · {g.votosHabilitados} votos habilitados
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
