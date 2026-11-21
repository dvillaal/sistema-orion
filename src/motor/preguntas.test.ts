import { describe, expect, it } from "vitest";
import { crearMotor, ErrorDeDominio, type Motor } from "./motor";
import { crearRepositorioEnMemoria } from "./repositorio-en-memoria";

const png = { contenido: new Uint8Array(10), tipo: "image/png" };

async function borradorConOpciones(...textos: string[]) {
  const motor = crearMotor(crearRepositorioEnMemoria());
  const pregunta = await motor.crearPregunta({ enunciado: "¿Sede?", opciones: textos });
  return { motor, pregunta };
}

async function preguntaActual(motor: Motor, id: string) {
  const pregunta = (await motor.listarPreguntas()).find((p) => p.id === id);
  if (!pregunta) throw new Error("La pregunta no existe");
  return pregunta;
}

describe("editar preguntas en Borrador", () => {
  it("cambia el enunciado y el texto de las opciones, conservando cada opción y su imagen", async () => {
    const { motor, pregunta } = await borradorConOpciones("Bogota", "Cali");
    const [bogota, cali] = pregunta.opciones;
    await motor.cambiarImagenDeOpcion({ preguntaId: pregunta.id, opcionId: bogota.id, imagen: png });

    await motor.editarPregunta({
      preguntaId: pregunta.id,
      enunciado: " ¿Sede del próximo encuentro? ",
      opciones: [
        { id: bogota.id, texto: " Bogotá " },
        { id: cali.id, texto: "Cali" },
      ],
    });

    const editada = await preguntaActual(motor, pregunta.id);
    expect(editada.enunciado).toBe("¿Sede del próximo encuentro?");
    expect(editada.opciones.map((o) => [o.id, o.texto])).toEqual([
      [bogota.id, "Bogotá"],
      [cali.id, "Cali"],
    ]);
    expect(editada.opciones[0].imagen).toBeDefined();
  });

  it("agrega, reordena y elimina opciones", async () => {
    const { motor, pregunta } = await borradorConOpciones("Bogotá", "Cali", "Pasto");
    const [bogota, cali] = pregunta.opciones;

    await motor.editarPregunta({
      preguntaId: pregunta.id,
      enunciado: "¿Sede?",
      opciones: [{ id: cali.id, texto: "Cali" }, { texto: "Medellín" }, { id: bogota.id, texto: "Bogotá" }],
    });

    const editada = await preguntaActual(motor, pregunta.id);
    expect(editada.opciones.map((o) => o.texto)).toEqual(["Cali", "Medellín", "Bogotá"]);
    expect(editada.opciones[0].id).toBe(cali.id);
    expect(editada.opciones[2].id).toBe(bogota.id);
  });

  it("descarta opciones vacías y exige un enunciado", async () => {
    const { motor, pregunta } = await borradorConOpciones("Bogotá", "Cali");
    const [bogota, cali] = pregunta.opciones;

    await motor.editarPregunta({
      preguntaId: pregunta.id,
      enunciado: "¿Sede?",
      opciones: [{ id: bogota.id, texto: "Bogotá" }, { id: cali.id, texto: "  " }, { texto: "" }],
    });
    expect((await preguntaActual(motor, pregunta.id)).opciones.map((o) => o.texto)).toEqual(["Bogotá"]);

    await expect(
      motor.editarPregunta({ preguntaId: pregunta.id, enunciado: " ", opciones: [{ texto: "Sí" }] }),
    ).rejects.toThrow(ErrorDeDominio);
  });

  it("rechaza opciones de otra pregunta o repetidas", async () => {
    const { motor, pregunta } = await borradorConOpciones("Bogotá", "Cali");
    const otra = await motor.crearPregunta({ enunciado: "¿Acta?", opciones: ["Sí", "No"] });
    const [bogota] = pregunta.opciones;

    await expect(
      motor.editarPregunta({ preguntaId: pregunta.id, enunciado: "¿Sede?", opciones: [{ id: otra.opciones[0].id, texto: "Sí" }] }),
    ).rejects.toThrow(ErrorDeDominio);
    await expect(
      motor.editarPregunta({
        preguntaId: pregunta.id,
        enunciado: "¿Sede?",
        opciones: [{ id: bogota.id, texto: "Bogotá" }, { id: bogota.id, texto: "Bogotá 2" }],
      }),
    ).rejects.toThrow(ErrorDeDominio);
    expect((await preguntaActual(motor, pregunta.id)).opciones.map((o) => o.texto)).toEqual(["Bogotá", "Cali"]);
  });

  it("una pregunta lanzada o cerrada no se puede editar", async () => {
    const { motor, pregunta } = await borradorConOpciones("Bogotá", "Cali");
    const editar = () =>
      motor.editarPregunta({ preguntaId: pregunta.id, enunciado: "Otra cosa", opciones: [{ texto: "X" }, { texto: "Y" }] });
    await motor.lanzarPregunta(pregunta.id);

    await expect(editar()).rejects.toThrow(/Borrador/);
    await motor.cerrarPregunta(pregunta.id);
    await expect(editar()).rejects.toThrow(/Borrador/);
    expect((await preguntaActual(motor, pregunta.id)).enunciado).toBe("¿Sede?");
  });
});

