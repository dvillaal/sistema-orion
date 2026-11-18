import type { VotosEmitidos } from "@/motor/motor";

/** "12 de 18 votos emitidos", igual en el panel, el celular y la vista de proyección. */
export function TextoVotosEmitidos({ votosEmitidos, votosHabilitados, className }: VotosEmitidos & { className?: string }) {
  return (
    <p className={className}>
      <strong>{votosEmitidos}</strong> de {votosHabilitados} votos emitidos
    </p>
  );
}
