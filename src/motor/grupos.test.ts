import { describe, expect, it } from "vitest";
import { crearMotor, ErrorDeDominio, type Motor } from "./motor";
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

/** Halcones con 2 votos (HAL-111, HAL-222); los códigos siguientes salen en orden. */
async function asambleaConHalcones(...codigosExtra: string[]) {
  const motor = crearMotor(crearRepositorioEnMemoria(), {
    generarCodigo: codigosEnSecuencia("HAL-111", "HAL-222", ...codigosExtra),
  });
  const halcones = await motor.registrarGrupo({ nombre: "Halcones", votosHabilitados: 2 });
  return { motor, halcones };
}

async function grupoActual(motor: Motor, grupoId: string) {
  const grupo = (await motor.listarGrupos()).find((g) => g.id === grupoId);
  if (!grupo) throw new Error("El grupo no existe");
  return grupo;
}

describe("subir votos habilitados", () => {
  it("genera un puesto nuevo por cada voto agregado, con los números siguientes", async () => {
    const { motor, halcones } = await asambleaConHalcones("HAL-333", "HAL-444");

    await motor.agregarVotosHabilitados(halcones.id, 2);

    const grupo = await grupoActual(motor, halcones.id);
    expect(grupo.votosHabilitados).toBe(4);
    expect(grupo.puestos.map((p) => [p.numero, p.codigo])).toEqual([
      [1, "HAL-111"],
      [2, "HAL-222"],
      [3, "HAL-333"],
      [4, "HAL-444"],
    ]);
    expect((await motor.ingresar("HAL-444")).puesto.numero).toBe(4);
  });

  it.each([0, -1, 1.5, Number.NaN, 51])("rechaza agregar %s votos", async (cantidad) => {
    const { motor, halcones } = await asambleaConHalcones();

    await expect(motor.agregarVotosHabilitados(halcones.id, cantidad)).rejects.toThrow(ErrorDeDominio);
    expect((await grupoActual(motor, halcones.id)).votosHabilitados).toBe(2);
  });

  it("rechaza un grupo que no existe", async () => {
    const { motor } = await asambleaConHalcones("HAL-333");

    await expect(motor.agregarVotosHabilitados("no-existe", 1)).rejects.toThrow(ErrorDeDominio);
  });
});

