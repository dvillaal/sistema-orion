import type { ReactNode } from "react";

/** Fondos del diseño (public/diseno): 1 inicio, 2 pregunta de texto, 3 pregunta con imágenes, 4 resultados. */
export type Fondo = 1 | 2 | 3 | 4;

/** Página del votante con el fondo ilustrado del diseño. */
export function Escenario({ fondo, className, children }: { fondo: Fondo; className?: string; children: ReactNode }) {
  return (
    <div className="escenario" style={{ backgroundImage: `url(/diseno/fondo-${fondo}.webp)` }}>
      <main className={`diseno ${className ?? ""}`}>{children}</main>
    </div>
  );
}

/** Logos de Scouts de Colombia, Antioquia Scout y Red de Jóvenes (una sola imagen). */
export function Logos({ className }: { className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/diseno/logos.webp"
      alt="Scouts de Colombia, Antioquia Scout y Red de Jóvenes"
      className={`logos ${className ?? ""}`}
      width={1315}
      height={176}
    />
  );
}

/** Etiqueta naranja en forma de píldora, como los títulos del diseño. */
export function Pildora({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={`pildora ${className ?? ""}`}>{children}</p>;
}
