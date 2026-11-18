import { describe, expect, it } from "vitest";
import { crearMotor, ErrorDeDominio } from "./motor";
import { crearRepositorioEnMemoria } from "./repositorio-en-memoria";

/** Generador de códigos que devuelve la secuencia dada, en orden. */
function codigosEnSecuencia(...codigos: string[]) {
  let i = 0;
  return () => codigos[i++];
}

describe("registrar grupos", () => {
  it("un grupo registrado aparece con un puesto por cada voto habilitado", async () => {
    const motor = crearMotor(crearRepositorioEnMemoria());

    await motor.registrarGrupo({ nombre: "Halcones", votosHabilitados: 3 });

    const [halcones] = await motor.listarGrupos();
    expect(halcones.nombre).toBe("Halcones");
    expect(halcones.votosHabilitados).toBe(3);
    expect(halcones.puestos).toHaveLength(3);
    expect(new Set(halcones.puestos.map((p) => p.codigo)).size).toBe(3);
  });

  it("cada puesto recibe un número fijo, del 1 al número de votos habilitados", async () => {
    const motor = crearMotor(crearRepositorioEnMemoria());

    const halcones = await motor.registrarGrupo({ nombre: "Halcones", votosHabilitados: 3 });

    expect(halcones.puestos.map((p) => p.numero)).toEqual([1, 2, 3]);
  });

  it("los códigos de puesto tienen formato XXX-XXX y no usan caracteres ambiguos", async () => {
    const motor = crearMotor(crearRepositorioEnMemoria());

    const grupo = await motor.registrarGrupo({ nombre: "Halcones", votosHabilitados: 50 });

    for (const { codigo } of grupo.puestos) {
      expect(codigo).toMatch(/^[A-Z2-9]{3}-[A-Z2-9]{3}$/);
      expect(codigo).not.toMatch(/[01OIL]/);
    }
  });

  it("un código de puesto nunca se repite, ni dentro de un grupo ni entre grupos", async () => {
    const motor = crearMotor(crearRepositorioEnMemoria(), {
      generarCodigo: codigosEnSecuencia("AAA-AAA", "AAA-AAA", "BBB-BBB", "AAA-AAA", "BBB-BBB", "CCC-CCC"),
    });

    const halcones = await motor.registrarGrupo({ nombre: "Halcones", votosHabilitados: 2 });
    const lobos = await motor.registrarGrupo({ nombre: "Lobos", votosHabilitados: 1 });

    expect(halcones.puestos.map((p) => p.codigo)).toEqual(["AAA-AAA", "BBB-BBB"]);
    expect(lobos.puestos.map((p) => p.codigo)).toEqual(["CCC-CCC"]);
  });
});

describe("validaciones al registrar grupos", () => {
  it.each([0, -1, 1.5, Number.NaN])("rechaza %s votos habilitados", async (votosHabilitados) => {
    const motor = crearMotor(crearRepositorioEnMemoria());

    await expect(motor.registrarGrupo({ nombre: "Halcones", votosHabilitados })).rejects.toThrow(
      ErrorDeDominio,
    );
    expect(await motor.listarGrupos()).toEqual([]);
  });

  it.each(["", "   "])("rechaza un nombre vacío (%j)", async (nombre) => {
    const motor = crearMotor(crearRepositorioEnMemoria());

    await expect(motor.registrarGrupo({ nombre, votosHabilitados: 1 })).rejects.toThrow(ErrorDeDominio);
  });

  it("guarda el nombre sin espacios sobrantes", async () => {
    const motor = crearMotor(crearRepositorioEnMemoria());

    const grupo = await motor.registrarGrupo({ nombre: "  Halcones ", votosHabilitados: 1 });

    expect(grupo.nombre).toBe("Halcones");
  });

  it("rechaza un nombre que ya usa otro grupo, sin importar mayúsculas ni espacios", async () => {
    const motor = crearMotor(crearRepositorioEnMemoria());
    await motor.registrarGrupo({ nombre: "Halcones", votosHabilitados: 1 });

    await expect(motor.registrarGrupo({ nombre: " halcones ", votosHabilitados: 2 })).rejects.toThrow(
      ErrorDeDominio,
    );
    expect(await motor.listarGrupos()).toHaveLength(1);
  });

  it("si dos administradores registran el mismo nombre a la vez, el segundo recibe un error de dominio", async () => {
    const motor = crearMotor(crearRepositorioEnMemoria());

    const resultados = await Promise.allSettled([
      motor.registrarGrupo({ nombre: "Halcones", votosHabilitados: 1 }),
      motor.registrarGrupo({ nombre: "Halcones", votosHabilitados: 2 }),
    ]);

    expect(resultados.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    const rechazo = resultados.find((r) => r.status === "rejected") as PromiseRejectedResult;
    expect(rechazo.reason).toBeInstanceOf(ErrorDeDominio);
    expect(await motor.listarGrupos()).toHaveLength(1);
  });

  it("se detiene con un error si no logra generar códigos de puesto nuevos", async () => {
    const motor = crearMotor(crearRepositorioEnMemoria(), { generarCodigo: () => "AAA-AAA" });

    await expect(motor.registrarGrupo({ nombre: "Halcones", votosHabilitados: 2 })).rejects.toThrow(
      /códigos de puesto/,
    );
    expect(await motor.listarGrupos()).toEqual([]);
  });
});