describe("eliminar preguntas", () => {
  it("elimina una pregunta en Borrador", async () => {
    const { motor, pregunta } = await borradorConOpciones("Bogotá", "Cali");

    await motor.eliminarPregunta(pregunta.id);

    expect(await motor.listarPreguntas()).toEqual([]);
  });

  it("una pregunta abierta no se puede eliminar: primero se cierra", async () => {
    const { motor, pregunta } = await borradorConOpciones("Bogotá", "Cali");
    await motor.lanzarPregunta(pregunta.id);

    await expect(motor.eliminarPregunta(pregunta.id)).rejects.toThrow(/ciérrala/);
    expect(await motor.listarPreguntas()).toHaveLength(1);
  });

  it("elimina una pregunta cerrada junto con sus votos: deja de tener resultados", async () => {
    const motor = crearMotor(crearRepositorioEnMemoria(), { generarCodigo: () => "HAL-111" });
    const halcones = await motor.registrarGrupo({ nombre: "Halcones", votosHabilitados: 1 });
    const errada = await motor.crearPregunta({ enunciado: "¿Sede?", opciones: ["Bogotá", "Cali"] });
    const acta = await motor.crearPregunta({ enunciado: "¿Acta?", opciones: ["Sí", "No"] });
    for (const p of [errada, acta]) {
      await motor.lanzarPregunta(p.id);
      await motor.emitirVoto({ codigo: "HAL-111", preguntaId: p.id, opcionId: p.opciones[0].id });
      await motor.cerrarPregunta(p.id);
    }

    await motor.eliminarPregunta(errada.id);

    expect((await motor.listarPreguntas()).map((p) => p.enunciado)).toEqual(["¿Acta?"]);
    expect((await motor.resultadosDePreguntasCerradas()).map((r) => r.enunciado)).toEqual(["¿Acta?"]);
    // Los votos de la eliminada desaparecen; los de las demás se conservan.
    await expect(motor.eliminarGrupo(halcones.id)).rejects.toThrow(/ya votó/);
  });
});

describe("duplicar preguntas", () => {
  it("duplica una pregunta cerrada como un Borrador nuevo, con el mismo enunciado, opciones e imágenes", async () => {
    const motor = crearMotor(crearRepositorioEnMemoria(), { generarCodigo: () => "HAL-111" });
    await motor.registrarGrupo({ nombre: "Halcones", votosHabilitados: 1 });
    const original = await motor.crearPregunta({ enunciado: "¿Logo?", opciones: ["Azul", "Verde"] });
    await motor.cambiarImagenDeOpcion({ preguntaId: original.id, opcionId: original.opciones[0].id, imagen: png });
    await motor.lanzarPregunta(original.id);
    await motor.emitirVoto({ codigo: "HAL-111", preguntaId: original.id, opcionId: original.opciones[0].id });
    await motor.cerrarPregunta(original.id);

    const copia = await motor.duplicarPregunta(original.id);

    expect(copia.id).not.toBe(original.id);
    expect(copia.estado).toBe("borrador");
    expect(copia.enunciado).toBe("¿Logo?");
    expect(copia.opciones.map((o) => o.texto)).toEqual(["Azul", "Verde"]);
    expect(copia.opciones[0].imagen).toBeDefined();
    expect(copia.opciones[0].imagen).not.toBe((await preguntaActual(motor, original.id)).opciones[0].imagen);
    expect(copia.opciones[1].imagen).toBeUndefined();

    await motor.editarPregunta({
      preguntaId: copia.id,
      enunciado: "¿Logo, segunda vuelta?",
      opciones: [{ id: copia.opciones[1].id, texto: "Verde oscuro" }, { texto: "Rojo" }],
    });
    const intacta = await preguntaActual(motor, original.id);
    expect(intacta.enunciado).toBe("¿Logo?");
    expect(intacta.opciones.map((o) => o.texto)).toEqual(["Azul", "Verde"]);
    expect((await motor.resultados(original.id)).opciones.map((o) => o.votos)).toEqual([1, 0]);
  });

  it("el duplicado es independiente: editarlo o eliminarlo no toca el original", async () => {
    const { motor, pregunta: original } = await borradorConOpciones("Bogotá", "Cali");
    await motor.cambiarImagenDeOpcion({ preguntaId: original.id, opcionId: original.opciones[0].id, imagen: png });
    const imagenOriginal = (await preguntaActual(motor, original.id)).opciones[0].imagen;
    const copia = await motor.duplicarPregunta(original.id);

    await motor.editarPregunta({
      preguntaId: copia.id,
      enunciado: "¿Sede, segunda vuelta?",
      opciones: [{ id: copia.opciones[1].id, texto: "Cali" }],
    });
    await motor.cambiarImagenDeOpcion({ preguntaId: copia.id, opcionId: copia.opciones[1].id, imagen: png });
    await motor.eliminarPregunta(copia.id);

    const intacta = await preguntaActual(motor, original.id);
    expect(intacta.enunciado).toBe("¿Sede?");
    expect(intacta.opciones.map((o) => o.texto)).toEqual(["Bogotá", "Cali"]);
    expect(intacta.opciones[0].imagen).toBe(imagenOriginal);
    expect(intacta.opciones[1].imagen).toBeUndefined();
  });
});
