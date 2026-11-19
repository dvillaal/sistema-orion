import type { ReactNode } from "react";

/** Fondos del diseño (public/diseno): 1 inicio, 2 pregunta de texto, 3 pregunta con imágenes, 4 resultados. */
export type Fondo = 1 | 2 | 3 | 4;

/** Página del votante con el fondo ilustrado del diseño. */
export function Escenario({
  fondo,
  className,
  children,
}: {
  fondo: Fondo;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className="escenario"
      style={{ backgroundImage: `url(/diseno/fondo-${fondo}.webp)` }}
    >
      {/* Los fondos vienen sin adornos: se ubican aparte para que no tapen el contenido. */}
      <Adornos fondo={fondo} />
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
export function Pildora({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return <p className={`pildora ${className ?? ""}`}>{children}</p>;
}

type Adorno = "burbuja" | "estrella-amarilla" | "estrella-blanca";

/** Adornos de cada fondo, en orden: su posición está en CSS (.fondo-N .adorno-M). */
const ADORNOS: Record<Fondo, Adorno[]> = {
  1: [
    "burbuja",
    "burbuja",
    "estrella-amarilla",
    "estrella-amarilla",
    "estrella-amarilla",
    "estrella-blanca",
    "estrella-blanca",
  ],
  2: ["estrella-amarilla", "estrella-blanca", "burbuja", "estrella-blanca"],
  3: [
    "estrella-blanca",
    "estrella-amarilla",
    "estrella-blanca",
    "burbuja",
    "estrella-blanca",
    "estrella-blanca",
  ],
  // El fondo de resultados no lleva adornos.
  4: [],
};

/**
 * Estrellas y burbujas sobre el fondo, en espacios vacíos de cada pantalla. Las posiciones
 * son distintas en PC y en celular; en celular se muestran menos.
 */
function Adornos({ fondo }: { fondo: Fondo }) {
  if (ADORNOS[fondo].length === 0) return null;
  return (
    <div className={`adornos fondo-${fondo}`} aria-hidden="true">
      {ADORNOS[fondo].map((tipo, i) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={i}
          src={`/diseno/${tipo}.svg`}
          alt=""
          className={`adorno ${tipo} adorno-${i + 1}`}
        />
      ))}
    </div>
  );
}
