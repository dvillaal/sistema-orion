import type { PuestoSinVotar } from "@/motor/dominio";

/**
 * Quién falta por votar en una pregunta abierta: grupo y número de puesto, nunca el código
 * (el código es la credencial del votante y solo lo ve el administrador). No revela votos.
 *
 * `votosFaltantes` sale de los votos habilitados al lanzar; `puestos` son los vigentes ahora.
 * Pueden no coincidir si se agregaron o invalidaron puestos con la pregunta abierta.
 */
export function FaltanPorVotar({ votosFaltantes, puestos }: { votosFaltantes: number; puestos: PuestoSinVotar[] }) {
  if (votosFaltantes <= 0) {
    return <p className="faltan-votar">Ya votaron todos.</p>;
  }
  const porGrupo = new Map<string, number[]>();
  for (const { grupo, numero } of puestos) {
    porGrupo.set(grupo, [...(porGrupo.get(grupo) ?? []), numero]);
  }
  return (
    <div className="faltan-votar">
      <p>
        {votosFaltantes === 1 ? "Falta" : "Faltan"} <strong>{votosFaltantes}</strong>{" "}
        {votosFaltantes === 1 ? "voto" : "votos"}.{" "}
        {puestos.length === 0 ? "No quedan puestos vigentes por votar." : "Pueden votar:"}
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
