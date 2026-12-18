# Authentification et modération — Les Invisibles

## Architecture

Le site statique GitHub Pages utilise Supabase Auth et PostgreSQL :
- les visiteurs déposent uniquement des contributions en attente ;
- les administrateurs se connectent par e-mail/mot de passe via Supabase Auth ;
- l'interface `admin.html` vérifie `user.app_metadata.role === "admin"` ;
- PostgreSQL RLS vérifie également le rôle signé dans le JWT pour chaque lecture, modification ou suppression ;
- les visiteurs ne reçoivent que les résultats explicitement approuvés par deux fonctions RPC publiques.

Le dossier `backoffice/` contient un second prototype Google Apps Script indépendant. Il n'est pas relié à cette interface Supabase et reste non déployé tant que son guide de mise en service n'a pas été suivi.

## Déploiement Supabase

1. Vérifier que la migration initiale `20261214000100_citizen_contributions.sql` a été exécutée.
2. Exécuter ensuite `20261218000100_public_rpc_and_admin_hardening.sql` dans Supabase SQL Editor.
3. Vérifier que RLS est activé sur `public.citizen_contributions`.
4. Dans Authentication > Users, créer/inviter le compte administrateur nominativement autorisé.
5. Dans les métadonnées privées de cet utilisateur (`app_metadata`), définir exactement :
   `{"role":"admin"}`
   Ne jamais placer le rôle dans `user_metadata`, qui peut être modifié par l'utilisateur lui-même.
6. Configurer un mot de passe unique et robuste, puis activer MFA dans Supabase Auth si le projet et les méthodes choisies le permettent.
7. Publier le site avec `admin.html`. L'adresse est `https://<domaine-du-site>/admin.html`.
8. Tester avec un compte visiteur anonyme puis avec le compte administrateur : le visiteur doit échouer à lire/modifier/supprimer ; l'administrateur doit pouvoir modérer.

## Clés et jetons

- La clé `sb_publishable_...` dans `supabase-config.js` est une clé publique prévue pour le navigateur. Elle n'est pas un secret.
- Ne jamais publier une clé `service_role`, une clé secrète Supabase, un mot de passe administrateur ou un jeton d'accès privé.
- Supabase JS gère la session du navigateur, son stockage et le renouvellement des jetons. La page admin ne décode pas elle-même le JWT et ne fait pas confiance à un rôle fourni par un formulaire.
- Le contrôle d'accès réel est fait par RLS côté base de données. Le contrôle JavaScript sert uniquement à l'interface.
- Les RPC publiques sont SECURITY DEFINER avec un `search_path` fixé et ne retournent que les champs approuvés nécessaires au site public.

## Limites et tâches avant ouverture large

- Ajouter un mécanisme anti-abus côté serveur (limitation de débit et CAPTCHA/Turnstile validé côté serveur). Une validation HTML ou un honeypot seul ne suffit pas.
- Définir les durées de conservation, la suppression/purge, le contact responsable et les mentions RGPD avant toute collecte réelle.
- Ne pas recueillir de données sensibles dans les formulaires.
- Examiner les journaux Auth et activer les protections disponibles (MFA, détection de mots de passe compromis, restrictions de session) selon l'offre Supabase.
- Vérifier les règles CORS, les domaines autorisés et les URL de redirection dans Supabase Auth.
- Ne pas confondre le back-office Google Apps Script et l'administration Supabase : ce sont deux applications et deux mécanismes de jetons distincts.

## Tests de recette

- Visiteur anonyme : insertion d'une contribution avec statut pending autorisée.
- Visiteur anonyme : SELECT/UPDATE/DELETE sur la table refusés.
- Visiteur anonyme : RPC baromètre et idées approuvées ne renvoie que des données approuvées.
- Utilisateur connecté sans rôle admin : aucune lecture/modération, et interface refusée.
- Utilisateur avec `app_metadata.role=admin` : connexion, lecture des demandes en attente, approbation/refus.
- Après approbation : l'idée peut apparaître dans les résultats publics ; après refus elle ne doit pas apparaître.
- Déconnexion : la session est terminée et l'interface privée masquée.

Cette documentation décrit le code livré dans le dépôt. Elle ne prouve pas que les migrations ont été exécutées dans le projet Supabase ni que les réglages du tableau de bord sont déjà effectués.
