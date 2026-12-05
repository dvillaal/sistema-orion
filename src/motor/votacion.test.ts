import { describe, expect, it } from "vitest";
import { crearMotor, ErrorDeDominio, TAMANO_MAXIMO_IMAGEN_BYTES, type Motor } from "./motor";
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
  it.each(["k7pq", " K7 PQ ", "k7-pq"])("acepta el código de 4 caracteres escrito como %j", async (escrito) => {
    const motor = crearMotor(crearRepositorioEnMemoria(), { generarCodigo: codigosEnSecuencia("K7PQ") });
    await motor.registrarGrupo({ nombre: "Halcones", votosHabilitados: 1 });

    expect((await motor.ingresar(escrito)).codigo).toBe("K7PQ");
  });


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

describe("avance de una pregunta abierta", () => {
  it("cuenta votos emitidos frente a votos habilitados y lista los grupos con votos pendientes", async () => {
    const { motor, acta, si } = await asambleaConActa();
    await motor.registrarGrupo({ nombre: "Lobos", votosHabilitados: 1 });
    const sede = await motor.crearPregunta({ enunciado: "¿Sede?", opciones: ["Bogotá", "Cali"] });
    await motor.lanzarPregunta(sede.id);

    expect(await motor.avance(acta.id)).toEqual({
      votosEmitidos: 0,
      votosHabilitados: 2,
      gruposPendientes: [{ nombre: "Halcones", votosPendientes: 2 }],
    });

    await motor.emitirVoto({ codigo: "HAL-111", preguntaId: acta.id, opcionId: si.id });
    await motor.emitirVoto({ codigo: "LOB-111", preguntaId: sede.id, opcionId: sede.opciones[1].id });

    expect(await motor.avance(acta.id)).toEqual({
      votosEmitidos: 1,
      votosHabilitados: 2,
      gruposPendientes: [{ nombre: "Halcones", votosPendientes: 1 }],
    });
    expect(await motor.avance(sede.id)).toEqual({
      votosEmitidos: 1,
      votosHabilitados: 3,
      gruposPendientes: [{ nombre: "Halcones", votosPendientes: 2 }],
    });
  });

  it("da el avance de todas las preguntas abiertas, y solo de ellas", async () => {
    const { motor, acta, si } = await asambleaConActa();
    const sede = await motor.crearPregunta({ enunciado: "¿Sede?", opciones: ["Bogotá", "Cali"] });
    await motor.lanzarPregunta(sede.id);
    await motor.cerrarPregunta(sede.id);
    await motor.crearPregunta({ enunciado: "¿Fecha?", opciones: ["Marzo", "Abril"] });
    await motor.emitirVoto({ codigo: "HAL-222", preguntaId: acta.id, opcionId: si.id });

    const avances = await motor.avanceDePreguntasAbiertas();

    expect([...avances.keys()]).toEqual([acta.id]);
    expect(avances.get(acta.id)).toEqual({
      votosEmitidos: 1,
      votosHabilitados: 2,
      gruposPendientes: [{ nombre: "Halcones", votosPendientes: 1 }],
    });
  });

  it("no hay avance de una pregunta en Borrador", async () => {
    const { motor, acta } = await asambleaConActa({ lanzar: false });

    await expect(motor.avance(acta.id)).rejects.toThrow(ErrorDeDominio);
  });
});

