import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { FaltanPorVotar } from "./faltan-por-votar";

const puesto = (numero: number) => ({ grupo: "Halcones", numero, codigo: `000${numero}` });

function texto(votosFaltantes: number, puestos: ReturnType<typeof puesto>[]) {
  return renderToStaticMarkup(createElement(FaltanPorVotar, { votosFaltantes, puestos })).replace(/<[^>]+>/g, "");
}

describe("quién falta por votar", () => {
  it("dice que votaron todos solo cuando no faltan votos", () => {
    expect(texto(0, [])).toBe("Ya votaron todos.");
  });

  it("si se invalidó un puesto sin votar, no dice que votaron todos", () => {
    expect(texto(1, [])).toBe("Falta 1 voto. No quedan puestos vigentes por votar.");
  });

  it("si se agregaron puestos, cuenta los votos habilitados al lanzar y no los puestos", () => {
    expect(texto(2, [puesto(1), puesto(2), puesto(3)])).toContain("Faltan 2 votos. Pueden votar:");
  });

  it("nunca muestra el código de puesto", () => {
    expect(texto(1, [puesto(1)])).not.toContain("0001");
  });
});
