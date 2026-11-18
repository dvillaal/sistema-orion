import { describe, expect, it } from "vitest";
import { crearMotor, ErrorDeDominio, type Motor } from "./motor";
import { crearRepositorioEnMemoria } from "./repositorio-en-memoria";

function motorNuevo(): Motor {
  return crearMotor(crearRepositorioEnMemoria());
}

describe("preparar preguntas", () => {
  it("una pregunta nueva queda en Borrador con sus opciones en orden", async () => {
    const motor = motorNuevo();

    await motor.crearPregunta({ enunciado: "¿Sede del próximo encuentro?", opciones: ["Bogotá", "Medellín", "Cali"] });

    const [pregunta] = await motor.listarPreguntas();
    expect(pregunta.enunciado).toBe("¿Sede del próximo encuentro?");
    expect(pregunta.estado).toBe("borrador");
    expect(pregunta.opciones.map((o) => o.texto)).toEqual(["Bogotá", "Medellín", "Cali"]);
  });

  it.each(["", "   "])("rechaza una pregunta sin enunciado (%j)", async (enunciado) => {
    const motor = motorNuevo();

    await expect(motor.crearPregunta({ enunciado, opciones: ["Sí", "No"] })).rejects.toThrow(ErrorDeDominio);
  });

  it("descarta opciones vacías y quita espacios sobrantes", async () => {
    const motor = motorNuevo();

    const pregunta = await motor.crearPregunta({ enunciado: " ¿Acta? ", opciones: [" Sí ", "", "  ", "No"] });

    expect(pregunta.enunciado).toBe("¿Acta?");
    expect(pregunta.opciones.map((o) => o.texto)).toEqual(["Sí", "No"]);
  });
});

describe("lanzar preguntas", () => {
  it("lanzar abre una pregunta en Borrador", async () => {
    const motor = motorNuevo();
    const pregunta = await motor.crearPregunta({ enunciado: "¿Aprobamos el acta?", opciones: ["Sí", "No"] });

    await motor.lanzarPregunta(pregunta.id);

    const [lanzada] = await motor.listarPreguntas();
    expect(lanzada.estado).toBe("abierta");
  });

  it("lanzar exige al menos dos opciones", async () => {
    const motor = motorNuevo();
    const pregunta = await motor.crearPregunta({ enunciado: "¿Aprobamos el acta?", opciones: ["Sí"] });

    await expect(motor.lanzarPregunta(pregunta.id)).rejects.toThrow(ErrorDeDominio);
    expect((await motor.listarPreguntas())[0].estado).toBe("borrador");
  });

  it("una pregunta ya abierta no se puede volver a lanzar", async () => {
    const motor = motorNuevo();
    const pregunta = await motor.crearPregunta({ enunciado: "¿Aprobamos el acta?", opciones: ["Sí", "No"] });
    await motor.lanzarPregunta(pregunta.id);

    await expect(motor.lanzarPregunta(pregunta.id)).rejects.toThrow(ErrorDeDominio);
  });

  it("puede haber varias preguntas abiertas a la vez", async () => {
    const motor = motorNuevo();
    const acta = await motor.crearPregunta({ enunciado: "¿Aprobamos el acta?", opciones: ["Sí", "No"] });
    const sede = await motor.crearPregunta({ enunciado: "¿Sede?", opciones: ["Bogotá", "Cali"] });

    await motor.lanzarPregunta(acta.id);
    await motor.lanzarPregunta(sede.id);

    expect((await motor.listarPreguntas()).map((p) => p.estado)).toEqual(["abierta", "abierta"]);
  });
});

/** Generador de códigos que devuelve la secuencia dada, en orden. */
function codigosEnSecuencia(...codigos: string[]) {
  let i = 0;
  return () => codigos[i++];
}

describe("ingresar con código de puesto", () => {
  it("un votante ingresa con su código y ve su grupo y número de puesto", async () => {
    const motor = crearMotor(crearRepositorioEnMemoria(), {
      generarCodigo: codigosEnSecuencia("HAL-111", "HAL-222"),
    });
    await motor.registrarGrupo({ nombre: "Halcones", votosHabilitados: 2 });

    const votante = await motor.ingresar("HAL-222");

    expect(votante).toMatchObject({ grupo: { nombre: "Halcones" }, puesto: { numero: 2 }, codigo: "HAL-222" });
  });

  it.each(["hal-222", " HAL222 ", "hal 222"])("acepta el código escrito como %j", async (escrito) => {
    const motor = crearMotor(crearRepositorioEnMemoria(), {
      generarCodigo: codigosEnSecuencia("HAL-111", "HAL-222"),
    });
    await motor.registrarGrupo({ nombre: "Halcones", votosHabilitados: 2 });

    expect((await motor.ingresar(escrito)).codigo).toBe("HAL-222");
  });

  it("rechaza un código que no existe", async () => {
    const motor = motorNuevo();
    await motor.registrarGrupo({ nombre: "Halcones", votosHabilitados: 1 });

    await expect(motor.ingresar("ZZZ-999")).rejects.toThrow(ErrorDeDominio);
  });
});