describe("cerrar preguntas", () => {
  it("cerrar una pregunta abierta la deja Cerrada y ya no está pendiente para nadie", async () => {
    const { motor, acta } = await asambleaConActa();

    await motor.cerrarPregunta(acta.id);

    expect((await motor.listarPreguntas())[0].estado).toBe("cerrada");
    expect(await motor.preguntasPendientes("HAL-111")).toEqual([]);
  });

  it("votar en una pregunta cerrada falla con un mensaje claro", async () => {
    const { motor, acta, si } = await asambleaConActa();
    await motor.cerrarPregunta(acta.id);

    await expect(motor.emitirVoto({ codigo: "HAL-111", preguntaId: acta.id, opcionId: si.id })).rejects.toThrow(
      /ya se cerró/,
    );
  });

  it("cerrar es irreversible: no se vuelve a cerrar ni a lanzar", async () => {
    const { motor, acta } = await asambleaConActa();
    await motor.cerrarPregunta(acta.id);

    await expect(motor.cerrarPregunta(acta.id)).rejects.toThrow(ErrorDeDominio);
    await expect(motor.lanzarPregunta(acta.id)).rejects.toThrow(ErrorDeDominio);
    expect((await motor.listarPreguntas())[0].estado).toBe("cerrada");
  });

  it("no se puede cerrar una pregunta en Borrador", async () => {
    const { motor, acta } = await asambleaConActa({ lanzar: false });

    await expect(motor.cerrarPregunta(acta.id)).rejects.toThrow(/no está abierta/);
  });
});

describe("resultados", () => {
  it("no hay resultados mientras la pregunta está abierta", async () => {
    const { motor, acta, si } = await asambleaConActa();
    await motor.emitirVoto({ codigo: "HAL-111", preguntaId: acta.id, opcionId: si.id });

    await expect(motor.resultados(acta.id)).rejects.toThrow(ErrorDeDominio);
    expect(await motor.resultadosDePreguntasCerradas()).toEqual([]);
  });

  it("al cerrar muestra los totales por opción y los votos emitidos frente a los habilitados", async () => {
    const { motor, acta, si } = await asambleaConActa();
    await motor.emitirVoto({ codigo: "HAL-111", preguntaId: acta.id, opcionId: si.id });
    await motor.cerrarPregunta(acta.id);

    expect(await motor.resultados(acta.id)).toEqual({
      preguntaId: acta.id,
      enunciado: "¿Aprobamos el acta?",
      opciones: [
        { id: si.id, texto: "Sí", votos: 1 },
        { id: acta.opciones[1].id, texto: "No", votos: 0 },
      ],
      votosEmitidos: 1,
      votosHabilitados: 2,
      cerradaEn: expect.any(String),
    });
  });

  it("registra la fecha y hora en que se cerró la pregunta, para el acta", async () => {
    const motor = crearMotor(crearRepositorioEnMemoria(), {
      reloj: () => new Date("2026-11-21T15:42:00.000Z"),
    });
    const acta = await motor.crearPregunta({ enunciado: "¿Aprobamos el acta?", opciones: ["Sí", "No"] });
    await motor.lanzarPregunta(acta.id);

    await motor.cerrarPregunta(acta.id);

    expect((await motor.resultados(acta.id)).cerradaEn).toBe("2026-11-21T15:42:00.000Z");
    expect((await motor.resultadosDePreguntasCerradas())[0].cerradaEn).toBe("2026-11-21T15:42:00.000Z");
  });

  it("un empate se muestra tal cual, sin declarar ganador", async () => {
    const { motor, acta, si, no } = await asambleaConActa();
    await motor.emitirVoto({ codigo: "HAL-111", preguntaId: acta.id, opcionId: si.id });
    await motor.emitirVoto({ codigo: "HAL-222", preguntaId: acta.id, opcionId: no.id });
    await motor.cerrarPregunta(acta.id);

    const resultados = await motor.resultados(acta.id);

    expect(resultados.opciones.map((o) => [o.texto, o.votos])).toEqual([
      ["Sí", 1],
      ["No", 1],
    ]);
    expect(Object.keys(resultados).sort()).toEqual(
      ["cerradaEn", "enunciado", "opciones", "preguntaId", "votosEmitidos", "votosHabilitados"].sort(),
    );
  });

  it("lista los resultados solo de las preguntas cerradas", async () => {
    const { motor } = await asambleaConActa();
    const sede = await motor.crearPregunta({ enunciado: "¿Sede?", opciones: ["Bogotá", "Cali"] });
    await motor.lanzarPregunta(sede.id);
    await motor.cerrarPregunta(sede.id);

    expect((await motor.resultadosDePreguntasCerradas()).map((r) => r.preguntaId)).toEqual([sede.id]);
  });
});

