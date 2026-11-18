-- Preguntas, opciones, instantánea de votos habilitados al lanzar, y votos.
-- Solo el servidor (service_role) accede: RLS activado y sin políticas en todas las tablas.

create table if not exists public.preguntas (
  id uuid primary key default gen_random_uuid(),
  enunciado text not null check (length(trim(enunciado)) > 0),
  estado text not null default 'borrador' check (estado in ('borrador', 'abierta', 'cerrada')),
  creada_en timestamptz not null default now(),
  lanzada_en timestamptz,
  cerrada_en timestamptz
);

create table if not exists public.opciones (
  id uuid primary key default gen_random_uuid(),
  pregunta_id uuid not null references public.preguntas (id) on delete cascade,
  texto text not null check (length(trim(texto)) > 0),
  orden integer not null check (orden >= 1),
  unique (pregunta_id, orden),
  -- Permite que votos exija que la opción pertenezca a la pregunta votada.
  unique (id, pregunta_id)
);

-- Votos habilitados de cada grupo fijados al lanzar la pregunta.
create table if not exists public.votos_habilitados_al_lanzar (
  pregunta_id uuid not null references public.preguntas (id) on delete cascade,
  grupo_id uuid not null references public.grupos (id) on delete cascade,
  votos_habilitados integer not null check (votos_habilitados >= 1),
  primary key (pregunta_id, grupo_id)
);

create table if not exists public.votos (
  id uuid primary key default gen_random_uuid(),
  pregunta_id uuid not null references public.preguntas (id) on delete restrict,
  puesto_id uuid not null references public.puestos (id) on delete restrict,
  grupo_id uuid not null references public.grupos (id) on delete restrict,
  opcion_id uuid not null,
  emitido_en timestamptz not null default now(),
  -- Un puesto vota como máximo una vez por pregunta.
  constraint votos_un_voto_por_puesto unique (puesto_id, pregunta_id),
  foreign key (opcion_id, pregunta_id) references public.opciones (id, pregunta_id) on delete restrict
);

create index if not exists votos_pregunta_grupo_idx on public.votos (pregunta_id, grupo_id);

alter table public.preguntas enable row level security;
alter table public.opciones enable row level security;
alter table public.votos_habilitados_al_lanzar enable row level security;
alter table public.votos enable row level security;

-- Crea una pregunta en Borrador con sus opciones, en una sola transacción.
create or replace function public.crear_pregunta(p_enunciado text, p_opciones text[])
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_pregunta_id uuid;
begin
  insert into public.preguntas (enunciado) values (p_enunciado) returning id into v_pregunta_id;

  insert into public.opciones (pregunta_id, texto, orden)
  select v_pregunta_id, t.texto, t.orden::integer
  from unnest(p_opciones) with ordinality as t (texto, orden);

  return v_pregunta_id;
end;
$$;

-- Pasa la pregunta de Borrador a Abierta y guarda la instantánea, de forma atómica.
-- Devuelve false si la pregunta ya no estaba en Borrador.
create or replace function public.lanzar_pregunta(
  p_pregunta_id uuid,
  p_grupos uuid[],
  p_votos_habilitados integer[]
) returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
begin
  update public.preguntas
  set estado = 'abierta', lanzada_en = now()
  where id = p_pregunta_id and estado = 'borrador';

  if not found then
    return false;
  end if;

  insert into public.votos_habilitados_al_lanzar (pregunta_id, grupo_id, votos_habilitados)
  select p_pregunta_id, t.grupo_id, t.votos
  from unnest(p_grupos, p_votos_habilitados) as t (grupo_id, votos);

  return true;
end;
$$;

revoke execute on function public.crear_pregunta(text, text[]) from public, anon, authenticated;
revoke execute on function public.lanzar_pregunta(uuid, uuid[], integer[]) from public, anon, authenticated;
grant execute on function public.crear_pregunta(text, text[]) to service_role;
grant execute on function public.lanzar_pregunta(uuid, uuid[], integer[]) to service_role;
