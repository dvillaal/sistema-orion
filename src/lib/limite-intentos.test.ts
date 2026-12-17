import { expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ headers: vi.fn() }));

import { intentosAgotados, MAX_FALLOS_VOTANTE, registrarFallo } from "./limite-intentos";

it("bloquea al llegar al máximo, por clave, y se libera al pasar la ventana", () => {
  for (let i = 1; i < MAX_FALLOS_VOTANTE; i++) registrarFallo("votante:a", 0);
  expect(intentosAgotados("votante:a", MAX_FALLOS_VOTANTE, 0)).toBe(false);

  registrarFallo("votante:a", 0);
  expect(intentosAgotados("votante:a", MAX_FALLOS_VOTANTE, 0)).toBe(true);
  expect(intentosAgotados("votante:b", MAX_FALLOS_VOTANTE, 0)).toBe(false);
  expect(intentosAgotados("votante:a", MAX_FALLOS_VOTANTE, 10 * 60 * 1000 + 1)).toBe(false);
});
