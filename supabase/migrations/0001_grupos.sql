-- Grupos rover que participan en la asamblea.
-- Solo el servidor accede a estas tablas (con la service role key);
-- RLS activado y sin políticas: ningún cliente anónimo puede leer ni escribir.
create table if not exists grupos (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  votos_habilitados integer not null check (votos_habilitados >= 1),
  creado_en timestamptz not null default now()
);

alter table grupos enable row level security;
