-- Puestos: cada uno de los votos habilitados de un grupo, con su código de puesto.
-- Ver docs/adr/0001-votos-por-codigo-de-puesto.md.
create table if not exists puestos (
  id uuid primary key default gen_random_uuid(),
  grupo_id uuid not null references grupos (id) on delete cascade,
  -- Único en toda la asamblea, incluidos los invalidados: un código nunca se reutiliza.
  codigo text not null unique,
  invalidado boolean not null default false,
  creado_en timestamptz not null default now()
);

create index if not exists puestos_grupo_id_idx on puestos (grupo_id);

alter table puestos enable row level security;

-- Dos grupos no pueden llamarse igual (sin distinguir mayúsculas).
create unique index if not exists grupos_nombre_unico on grupos (lower(nombre));

-- Registra un grupo con sus puestos en una sola transacción.
create or replace function registrar_grupo(
  p_nombre text,
  p_votos_habilitados integer,
  p_codigos text[]
) returns uuid
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_grupo_id uuid;
begin
  insert into grupos (nombre, votos_habilitados)
  values (p_nombre, p_votos_habilitados)
  returning id into v_grupo_id;

  insert into puestos (grupo_id, codigo)
  select v_grupo_id, codigo from unnest(p_codigos) as codigo;

  return v_grupo_id;
end;
$$;

-- Solo el servidor (service_role) puede ejecutarla.
revoke execute on function registrar_grupo(text, integer, text[]) from public, anon, authenticated;
grant execute on function registrar_grupo(text, integer, text[]) to service_role;