describe("vista de proyección", () => {
  it("muestra el avance de las abiertas sin totales por opción, y los resultados de las cerradas, la más nueva primero", async () => {
    const { motor, acta, si } = await asambleaConActa();
    const sede = await motor.crearPregunta({ enunciado: "¿Sede?", opciones: ["Bogotá", "Cali"] });
    const fecha = await motor.crearPregunta({ enunciado: "¿Fecha?", opciones: ["Marzo", "Abril"] });
    await motor.crearPregunta({ enunciado: "¿Borrador?", opciones: ["A", "B"] });
    await motor.lanzarPregunta(sede.id);
    await motor.lanzarPregunta(fecha.id);
    await motor.emitirVoto({ codigo: "HAL-111", preguntaId: acta.id, opcionId: si.id });
    await motor.cerrarPregunta(sede.id);
    await motor.cerrarPregunta(fecha.id);

    const vista = await motor.vistaDeProyeccion();

    expect(vista.abiertas).toEqual([
      { preguntaId: acta.id, enunciado: "¿Aprobamos el acta?", votosEmitidos: 1, votosHabilitados: 2 },
    ]);
    expect(vista.cerradas.map((r) => r.enunciado)).toEqual(["¿Fecha?", "¿Sede?"]);
  });
});

describe("imágenes en las opciones", () => {
  const png = (bytes = 10) => ({ contenido: new Uint8Array(bytes), tipo: "image/png" });

  async function imagenDeOpcion(motor: Motor, opcionId: string) {
    const preguntas = await motor.listarPreguntas();
    return preguntas.flatMap((p) => p.opciones).find((o) => o.id === opcionId)?.imagen;
  }

  it("el administrador adjunta, cambia y quita la imagen de una opción en Borrador", async () => {
    const { motor, acta, si } = await asambleaConActa({ lanzar: false });

    await motor.cambiarImagenDeOpcion({ preguntaId: acta.id, opcionId: si.id, imagen: png() });
    const primera = await imagenDeOpcion(motor, si.id);
    expect(primera).toEqual(expect.any(String));

    await motor.cambiarImagenDeOpcion({ preguntaId: acta.id, opcionId: si.id, imagen: png() });
    const segunda = await imagenDeOpcion(motor, si.id);
    expect(segunda).toEqual(expect.any(String));
    expect(segunda).not.toBe(primera);

    await motor.cambiarImagenDeOpcion({ preguntaId: acta.id, opcionId: si.id, imagen: null });
    expect(await imagenDeOpcion(motor, si.id)).toBeUndefined();
  });

  it("una vez lanzada la pregunta, sus imágenes no se pueden cambiar", async () => {
    const { motor, acta, si } = await asambleaConActa();

    await expect(motor.cambiarImagenDeOpcion({ preguntaId: acta.id, opcionId: si.id, imagen: png() })).rejects.toThrow(
      /Borrador/,
    );
  });

  it("rechaza imágenes demasiado grandes o archivos que no son imágenes", async () => {
    const { motor, acta, si } = await asambleaConActa({ lanzar: false });

    await expect(
      motor.cambiarImagenDeOpcion({ preguntaId: acta.id, opcionId: si.id, imagen: png(TAMANO_MAXIMO_IMAGEN_BYTES + 1) }),
    ).rejects.toThrow(ErrorDeDominio);
    await expect(
      motor.cambiarImagenDeOpcion({
        preguntaId: acta.id,
        opcionId: si.id,
        imagen: { contenido: new Uint8Array(10), tipo: "application/pdf" },
      }),
    ).rejects.toThrow(ErrorDeDominio);
    expect(await imagenDeOpcion(motor, si.id)).toBeUndefined();
  });

  it("pide elegir un archivo si la imagen llega vacía", async () => {
    const { motor, acta, si } = await asambleaConActa({ lanzar: false });

    await expect(
      motor.cambiarImagenDeOpcion({ preguntaId: acta.id, opcionId: si.id, imagen: { contenido: new Uint8Array(0), tipo: "" } }),
    ).rejects.toThrow(/Elige un archivo/);
  });

  it("rechaza una opción que no pertenece a la pregunta", async () => {
    const { motor, acta } = await asambleaConActa({ lanzar: false });
    const sede = await motor.crearPregunta({ enunciado: "¿Sede?", opciones: ["Bogotá", "Cali"] });

    await expect(
      motor.cambiarImagenDeOpcion({ preguntaId: acta.id, opcionId: sede.opciones[0].id, imagen: png() }),
    ).rejects.toThrow(ErrorDeDominio);
  });

  it("los resultados muestran la imagen de cada opción", async () => {
    const { motor, acta, si } = await asambleaConActa({ lanzar: false });
    await motor.cambiarImagenDeOpcion({ preguntaId: acta.id, opcionId: si.id, imagen: png() });
    await motor.lanzarPregunta(acta.id);
    await motor.cerrarPregunta(acta.id);

    const [conImagen, sinImagen] = (await motor.resultados(acta.id)).opciones;
    expect(conImagen.imagen).toEqual(expect.any(String));
    expect(sinImagen.imagen).toBeUndefined();
  });
});

