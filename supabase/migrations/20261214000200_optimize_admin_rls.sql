-- Les Invisibles — optimisation des politiques RLS administrateur
-- Corrige Auth RLS Initialization Plan : auth.jwt() est évalué une seule fois
-- par instruction grâce à la sous-requête scalaire.

drop policy if exists "Admins can read contributions"
  on public.citizen_contributions;
create policy "Admins can read contributions"
  on public.citizen_contributions
  for select
  to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can update contributions"
  on public.citizen_contributions;
create policy "Admins can update contributions"
  on public.citizen_contributions
  for update
  to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  with check (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can delete contributions"
  on public.citizen_contributions;
create policy "Admins can delete contributions"
  on public.citizen_contributions
  for delete
  to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');
