-- Eliminar un grupo no debe cambiar los resultados de las preguntas ya cerradas: su fila de
-- votos habilitados al lanzar se conserva ahí (cuenta en "votos emitidos frente a habilitados").
-- En las preguntas abiertas sí se quita, para que el grupo no quede pendiente para siempre.
-- Por eso la fila ya no se borra en cascada con el grupo.
do $$
declare
  v_restriccion text;
begin
  select con.conname into v_restriccion
  from pg_constraint con
  join pg_attribute att on att.attrelid = con.conrelid and att.attnum = any (con.conkey)
  where con.conrelid = 'public.votos_habilitados_al_lanzar'::regclass
    and con.contype = 'f'
    and att.attname = 'grupo_id';
  if v_restriccion is not null then
    execute format('alter table public.votos_habilitados_al_lanzar drop constraint %I', v_restriccion);
  end if;
end;
$$;

-- Elimina un grupo que no ha votado, con sus puestos, y lo saca de las preguntas abiertas.
-- Bloquear sus puestos primero (en orden fijo) espera a que terminen los votos en curso.
-- Devuelve 'eliminado', 'tiene_votos' o 'no_existe'.
create or replace function public.eliminar_grupo(
  p_grupo_id uuid
) returns text
language plpgsql
security invoker
set search_path = ''
as $$
begin
  perform 1 from public.puestos where grupo_id = p_grupo_id order by id for update;

  perform 1 from public.grupos where id = p_grupo_id for update;
  if not found then
    return 'no_existe';
  end if;

  if exists (select 1 from public.votos where grupo_id = p_grupo_id) then
    return 'tiene_votos';
  end if;

  delete from public.votos_habilitados_al_lanzar v
  using public.preguntas p
  where v.pregunta_id = p.id and v.grupo_id = p_grupo_id and p.estado = 'abierta';

  delete from public.grupos where id = p_grupo_id;
  return 'eliminado';
end;
$$;

revoke execute on function public.eliminar_grupo(uuid) from public, anon, authenticated;
grant execute on function public.eliminar_grupo(uuid) to service_role;
