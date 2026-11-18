import { describe, expect, it } from "vitest";
import { crearMotor } from "./motor";
import { crearRepositorioEnMemoria } from "./repositorio-en-memoria";

describe("motor de votación", () => {
  it("una asamblea recién iniciada no tiene grupos", async () => {
    const motor = crearMotor(crearRepositorioEnMemoria());

    expect(await motor.listarGrupos()).toEqual([]);
  });
});