describe("bajar votos habilitados invalidando un puesto", () => {
  it("el puesto elegido queda invalidado: baja un voto, deja de listarse y su código ya no ingresa", async () => {
    const { motor, halcones } = await asambleaConHalcones();
    const [, segundo] = halcones.puestos;

    await motor.invalidarPuesto(halcones.id, segundo.id);

    const grupo = await grupoActual(motor, halcones.id);
    expect(grupo.votosHabilitados).toBe(1);
    expect(grupo.puestos.map((p) => p.codigo)).toEqual(["HAL-111"]);
    await expect(motor.ingresar("HAL-222")).rejects.toThrow(ErrorDeDominio);
    expect((await motor.ingresar("HAL-111")).puesto.numero).toBe(1);
  });

  it("no deja un grupo sin votos: el último puesto vigente no se invalida", async () => {
    const { motor, halcones } = await asambleaConHalcones();
    const [primero, segundo] = halcones.puestos;
    await motor.invalidarPuesto(halcones.id, segundo.id);

    await expect(motor.invalidarPuesto(halcones.id, primero.id)).rejects.toThrow(/eliminar el grupo/);
    expect((await grupoActual(motor, halcones.id)).votosHabilitados).toBe(1);
  });

  it("si dos administradores invalidan a la vez los dos últimos puestos, solo uno lo logra", async () => {
    const { motor, halcones } = await asambleaConHalcones();
    const [primero, segundo] = halcones.puestos;

    const resultados = await Promise.allSettled([
      motor.invalidarPuesto(halcones.id, primero.id),
      motor.invalidarPuesto(halcones.id, segundo.id),
    ]);

    expect(resultados.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect((await grupoActual(motor, halcones.id)).puestos).toHaveLength(1);
  });

  it("rechaza un puesto ya invalidado o que es de otro grupo", async () => {
    const { motor, halcones } = await asambleaConHalcones("LOB-111", "LOB-222", "HAL-333");
    const lobos = await motor.registrarGrupo({ nombre: "Lobos", votosHabilitados: 2 });
    await motor.agregarVotosHabilitados(halcones.id, 1);
    const [, segundo] = halcones.puestos;
    await motor.invalidarPuesto(halcones.id, segundo.id);

    await expect(motor.invalidarPuesto(halcones.id, segundo.id)).rejects.toThrow(ErrorDeDominio);
    await expect(motor.invalidarPuesto(halcones.id, lobos.puestos[0].id)).rejects.toThrow(ErrorDeDominio);
    expect((await grupoActual(motor, lobos.id)).votosHabilitados).toBe(2);
  });

  it("al subir de nuevo, los puestos nuevos no reutilizan el número ni el código invalidado", async () => {
    const { motor, halcones } = await asambleaConHalcones("HAL-222", "HAL-333");
    const [, segundo] = halcones.puestos;
    await motor.invalidarPuesto(halcones.id, segundo.id);

    await motor.agregarVotosHabilitados(halcones.id, 1);

    const grupo = await grupoActual(motor, halcones.id);
    expect(grupo.puestos.map((p) => [p.numero, p.codigo])).toEqual([
      [1, "HAL-111"],
      [3, "HAL-333"],
    ]);
  });
});

describe("renombrar grupos", () => {
  it("corrige el nombre sin cambiar sus códigos de puesto", async () => {
    const { motor, halcones } = await asambleaConHalcones();

    await motor.renombrarGrupo(halcones.id, "  Halcones del Sur ");

    const grupo = await grupoActual(motor, halcones.id);
    expect(grupo.nombre).toBe("Halcones del Sur");
    expect(grupo.puestos.map((p) => p.codigo)).toEqual(["HAL-111", "HAL-222"]);
    expect((await motor.ingresar("HAL-111")).grupo.nombre).toBe("Halcones del Sur");
  });

  it("permite corregir solo mayúsculas del propio nombre", async () => {
    const { motor, halcones } = await asambleaConHalcones();

    await motor.renombrarGrupo(halcones.id, "HALCONES");

    expect((await grupoActual(motor, halcones.id)).nombre).toBe("HALCONES");
  });

  it("rechaza un nombre vacío o el nombre de otro grupo", async () => {
    const { motor, halcones } = await asambleaConHalcones("LOB-111");
    await motor.registrarGrupo({ nombre: "Lobos", votosHabilitados: 1 });

    await expect(motor.renombrarGrupo(halcones.id, "  ")).rejects.toThrow(ErrorDeDominio);
    await expect(motor.renombrarGrupo(halcones.id, " lobos ")).rejects.toThrow(/Ya existe un grupo/);
    expect((await grupoActual(motor, halcones.id)).nombre).toBe("Halcones");
  });
});

describe("eliminar grupos", () => {
  it("elimina un grupo que no ha votado; sus códigos dejan de servir", async () => {
    const { motor, halcones } = await asambleaConHalcones();

    await motor.eliminarGrupo(halcones.id);

    expect(await motor.listarGrupos()).toEqual([]);
    await expect(motor.ingresar("HAL-111")).rejects.toThrow(ErrorDeDominio);
  });

  it("un grupo eliminado deja de contar en el avance de las preguntas abiertas", async () => {
    const { motor, halcones } = await asambleaConHalcones("LOB-111");
    await motor.registrarGrupo({ nombre: "Lobos", votosHabilitados: 1 });
    const acta = await motor.crearPregunta({ enunciado: "¿Acta?", opciones: ["Sí", "No"] });
    await motor.lanzarPregunta(acta.id);

    await motor.eliminarGrupo(halcones.id);

    expect(await motor.avance(acta.id)).toEqual({
      votosEmitidos: 0,
      votosHabilitados: 1,
      gruposPendientes: [{ nombre: "Lobos", votosPendientes: 1 }],
    });
  });

  it("eliminar un grupo no cambia los resultados de las preguntas ya cerradas", async () => {
    const { motor, halcones } = await asambleaConHalcones("LOB-111");
    await motor.registrarGrupo({ nombre: "Lobos", votosHabilitados: 1 });
    const acta = await motor.crearPregunta({ enunciado: "¿Acta?", opciones: ["Sí", "No"] });
    await motor.lanzarPregunta(acta.id);
    await motor.emitirVoto({ codigo: "LOB-111", preguntaId: acta.id, opcionId: acta.opciones[0].id });
    await motor.cerrarPregunta(acta.id);

    await motor.eliminarGrupo(halcones.id);

    expect(await motor.resultados(acta.id)).toMatchObject({ votosEmitidos: 1, votosHabilitados: 3 });
  });

  it("rechaza eliminar un grupo que ya votó, aunque la pregunta esté cerrada", async () => {
    const { motor, halcones } = await asambleaConHalcones();
    const acta = await motor.crearPregunta({ enunciado: "¿Acta?", opciones: ["Sí", "No"] });
    await motor.lanzarPregunta(acta.id);
    await motor.emitirVoto({ codigo: "HAL-111", preguntaId: acta.id, opcionId: acta.opciones[0].id });
    await motor.cerrarPregunta(acta.id);

    await expect(motor.eliminarGrupo(halcones.id)).rejects.toThrow(/ya votó/);
    expect(await motor.listarGrupos()).toHaveLength(1);
  });

  it("si el grupo vota mientras se elimina, no se pierde el voto", async () => {
    const { motor, halcones } = await asambleaConHalcones();
    const acta = await motor.crearPregunta({ enunciado: "¿Acta?", opciones: ["Sí", "No"] });
    await motor.lanzarPregunta(acta.id);

    const [voto, eliminacion] = await Promise.allSettled([
      motor.emitirVoto({ codigo: "HAL-111", preguntaId: acta.id, opcionId: acta.opciones[0].id }),
      motor.eliminarGrupo(halcones.id),
    ]);

    // Solo una de las dos operaciones puede ganar.
    expect([voto.status, eliminacion.status].sort()).toEqual(["fulfilled", "rejected"]);
  });
});
