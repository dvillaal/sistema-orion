-- Número fijo de cada puesto dentro de su grupo (1, 2, 3…). Lo asigna el motor al crear
-- el puesto y no cambia aunque se invaliden otros: coincide con las tarjetas impresas.
alter table public.puestos add column if not exists numero integer;

update public.puestos p
set numero = sub.n
from (
  select id, row_number() over (partition by grupo_id order by creado_en, id) as n
  from public.puestos
) sub
where p.id = sub.id and p.numero is null;

alter table public.puestos alter column numero set not null;
alter table public.puestos add constraint puestos_numero_positivo check (numero >= 1);
alter table public.puestos add constraint puestos_grupo_numero_unico unique (grupo_id, numero);

-- La función ahora recibe los números de puesto y usa search_path vacío con nombres calificados.
drop function if exists public.registrar_grupo(text, integer, text[]);

create function public.registrar_grupo(
  p_nombre text,
  p_votos_habilitados integer,
  p_numeros integer[],
  p_codigos text[]
) returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_grupo_id uuid;
begin
  insert into public.grupos (nombre, votos_habilitados)
  values (p_nombre, p_votos_habilitados)
  returning id into v_grupo_id;

  insert into public.puestos (grupo_id, numero, codigo)
  select v_grupo_id, t.numero, t.codigo
  from unnest(p_numeros, p_codigos) as t (numero, codigo);

  return v_grupo_id;
end;
$$;

revoke execute on function public.registrar_grupo(text, integer, integer[], text[]) from public, anon, authenticated;
grant execute on function public.registrar_grupo(text, integer, integer[], text[]) to service_role;
