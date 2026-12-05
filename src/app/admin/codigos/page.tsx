import { Suspense } from "react";
import { motorServidor } from "@/lib/motor-servidor";
import { verificarAdministrador } from "@/lib/sesion-administrador";
import { BotonImprimir } from "@/app/componentes/boton-imprimir";

export default function CodigosImprimibles() {
  return (
    <main className="pagina-impresion">
      <div className="encabezado-seccion no-imprimir">
        <h1>Códigos de puesto</h1>
        <BotonImprimir />
      </div>
      <p className="suave no-imprimir">
        Cada tarjeta es un puesto. Recorta y entrega una a cada votante habilitado del grupo.
      </p>
      <Suspense fallback={<p className="suave">Cargando…</p>}>
        <Tarjetas />
      </Suspense>
    </main>
  );
}

async function Tarjetas() {
  await verificarAdministrador();
  const grupos = await motorServidor().listarGrupos();

  if (grupos.length === 0) {
    return <p className="suave">Todavía no hay grupos registrados.</p>;
  }

  return (
    <>
      {grupos.map((grupo) => (
        <section key={grupo.id} className="grupo-impresion">
          <h2>{grupo.nombre}</h2>
          <div className="tarjetas-codigo">
            {grupo.puestos.map((puesto) => (
              <div key={puesto.id} className="tarjeta-codigo">
                <span className="suave">
                  {grupo.nombre} · Puesto {puesto.numero}
                </span>
                <code className="codigo grande">{puesto.codigo}</code>
                <span className="suave">Sistema IMPULSO · Asamblea Regional Rover</span>
              </div>
            ))}
          </div>
        </section>
      ))}
    </>
  );
}
