# Mise en place Supabase — Les Invisibles

## État
Le projet Supabase « LesInVisibles » est créé et signalé Healthy. Cette migration SQL prépare le stockage des contributions citoyennes.

## Installation
1. Ouvrir le projet Supabase.
2. Aller dans **SQL Editor** puis **New query**.
3. Copier-coller le contenu de `supabase/migrations/20261214000100_citizen_contributions.sql`.
4. Cliquer **Run**.
5. Vérifier dans **Table Editor** que `citizen_contributions` existe et que RLS est activé.

## Sécurité prévue
- Les visiteurs anonymes peuvent uniquement insérer une contribution en attente.
- Ils ne peuvent ni lire, ni modifier, ni supprimer les contributions.
- Les comptes authentifiés ne peuvent lire/modérer que si leur `app_metadata.role` vaut exactement `admin`.
- Ne jamais mettre la clé `service_role` dans le site public ou dans GitHub.
- La clé publique `anon/publishable` peut être utilisée côté navigateur uniquement avec RLS activé et testé.
- Ne pas collecter d'adresse e-mail, nom ou donnée sensible dans les formulaires publics.

## Important avant ouverture au public
Cette migration sécurise les permissions de base, mais ne fournit pas à elle seule une protection anti-spam/anti-bot, un quota par adresse IP, une politique de conservation ou un tableau d'administration. Il faudra ajouter une fonction serveur ou un service anti-abus avant de diffuser largement le formulaire. L'administration doit être configurée séparément en attribuant le rôle admin dans les métadonnées privées du compte via un canal d'administration sûr.

## Pas de pièces jointes
La première version ne crée pas de bucket de fichiers : les contributions sont du texte uniquement, ce qui réduit la surface d'exposition et évite de stocker des documents personnels.
