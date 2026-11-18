-- Ajustes de grupos durante la asamblea: subir y bajar votos habilitados, eliminar grupos,
-- y que un puesto invalidado no pueda votar ni siquiera en una votación que ya estaba en curso.
--
-- Orden de bloqueos para que no se bloqueen entre sí: invalidar_puesto y eliminar_grupo toman
-- primero los puestos y después el grupo. emitir_voto bloquea el puesto en modo compartido y
-- solo toma el bloqueo de clave del grupo (al insertar el voto), que "for no key update" no frena.
-- agregar_puestos solo bloquea el grupo (los puestos que inserta son nuevos).

-- Agrega puestos a un grupo y suma esa cantidad a sus votos habilitados, en una sola transacción.
-- Devuelve false si el grupo no existe.
create or replace function public.agregar_puestos(
  p_grupo_id uuid,
  p_numeros integer[],
  p_codigos text[]
) returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
begin
  update public.grupos
  set votos_habilitados = votos_habilitados + cardinality(p_codigos)
  where id = p_grupo_id;
  if not found then
    return false;
  end if;

  insert into public.puestos (grupo_id, numero, codigo)
  select p_grupo_id, t.numero, t.codigo
  from unnest(p_numeros, p_codigos) as t (numero, codigo);

  return true;
end;
$$;

-- Invalida un puesto vigente y resta un voto habilitado, sin dejar al grupo sin puestos.
-- Bloquear el puesto espera a que termine un voto en curso de ese puesto; bloquear el grupo
-- hace que dos invalidaciones simultáneas cuenten bien los puestos vigentes.
-- Devuelve 'invalidado', 'no_vigente' o 'ultimo_puesto'.
create or replace function public.invalidar_puesto(
  p_grupo_id uuid,
  p_puesto_id uuid
) returns text
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_vigentes integer;
begin
  perform 1 from public.puestos
  where id = p_puesto_id and grupo_id = p_grupo_id and not invalidado
  for no key update;
  if not found then
    return 'no_vigente';
  end if;

  perform 1 from public.grupos where id = p_grupo_id for no key update;

  select count(*) into v_vigentes
  from public.puestos
  where grupo_id = p_grupo_id and not invalidado;
  if v_vigentes <= 1 then
    return 'ultimo_puesto';
  end if;

  update public.puestos set invalidado = true where id = p_puesto_id;
  update public.grupos set votos_habilitados = votos_habilitados - 1 where id = p_grupo_id;

  return 'invalidado';
end;
$$;

-- Elimina un grupo que no ha votado, con sus puestos y su lugar en los votos habilitados al
-- lanzar (por cascada). Bloquear sus puestos primero espera a que terminen los votos en curso.
-- Devuelve 'eliminado', 'tiene_votos' o 'no_existe'.
create or replace function public.eliminar_grupo(
  p_grupo_id uuid
) returns text
language plpgsql
security invoker
set search_path = ''
as $$
begin
  perform 1 from public.puestos where grupo_id = p_grupo_id for update;

  perform 1 from public.grupos where id = p_grupo_id for update;
  if not found then
    return 'no_existe';
  end if;

  if exists (select 1 from public.votos where grupo_id = p_grupo_id) then
    return 'tiene_votos';
  end if;

  delete from public.grupos where id = p_grupo_id;
  return 'eliminado';
end;
$$;

-- emitir_voto ahora también exige que el puesto siga vigente (un código invalidado no vota,
-- ni siquiera en preguntas abiertas). Bloquea el puesto en modo compartido para que una
-- invalidación o eliminación simultánea espere a que termine el voto.
-- Devuelve 'registrado', 'pregunta_no_abierta', 'puesto_invalidado' o 'sin_votos_habilitados'.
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

revoke execute on function public.agregar_puestos(uuid, integer[], text[]) from public, anon, authenticated;
grant execute on function public.agregar_puestos(uuid, integer[], text[]) to service_role;
revoke execute on function public.invalidar_puesto(uuid, uuid) from public, anon, authenticated;
grant execute on function public.invalidar_puesto(uuid, uuid) to service_role;
revoke execute on function public.eliminar_grupo(uuid) from public, anon, authenticated;
grant execute on function public.eliminar_grupo(uuid) to service_role;
revoke execute on function public.emitir_voto(uuid, uuid, uuid, uuid) from public, anon, authenticated;
grant execute on function public.emitir_voto(uuid, uuid, uuid, uuid) to service_role;
