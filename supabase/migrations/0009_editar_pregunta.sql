-- Edita una pregunta en Borrador de forma atómica: enunciado y opciones (texto, orden,
-- agregar y eliminar). p_ids trae el id de cada opción que se conserva, o null para una
-- nueva; la posición en el arreglo es su nuevo orden. Las opciones que no aparecen se eliminan.
-- Bloquea la pregunta para que un lanzamiento simultáneo espere y vea la versión editada.
-- Devuelve false si la pregunta ya no está en Borrador.
create or replace function public.editar_pregunta(
  p_pregunta_id uuid,
  p_enunciado text,
  p_ids uuid[],
  p_textos text[]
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

  update public.preguntas set enunciado = p_enunciado where id = p_pregunta_id;

  delete from public.opciones
  where pregunta_id = p_pregunta_id
    and id <> all (array_remove(p_ids, null));

  -- Corre el orden actual fuera de rango para no chocar con unique (pregunta_id, orden).
  update public.opciones set orden = orden + 100000 where pregunta_id = p_pregunta_id;

  update public.opciones o
  set texto = t.texto, orden = t.orden::integer
  from unnest(p_ids, p_textos) with ordinality as t (id, texto, orden)
  where o.id = t.id and o.pregunta_id = p_pregunta_id;

  insert into public.opciones (pregunta_id, texto, orden)
  select p_pregunta_id, t.texto, t.orden::integer
  from unnest(p_ids, p_textos) with ordinality as t (id, texto, orden)
  where t.id is null;

  return true;
end;
$$;

revoke execute on function public.editar_pregunta(uuid, text, uuid[], text[]) from public, anon, authenticated;
grant execute on function public.editar_pregunta(uuid, text, uuid[], text[]) to service_role;