describe("ajustar votos habilitados con preguntas en curso", () => {
  async function puestosDeHalcones(motor: Motor) {
    const [halcones] = await motor.listarGrupos();
    return { halcones, primero: halcones.puestos[0], segundo: halcones.puestos[1] };
  }

  it("un código invalidado no puede ingresar ni votar, ni siquiera en una pregunta ya abierta", async () => {
    const { motor, acta, si } = await asambleaConActa();
    const { halcones, segundo } = await puestosDeHalcones(motor);

    await motor.invalidarPuesto(halcones.id, segundo.id);

    await expect(motor.preguntasPendientes("HAL-222")).rejects.toThrow(ErrorDeDominio);
    await expect(motor.emitirVoto({ codigo: "HAL-222", preguntaId: acta.id, opcionId: si.id })).rejects.toThrow(
      ErrorDeDominio,
    );
  });

  it("si se invalida el puesto mientras vota, o el voto se rechaza o entra antes y se conserva", async () => {
    const { motor, acta, si } = await asambleaConActa();
    const { halcones, segundo } = await puestosDeHalcones(motor);

    const [voto, invalidacion] = await Promise.allSettled([
      motor.emitirVoto({ codigo: "HAL-222", preguntaId: acta.id, opcionId: si.id }),
      motor.invalidarPuesto(halcones.id, segundo.id),
    ]);

    expect(invalidacion.status).toBe("fulfilled");
    expect((await motor.avance(acta.id)).votosEmitidos).toBe(voto.status === "fulfilled" ? 1 : 0);
    // Después de invalidarlo, el código ya no vota nunca más.
    await expect(motor.emitirVoto({ codigo: "HAL-222", preguntaId: acta.id, opcionId: si.id })).rejects.toThrow(
      ErrorDeDominio,
    );
  });

  it("los votos ya emitidos por un puesto invalidado se conservan en el avance y en los resultados", async () => {
    const { motor, acta, si } = await asambleaConActa();
    const { halcones, primero } = await puestosDeHalcones(motor);
    await motor.emitirVoto({ codigo: "HAL-111", preguntaId: acta.id, opcionId: si.id });

    await motor.invalidarPuesto(halcones.id, primero.id);

    expect(await motor.avance(acta.id)).toEqual({
      votosEmitidos: 1,
      votosHabilitados: 2,
      gruposPendientes: [{ nombre: "Halcones", votosPendientes: 1 }],
    });
    await motor.cerrarPregunta(acta.id);
    expect(await motor.resultados(acta.id)).toMatchObject({
      votosEmitidos: 1,
      votosHabilitados: 2,
      opciones: [{ texto: "Sí", votos: 1 }, { texto: "No", votos: 0 }],
    });
  });

  it("subir los votos habilitados no cambia una pregunta ya lanzada: el grupo no pasa del tope fijado", async () => {
    const { motor, acta, si, no } = await asambleaConActa();
    const { halcones } = await puestosDeHalcones(motor);
    await motor.agregarVotosHabilitados(halcones.id, 1); // nuevo puesto: LOB-111
    await motor.emitirVoto({ codigo: "HAL-111", preguntaId: acta.id, opcionId: si.id });

    const simultaneos = await Promise.allSettled([
      motor.emitirVoto({ codigo: "HAL-222", preguntaId: acta.id, opcionId: no.id }),
      motor.emitirVoto({ codigo: "LOB-111", preguntaId: acta.id, opcionId: si.id }),
    ]);

    expect(simultaneos.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(await motor.avance(acta.id)).toMatchObject({ votosEmitidos: 2, votosHabilitados: 2 });

    const sede = await motor.crearPregunta({ enunciado: "¿Sede?", opciones: ["Bogotá", "Cali"] });
    await motor.lanzarPregunta(sede.id);
    expect((await motor.avance(sede.id)).votosHabilitados).toBe(3);
  });

  it("indica qué puestos ya votaron en las preguntas abiertas, sin contar las cerradas", async () => {
    const { motor, acta, si } = await asambleaConActa();
    const { primero } = await puestosDeHalcones(motor);
    const sede = await motor.crearPregunta({ enunciado: "¿Sede?", opciones: ["Bogotá", "Cali"] });
    await motor.lanzarPregunta(sede.id);
    await motor.emitirVoto({ codigo: "HAL-222", preguntaId: sede.id, opcionId: sede.opciones[0].id });
    await motor.cerrarPregunta(sede.id);

    expect(await motor.puestosQueVotaronEnAbiertas()).toEqual(new Set());

    await motor.emitirVoto({ codigo: "HAL-111", preguntaId: acta.id, opcionId: si.id });

    expect(await motor.puestosQueVotaronEnAbiertas()).toEqual(new Set([primero.id]));
  });
});

describe("selección múltiple", () => {
  async function preparar() {
    const motor = motorNuevo();
    const grupo = await motor.registrarGrupo({ nombre: "Clan Orión", votosHabilitados: 2 });
    const pregunta = await motor.crearPregunta({
      enunciado: "¿Qué comisiones apoyas?",
      opciones: ["Proyectos", "Finanzas", "Imagen"],
      multiple: true,
    });
    await motor.lanzarPregunta(pregunta.id);
    const [proyectos, finanzas, imagen] = pregunta.opciones.map((o) => o.id);
    return { motor, pregunta, codigos: grupo.puestos.map((p) => p.codigo), proyectos, finanzas, imagen };
  }

  it("un puesto elige varias opciones y cuenta como un solo voto emitido", async () => {
    const { motor, pregunta, codigos, proyectos, finanzas, imagen } = await preparar();

    await motor.emitirVoto({ codigo: codigos[0], preguntaId: pregunta.id, opcionIds: [proyectos, finanzas] });
    await motor.emitirVoto({ codigo: codigos[1], preguntaId: pregunta.id, opcionIds: [finanzas] });

    expect((await motor.avance(pregunta.id)).votosEmitidos).toBe(2);
    await motor.cerrarPregunta(pregunta.id);
    const resultados = await motor.resultados(pregunta.id);
    expect(resultados.votosEmitidos).toBe(2);
    expect(resultados.opciones.map((o) => o.votos)).toEqual([1, 2, 0]);
    expect(imagen).toBeDefined();
  });

  it("el puesto no puede volver a votar después de un voto múltiple", async () => {
    const { motor, pregunta, codigos, proyectos, finanzas } = await preparar();
    await motor.emitirVoto({ codigo: codigos[0], preguntaId: pregunta.id, opcionIds: [proyectos, finanzas] });

    await expect(
      motor.emitirVoto({ codigo: codigos[0], preguntaId: pregunta.id, opcionIds: [proyectos] }),
    ).rejects.toThrow(ErrorDeDominio);
    expect(await motor.preguntasPendientes(codigos[0])).toEqual([]);
  });

  it("una pregunta normal rechaza varias opciones", async () => {
    const motor = motorNuevo();
    const grupo = await motor.registrarGrupo({ nombre: "Clan Orión", votosHabilitados: 1 });
    const pregunta = await motor.crearPregunta({ enunciado: "¿Acta?", opciones: ["Sí", "No"] });
    await motor.lanzarPregunta(pregunta.id);

    await expect(
      motor.emitirVoto({
        codigo: grupo.puestos[0].codigo,
        preguntaId: pregunta.id,
        opcionIds: pregunta.opciones.map((o) => o.id),
      }),
    ).rejects.toThrow(ErrorDeDominio);
  });

  it("duplicar conserva la selección múltiple", async () => {
    const { motor, pregunta } = await preparar();
    expect((await motor.duplicarPregunta(pregunta.id)).multiple).toBe(true);
  });
});

describe("quién falta por votar", () => {
  it("lista, por pregunta abierta, los puestos vigentes que no han votado con su grupo, número y código", async () => {
    const motor = crearMotor(crearRepositorioEnMemoria(), {
      generarCodigo: codigosEnSecuencia("LOB1", "HAL1", "HAL2"),
    });
    await motor.registrarGrupo({ nombre: "Lobos", votosHabilitados: 1 });
    await motor.registrarGrupo({ nombre: "Halcones", votosHabilitados: 2 });
    const acta = await motor.crearPregunta({ enunciado: "¿Acta?", opciones: ["Sí", "No"] });
    await motor.crearPregunta({ enunciado: "Borrador", opciones: ["Sí", "No"] });
    await motor.lanzarPregunta(acta.id);
    await motor.emitirVoto({ codigo: "HAL1", preguntaId: acta.id, opcionId: acta.opciones[0].id });

    const pendientes = await motor.puestosSinVotar();

    expect([...pendientes.keys()]).toEqual([acta.id]);
    expect(pendientes.get(acta.id)).toEqual([
      { grupo: "Halcones", numero: 2, codigo: "HAL2" },
      { grupo: "Lobos", numero: 1, codigo: "LOB1" },
    ]);
  });

  it("no lista puestos invalidados ni los de un grupo que ya usó todos sus votos", async () => {
    const motor = crearMotor(crearRepositorioEnMemoria(), {
      generarCodigo: codigosEnSecuencia("HAL1", "HAL2", "HAL3"),
    });
    const halcones = await motor.registrarGrupo({ nombre: "Halcones", votosHabilitados: 3 });
    await motor.invalidarPuesto(halcones.id, halcones.puestos[2].id);
    const acta = await motor.crearPregunta({ enunciado: "¿Acta?", opciones: ["Sí", "No"] });
    await motor.lanzarPregunta(acta.id);
    await motor.emitirVoto({ codigo: "HAL1", preguntaId: acta.id, opcionId: acta.opciones[0].id });

    expect((await motor.puestosSinVotar()).get(acta.id)).toEqual([{ grupo: "Halcones", numero: 2, codigo: "HAL2" }]);

    await motor.emitirVoto({ codigo: "HAL2", preguntaId: acta.id, opcionId: acta.opciones[1].id });
    expect((await motor.puestosSinVotar()).get(acta.id)).toEqual([]);
  });
});