/** Asamblea con Halcones (2 votos: HAL-111, HAL-222) y una pregunta "¿Acta?" con Sí/No. */
async function asambleaConActa(opciones: { lanzar?: boolean } = { lanzar: true }) {
  const motor = crearMotor(crearRepositorioEnMemoria(), {
    generarCodigo: codigosEnSecuencia("HAL-111", "HAL-222", "LOB-111"),
  });
  await motor.registrarGrupo({ nombre: "Halcones", votosHabilitados: 2 });
  const acta = await motor.crearPregunta({ enunciado: "¿Aprobamos el acta?", opciones: ["Sí", "No"] });
  if (opciones.lanzar) await motor.lanzarPregunta(acta.id);
  const [si, no] = acta.opciones;
  return { motor, acta, si, no };
}

describe("votar", () => {
  it("el votante ve la pregunta abierta, vota, y deja de verla como pendiente", async () => {
    const { motor, acta, si } = await asambleaConActa();

    expect((await motor.preguntasPendientes("HAL-111")).map((p) => p.id)).toEqual([acta.id]);

    await motor.emitirVoto({ codigo: "HAL-111", preguntaId: acta.id, opcionId: si.id });

    expect(await motor.preguntasPendientes("HAL-111")).toEqual([]);
    expect((await motor.preguntasPendientes("HAL-222")).map((p) => p.id)).toEqual([acta.id]);
  });

  it("un puesto no puede votar dos veces la misma pregunta, ni desde otro dispositivo", async () => {
    const { motor, acta, si, no } = await asambleaConActa();
    await motor.emitirVoto({ codigo: "HAL-111", preguntaId: acta.id, opcionId: si.id });

    await expect(
      motor.emitirVoto({ codigo: "hal111", preguntaId: acta.id, opcionId: no.id }),
    ).rejects.toThrow(ErrorDeDominio);
  });

  it("si el mismo puesto vota dos veces al mismo tiempo, solo cuenta un voto", async () => {
    const { motor, acta, si, no } = await asambleaConActa();

    const resultados = await Promise.allSettled([
      motor.emitirVoto({ codigo: "HAL-111", preguntaId: acta.id, opcionId: si.id }),
      motor.emitirVoto({ codigo: "HAL-111", preguntaId: acta.id, opcionId: no.id }),
    ]);

    expect(resultados.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect((resultados.find((r) => r.status === "rejected") as PromiseRejectedResult).reason).toBeInstanceOf(
      ErrorDeDominio,
    );
  });
});

describe("reglas al votar", () => {
  it("no se puede votar en una pregunta en Borrador", async () => {
    const { motor, acta, si } = await asambleaConActa({ lanzar: false });

    expect(await motor.preguntasPendientes("HAL-111")).toEqual([]);
    await expect(motor.emitirVoto({ codigo: "HAL-111", preguntaId: acta.id, opcionId: si.id })).rejects.toThrow(
      /no está abierta/,
    );
  });

  it("no se acepta una opción que pertenece a otra pregunta", async () => {
    const { motor, acta } = await asambleaConActa();
    const sede = await motor.crearPregunta({ enunciado: "¿Sede?", opciones: ["Bogotá", "Cali"] });

    await expect(
      motor.emitirVoto({ codigo: "HAL-111", preguntaId: acta.id, opcionId: sede.opciones[0].id }),
    ).rejects.toThrow(ErrorDeDominio);
  });

  it("un grupo registrado después de lanzar no ve ni vota esa pregunta, pero sí las siguientes", async () => {
    const { motor, acta, si } = await asambleaConActa();
    await motor.registrarGrupo({ nombre: "Lobos", votosHabilitados: 1 });

    expect(await motor.preguntasPendientes("LOB-111")).toEqual([]);
    await expect(motor.emitirVoto({ codigo: "LOB-111", preguntaId: acta.id, opcionId: si.id })).rejects.toThrow(
      ErrorDeDominio,
    );

    const sede = await motor.crearPregunta({ enunciado: "¿Sede?", opciones: ["Bogotá", "Cali"] });
    await motor.lanzarPregunta(sede.id);
    expect((await motor.preguntasPendientes("LOB-111")).map((p) => p.id)).toEqual([sede.id]);
  });

  it("un código inexistente no puede votar", async () => {
    const { motor, acta, si } = await asambleaConActa();

    await expect(motor.emitirVoto({ codigo: "ZZZ-999", preguntaId: acta.id, opcionId: si.id })).rejects.toThrow(
      ErrorDeDominio,
    );
  });
});
