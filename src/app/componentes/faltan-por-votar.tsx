import type { PuestoSinVotar } from "@/motor/dominio";

/**
 * Quién falta por votar en una pregunta abierta: grupo y número de puesto, nunca el código
 * (el código es la credencial del votante y solo lo ve el administrador). No revela votos.
 */
export function FaltanPorVotar({ puestos }: { puestos: PuestoSinVotar[] }) {
  if (puestos.length === 0) {
    return <p className="faltan-votar">Ya votaron todos.</p>;
  }
  const porGrupo = new Map<string, number[]>();
  for (const { grupo, numero } of puestos) {
    porGrupo.set(grupo, [...(porGrupo.get(grupo) ?? []), numero]);
  }
  return (
    <div className="faltan-votar">
      <p>
        Faltan por votar <strong>{puestos.length}</strong>:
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
