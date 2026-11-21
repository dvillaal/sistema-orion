-- Elimina una pregunta en Borrador o Cerrada de forma atómica, con sus votos (que usan
-- on delete restrict), opciones y votos habilitados al lanzar (on delete cascade).
-- Bloquea la pregunta para que un lanzamiento simultáneo espere.
-- Devuelve false si la pregunta no existe o está Abierta.
create or replace function public.eliminar_pregunta(p_pregunta_id uuid) returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
begin
  perform 1 from public.preguntas
  where id = p_pregunta_id and estado in ('borrador', 'cerrada')
  for update;
  if not found then
    return false;
  end if;

  delete from public.votos where pregunta_id = p_pregunta_id;
  delete from public.preguntas where id = p_pregunta_id;
  return true;
end;
$$;

revoke execute on function public.eliminar_pregunta(uuid) from public, anon, authenticated;
grant execute on function public.eliminar_pregunta(uuid) to service_role;
