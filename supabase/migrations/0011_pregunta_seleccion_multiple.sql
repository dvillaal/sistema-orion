-- Preguntas de selección múltiple: un puesto puede elegir varias opciones en un solo voto.
-- Migración solo aditiva: no modifica ni borra preguntas, grupos, puestos ni votos existentes.
-- Cada opción elegida se guarda como una fila en votos; el voto de un puesto sigue contando
-- como uno solo frente a los votos habilitados (se cuentan puestos distintos, no filas).

alter table public.preguntas add column if not exists multiple boolean not null default false;

-- Antes: un puesto, una fila por pregunta. Ahora: un puesto, una fila por opción elegida.
-- emitir_votos garantiza que un puesto vote una sola vez por pregunta.
alter table public.votos drop constraint if exists votos_un_voto_por_puesto;
alter table public.votos
  add constraint votos_un_voto_por_puesto unique (puesto_id, pregunta_id, opcion_id);

-- Registra el voto de un puesto con una o varias opciones, de forma atómica.
-- Mismas guardas que emitir_voto; además rechaza varias opciones si la pregunta no es múltiple.
-- El bloqueo de votos_habilitados_al_lanzar (pregunta, grupo) serializa los votos del grupo,
-- incluidos dos envíos simultáneos del mismo puesto.
-- Devuelve 'registrado', 'pregunta_no_abierta', 'puesto_invalidado', 'sin_votos_habilitados'
-- u 'opciones_no_validas'. Un puesto que ya votó falla con unique_violation (votos_un_voto_por_puesto).
create or replace function public.emitir_votos(
  p_puesto_id uuid,
  p_grupo_id uuid,
  p_pregunta_id uuid,
  p_opcion_ids uuid[]
) returns text
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_multiple boolean;
  v_votos_habilitados integer;
  v_votos_usados integer;
begin
  select multiple into v_multiple from public.preguntas
  where id = p_pregunta_id and estado = 'abierta'
  for share;
  if not found then
    return 'pregunta_no_abierta';
  end if;

  if coalesce(cardinality(p_opcion_ids), 0) < 1
     or (not v_multiple and cardinality(p_opcion_ids) > 1)
     or cardinality(p_opcion_ids) <> (select count(distinct x) from unnest(p_opcion_ids) as x) then
    return 'opciones_no_validas';
  end if;

  perform 1 from public.puestos
  where id = p_puesto_id and grupo_id = p_grupo_id and not invalidado
  for share;
  if not found then
    return 'puesto_invalidado';
  end if;

  select votos_habilitados into v_votos_habilitados
  from public.votos_habilitados_al_lanzar
  where pregunta_id = p_pregunta_id and grupo_id = p_grupo_id
  for update;
  if not found then
    return 'sin_votos_habilitados';
  end if;

  if exists (select 1 from public.votos where pregunta_id = p_pregunta_id and puesto_id = p_puesto_id) then
    raise exception 'duplicate key value violates unique constraint "votos_un_voto_por_puesto"'
      using errcode = '23505';
  end if;

  select count(distinct puesto_id) into v_votos_usados
  from public.votos
  where pregunta_id = p_pregunta_id and grupo_id = p_grupo_id;
  if v_votos_usados >= v_votos_habilitados then
    return 'sin_votos_habilitados';
  end if;

  insert into public.votos (puesto_id, grupo_id, pregunta_id, opcion_id)
  select p_puesto_id, p_grupo_id, p_pregunta_id, x from unnest(p_opcion_ids) as x;

  return 'registrado';
end;
$$;

-- emitir_voto (una opción) queda como atajo de emitir_votos, por compatibilidad con la versión
-- desplegada mientras se actualiza el código.
create or replace function public.emitir_voto(
  p_puesto_id uuid,
  p_grupo_id uuid,
  p_pregunta_id uuid,
  p_opcion_id uuid
) returns text
language sql
security invoker
set search_path = ''
as $$
  select public.emitir_votos(p_puesto_id, p_grupo_id, p_pregunta_id, array[p_opcion_id]);
$$;

revoke execute on function public.emitir_votos(uuid, uuid, uuid, uuid[]) from public, anon, authenticated;
grant execute on function public.emitir_votos(uuid, uuid, uuid, uuid[]) to service_role;
revoke execute on function public.emitir_voto(uuid, uuid, uuid, uuid) from public, anon, authenticated;
grant execute on function public.emitir_voto(uuid, uuid, uuid, uuid) to service_role;
