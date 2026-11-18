"use client";

export function BotonImprimir() {
  return (
    <button type="button" className="no-imprimir" onClick={() => window.print()}>
      Imprimir
    </button>
  );
}
