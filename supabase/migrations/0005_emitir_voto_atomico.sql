-- Registra un voto de forma atómica: solo si la pregunta sigue Abierta y el grupo
-- no ha usado todos sus votos habilitados al lanzar.
-- Bloquea la fila de votos habilitados (pregunta, grupo) para que dos puestos del mismo
-- grupo que votan a la vez no superen el tope, y la pregunta en modo compartido para que
-- un cierre simultáneo espere a que termine el voto.
-- Devuelve 'registrado', 'pregunta_no_abierta' o 'sin_votos_habilitados'.
-- Un voto repetido del mismo puesto falla con la restricción votos_un_voto_por_puesto.
create or replace function public.emitir_voto(
  p_puesto_id uuid,
  p_grupo_id uuid,
  p_pregunta_id uuid,
  p_opcion_id uuid
) returns text
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_votos_habilitados integer;
  v_votos_usados integer;
begin
  perform 1 from public.preguntas
  where id = p_pregunta_id and estado = 'abierta'
  for share;
  if not found then
    return 'pregunta_no_abierta';
  end if;

  select votos_habilitados into v_votos_habilitados
  from public.votos_habilitados_al_lanzar
  where pregunta_id = p_pregunta_id and grupo_id = p_grupo_id
  for update;
  if not found then
    return 'sin_votos_habilitados';
  end if;

  select count(*) into v_votos_usados
  from public.votos
  where pregunta_id = p_pregunta_id and grupo_id = p_grupo_id;
  if v_votos_usados >= v_votos_habilitados then
    return 'sin_votos_habilitados';
  end if;

  insert into public.votos (puesto_id, grupo_id, pregunta_id, opcion_id)
  values (p_puesto_id, p_grupo_id, p_pregunta_id, p_opcion_id);

  return 'registrado';
end;
$$;

revoke execute on function public.emitir_voto(uuid, uuid, uuid, uuid) from public, anon, authenticated;
grant execute on function public.emitir_voto(uuid, uuid, uuid, uuid) to service_role;
