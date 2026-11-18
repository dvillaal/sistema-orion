-- Imagen opcional de cada opción, guardada en Supabase Storage.

alter table public.opciones add column if not exists imagen_ruta text;

-- Bucket público de solo lectura: las imágenes se proyectan y se muestran a los votantes,
-- no son secretas. Solo el servidor (service_role) sube o borra archivos.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'imagenes-opciones',
  'imagenes-opciones',
  true,
  2097152,
  array['image/png', 'image/jpeg', 'image/webp', 'image/gif']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

-- Asigna (o quita, con null) la imagen de una opción solo si la pregunta sigue en Borrador.
-- Bloquea la pregunta para que un lanzamiento simultáneo espere y luego vea la imagen final.
create or replace function public.asignar_imagen_opcion(
  p_pregunta_id uuid,
  p_opcion_id uuid,
  p_ruta text
) returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
begin
  perform 1 from public.preguntas
  where id = p_pregunta_id and estado = 'borrador'
  for update;
  if not found then
    return false;
  end if;

  update public.opciones
  set imagen_ruta = p_ruta
  where id = p_opcion_id and pregunta_id = p_pregunta_id;

  return found;
end;
$$;

revoke execute on function public.asignar_imagen_opcion(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.asignar_imagen_opcion(uuid, uuid, text) to service_role;
