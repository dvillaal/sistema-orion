import { TAMANO_MAXIMO_IMAGEN_BYTES } from "@/motor/reglas-imagen";

/** Lado más largo de una imagen reducida: de sobra para proyectar y para el celular. */
const LADO_MAXIMO = 1600;

/**
 * Reduce en el navegador una imagen que pesa más de lo permitido, para que se pueda subir
 * cualquier foto: la escala a 1600 px como máximo y la recomprime en WebP (o JPEG), bajando la calidad
 * hasta que quepa. Una imagen que ya cabe se devuelve tal cual (así un GIF liviano conserva su
 * animación). Devuelve null si el navegador no pudo leerla.
 */
export async function reducirImagen(archivo: File): Promise<File | null> {
  if (archivo.size <= TAMANO_MAXIMO_IMAGEN_BYTES) return archivo;

  let mapa: ImageBitmap;
  try {
    mapa = await createImageBitmap(archivo);
  } catch {
    return null;
  }

  let lado = LADO_MAXIMO;
  for (let intento = 0; intento < 6; intento++) {
    const escala = Math.min(1, lado / Math.max(mapa.width, mapa.height));
    const lienzo = document.createElement("canvas");
    lienzo.width = Math.max(1, Math.round(mapa.width * escala));
    lienzo.height = Math.max(1, Math.round(mapa.height * escala));
    lienzo.getContext("2d")?.drawImage(mapa, 0, 0, lienzo.width, lienzo.height);

    // WebP donde el navegador sabe generarlo; si no (Safari antiguo), JPEG.
    for (const [tipo, extension] of [["image/webp", "webp"], ["image/jpeg", "jpg"]] as const) {
      for (const calidad of [0.85, 0.7, 0.55]) {
        const blob = await new Promise<Blob | null>((listo) => lienzo.toBlob(listo, tipo, calidad));
        if (!blob || blob.type !== tipo) break;
        if (blob.size <= TAMANO_MAXIMO_IMAGEN_BYTES) {
          mapa.close();
          const nombre = archivo.name.replace(/\.[^.]+$/, "") + "." + extension;
          return new File([blob], nombre, { type: tipo });
        }
      }
    }
    lado = Math.round(lado * 0.75);
  }
  mapa.close();
  return null;
}
