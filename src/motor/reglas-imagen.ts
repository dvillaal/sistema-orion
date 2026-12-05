/**
 * Reglas de las imágenes de las opciones: única fuente de los tipos, el tamaño máximo y sus
 * mensajes. Sin dependencias, para usarlas también en el navegador: allí una imagen que pasa del
 * máximo se reduce antes de enviarla (admin/reducir-imagen.ts), así que quien sube no ve límite.
 * El bucket de Storage (migración 0006) repite estos límites como segunda barrera.
 */

/** Tipos permitidos y la extensión con la que se guarda cada uno. */
export const EXTENSION_POR_TIPO_DE_IMAGEN = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
} as const;

export type TipoDeImagen = keyof typeof EXTENSION_POR_TIPO_DE_IMAGEN;

export const TIPOS_DE_IMAGEN_PERMITIDOS = Object.keys(EXTENSION_POR_TIPO_DE_IMAGEN) as readonly TipoDeImagen[];

export function esTipoDeImagenPermitido(tipo: string): tipo is TipoDeImagen {
  return Object.hasOwn(EXTENSION_POR_TIPO_DE_IMAGEN, tipo);
}

const TAMANO_MAXIMO_IMAGEN_MB = 2;
export const TAMANO_MAXIMO_IMAGEN_BYTES = TAMANO_MAXIMO_IMAGEN_MB * 1024 * 1024;

const NOMBRES_DE_TIPOS = Object.values(EXTENSION_POR_TIPO_DE_IMAGEN).map((e) => e.toUpperCase());

export const MENSAJES_IMAGEN = {
  vacia: "Elige un archivo de imagen.",
  tipoNoPermitido: `La imagen debe ser ${NOMBRES_DE_TIPOS.slice(0, -1).join(", ")} o ${NOMBRES_DE_TIPOS.at(-1)}.`,
  demasiadoGrande: `La imagen pesa más de ${TAMANO_MAXIMO_IMAGEN_MB} MB. Usa una imagen más liviana.`,
  noSePudoReducir: "No se pudo leer o reducir esa imagen. Prueba con otra (PNG, JPG o WEBP).",
  soloEnBorrador: "Las imágenes solo se pueden cambiar mientras la pregunta está en Borrador.",
  opcionInexistente: "Esa opción no pertenece a esta pregunta.",
} as const;
