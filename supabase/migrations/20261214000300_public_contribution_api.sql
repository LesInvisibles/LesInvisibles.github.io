-- Les Invisibles — API publique minimale et contrôlée
-- Le motif libre du baromètre est facultatif et reste privé (jamais exposé par les RPC). 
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
-- À exécuter dans Supabase SQL Editor après les migrations précédentes.

-- Les visiteurs ne peuvent écrire que les champs du formulaire.
revoke insert on table public.citizen_contributions from anon, authenticated;
grant insert (contribution_type, topic, response, message)
  on table public.citizen_contributions to anon, authenticated;

-- Agrégats publics : uniquement les réponses au baromètre approuvées.
create or replace function public.get_public_barometer_counts()
returns table(topic text, response text, total bigint)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select c.topic, c.response, count(*)::bigint
  from public.citizen_contributions c
  where c.contribution_type = 'barometer'
    and c.moderation_status = 'approved'
  group by c.topic, c.response
  order by c.topic, count(*) desc, c.response;
$$;

-- Idées publiques : uniquement les contributions explicitement approuvées.
create or replace function public.get_public_approved_ideas()
returns table(topic text, message text, created_at timestamptz)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select c.topic, c.message, c.created_at
  from public.citizen_contributions c
  where c.contribution_type = 'idea'
    and c.moderation_status = 'approved'
  order by c.created_at desc
  limit 50;
$$;

revoke all on function public.get_public_barometer_counts() from public;
revoke all on function public.get_public_approved_ideas() from public;
grant execute on function public.get_public_barometer_counts() to anon, authenticated;
grant execute on function public.get_public_approved_ideas() to anon, authenticated;

comment on function public.get_public_barometer_counts() is
  'Retourne uniquement les agrégats des réponses approuvées, sans texte libre.';
comment on function public.get_public_approved_ideas() is
  'Retourne uniquement les idées explicitement approuvées pour publication.';
