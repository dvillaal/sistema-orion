import type { ReactNode } from "react";

/** Piezas del diseño «Sistema IMPULSO» (imágenes en public/diseno/impulso, recortadas del Canva). */

/** «Sistema IMPULSO» en texto. En el inicio de PC ya viene dibujado en la imagen y queda solo para lectores. */
export function TituloImpulso({ children }: { children?: ReactNode }) {
  return (
    <h1 className="titulo-impulso">
      <span className="sistema">Sistema</span>
      <span className="impulso">IMPULSO</span>
      {children}
    </h1>
  );
}

export function LogoBogota({ className }: { className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/diseno/impulso/logo-bogota.webp"
      alt="Scouts de Colombia, Región Bogotá"
      className={className}
      width={420}
      height={145}
    />
  );
}
