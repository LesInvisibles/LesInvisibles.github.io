-- Les Invisibles — fonctions publiques limitées et durcissement des contributions
-- Migration additive : ne modifie pas la migration initiale.
-- À exécuter dans Supabase SQL Editor après vérification de la migration initiale.

-- Le formulaire du baromètre permet un commentaire facultatif ; la contrainte
-- initiale interdisait ce commentaire alors que le navigateur l'envoyait.
alter table public.citizen_contributions
  drop constraint if exists citizen_contributions_payload_check;

alter table public.citizen_contributions
  add constraint citizen_contributions_payload_check check (
    (contribution_type = 'barometer'
      and response is not null
      and char_length(response) between 1 and 300
      and (message is null or char_length(message) <= 1000))
    or
    (contribution_type = 'idea'
      and message is not null
      and char_length(message) between 10 and 5000
      and response is null)
  );

create or replace function public.get_public_barometer_counts()
returns table (response text, total bigint)
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select c.response, count(*)::bigint
  from public.citizen_contributions as c
  where c.contribution_type = 'barometer'
    and c.moderation_status = 'approved'
    and c.response is not null
  group by c.response
  order by count(*) desc, c.response asc;
$$;

create or replace function public.get_public_approved_ideas()
returns table (topic text, message text, created_at timestamptz)
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select c.topic, c.message, c.created_at
  from public.citizen_contributions as c
  where c.contribution_type = 'idea'
    and c.moderation_status = 'approved'
    and c.message is not null
  order by c.created_at desc
  limit 100;
$$;

-- Les fonctions ne retournent que des champs explicitement publics et approuvés.
revoke all on function public.get_public_barometer_counts() from public;
revoke all on function public.get_public_approved_ideas() from public;
grant execute on function public.get_public_barometer_counts() to anon, authenticated;
grant execute on function public.get_public_approved_ideas() to anon, authenticated;

-- Le rôle admin reste exclusivement dans app_metadata, modifiable uniquement
-- par un administrateur du projet via un canal de confiance.
-- La politique RLS existante continue à contrôler select/update/delete.
