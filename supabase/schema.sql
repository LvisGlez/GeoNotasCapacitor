-- GeoNotas: esquema de Supabase (PostgreSQL + Storage).
-- Ejecutar completo en el SQL Editor del proyecto. Es idempotente: se puede volver a ejecutar.

-- Tabla de notas
create table if not exists public.notes (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null,
  content text not null default '',
  photo_path text,
  latitude double precision,
  longitude double precision,
  reminder_at bigint,
  updated_at bigint not null,
  deleted boolean not null default false
);

create index if not exists notes_user_id_updated_at_idx on public.notes (user_id, updated_at);

grant select, insert, update, delete on public.notes to authenticated;

-- Row Level Security: cada usuario solo ve y modifica sus notas
alter table public.notes enable row level security;

drop policy if exists "notes_select_own" on public.notes;
create policy "notes_select_own" on public.notes
  for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "notes_insert_own" on public.notes;
create policy "notes_insert_own" on public.notes
  for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "notes_update_own" on public.notes;
create policy "notes_update_own" on public.notes
  for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "notes_delete_own" on public.notes;
create policy "notes_delete_own" on public.notes
  for delete to authenticated
  using (auth.uid() = user_id);

-- Bucket privado para las fotos: cada usuario usa la carpeta <user_id>/
insert into storage.buckets (id, name, public)
values ('note-photos', 'note-photos', false)
on conflict (id) do update set public = false;

drop policy if exists "note_photos_select_own" on storage.objects;
create policy "note_photos_select_own" on storage.objects
  for select to authenticated
  using (bucket_id = 'note-photos' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "note_photos_insert_own" on storage.objects;
create policy "note_photos_insert_own" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'note-photos' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "note_photos_update_own" on storage.objects;
create policy "note_photos_update_own" on storage.objects
  for update to authenticated
  using (bucket_id = 'note-photos' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'note-photos' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "note_photos_delete_own" on storage.objects;
create policy "note_photos_delete_own" on storage.objects
  for delete to authenticated
  using (bucket_id = 'note-photos' and (storage.foldername(name))[1] = auth.uid()::text);
