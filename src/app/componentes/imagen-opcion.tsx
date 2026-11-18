/**
 * Imagen de una opción, servida desde Supabase Storage. Se usa <img> y no next/image para
 * no depender del optimizador de imágenes (son pocas y ya vienen con tamaño limitado).
 * Es decorativa (alt vacío): el texto de la opción siempre aparece al lado.
 */
export function ImagenOpcion({ src, className }: { src: string; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt="" className={`imagen-opcion ${className ?? ""}`} loading="lazy" />;
}
