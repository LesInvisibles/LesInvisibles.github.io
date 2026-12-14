-- Les Invisibles — contributions citoyennes
-- À exécuter une seule fois dans Supabase > SQL Editor.
-- Aucun secret/API key ne doit être ajouté à ce fichier.

create table if not exists public.citizen_contributions (
  id uuid primary key default gen_random_uuid(),
  contribution_type text not null
    check (contribution_type in ('barometer', 'idea')),
  topic text not null
    check (char_length(topic) between 2 and 120),
  response text,
  message text,
  created_at timestamptz not null default now(),
  moderation_status text not null default 'pending'
    check (moderation_status in ('pending', 'approved', 'rejected')),
  constraint citizen_contributions_payload_check check (
    (contribution_type = 'barometer'
      and response is not null
      and char_length(response) between 1 and 300
      and message is null)
    or
    (contribution_type = 'idea'
      and message is not null
      and char_length(message) between 10 and 5000
      and response is null)
  )
);

alter table public.citizen_contributions enable row level security;

-- Visiteurs : dépôt uniquement. Aucune lecture, modification ou suppression publique.
revoke all on table public.citizen_contributions from anon, authenticated;
grant insert on table public.citizen_contributions to anon, authenticated;

drop policy if exists "Public can submit pending contributions"
  on public.citizen_contributions;
create policy "Public can submit pending contributions"
  on public.citizen_contributions
  for insert
  to anon, authenticated
  with check (moderation_status = 'pending');

-- Administration : lecture et modération uniquement pour les comptes explicitement
-- marqués role=admin dans app_metadata par un administrateur du projet.
grant select, update, delete on table public.citizen_contributions to authenticated;

drop policy if exists "Admins can read contributions"
  on public.citizen_contributions;
create policy "Admins can read contributions"
  on public.citizen_contributions
  for select
  to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can update contributions"
  on public.citizen_contributions;
create policy "Admins can update contributions"
  on public.citizen_contributions
  for update
  to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can delete contributions"
  on public.citizen_contributions;
create policy "Admins can delete contributions"
  on public.citizen_contributions
  for delete
  to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

create index if not exists citizen_contributions_created_at_idx
  on public.citizen_contributions (created_at desc);
create index if not exists citizen_contributions_status_idx
  on public.citizen_contributions (moderation_status, created_at desc);

comment on table public.citizen_contributions is
  'Contributions citoyennes privées, en attente de modération. Pas de données personnelles requises.';
