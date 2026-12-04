# Mise en service — Les Invisibles (à faire avec le responsable)

## État actuel
Ce dossier contient une base de code à installer. **Le service n'est pas encore déployé, relié au site ni activé.** Les formulaires publics restent en attente. Ne partagez pas le lien de déploiement tant que les tests ne sont pas terminés.

Le fichier `Code.gs` a été corrigé dans le dépôt : le POST de confirmation appelle maintenant le traitement de modération, les contrôles du jeton et du statut sont effectués sous verrou, les champs sont bornés/nettoyés et les sorties HTML sont échappées. Ces corrections sont enregistrées dans GitHub, mais elles ne sont pas encore copiées dans un projet Apps Script ni testées en conditions réelles. Toute modification du script impose ensuite de créer une nouvelle version du déploiement Apps Script.

## Ce que fait le script
- crée une feuille Google privée pour les demandes ;
- envoie un courriel de notification au compte Google propriétaire ;
- propose deux liens d'action à durée limitée (72 h), à usage unique ;
- enregistre ACCEPTER ou REFUSER dans la feuille ;
- une acceptation ne publie jamais automatiquement le texte sur le site.

## Installation lorsque vous êtes prêt
1. Connectez-vous au compte Google qui doit recevoir les demandes (idéalement le compte de campagne dédié).
2. Ouvrez https://script.google.com/home/start et créez un projet nommé **Les Invisibles — Réception privée**.
3. Remplacez le contenu de `Code.gs` par le contenu du fichier `Code.gs` de ce dossier.
4. Enregistrez, puis exécutez une seule fois la fonction `initialiser`. Google demandera les autorisations nécessaires. Vérifiez que la feuille créée est bien dans le compte attendu et que son partage est limité au responsable.
5. Déployez > Nouveau déploiement > Application web. Exécuter en tant que : **Moi**. Accès : **Tout le monde** (nécessaire pour recevoir les formulaires publics). Copiez l'URL /exec.
6. **Ne publiez pas encore cette URL.** Revenez avec elle : elle sera intégrée aux deux formulaires et nous ferons les tests d'envoi, d'anti-robot, d'expiration, d'action unique et de refus.
7. N'activez les formulaires qu'après ces tests et après ajout d'une notice de confidentialité adaptée.

## Important — limites et sécurité
- Le code ne contient aucun mot de passe ni jeton GitHub.
- Le lien d'action dans le courriel est un jeton secret temporaire : toute personne qui possède ce lien peut déclencher l'action pendant sa validité. Gardez les courriels privés et ne transférez pas ces liens.
- Cette première version n'intègre pas encore de limitation anti-spam robuste, CAPTCHA, chiffrement applicatif des contenus ni procédure de suppression automatique. Il faudra les ajouter / configurer avant une ouverture publique à grande échelle.
- Le script est une base de préparation, pas une certification de sécurité ni un avis juridique RGPD.
- Ne collectez que les données nécessaires. Définissez durée de conservation, information des personnes, contact pour exercer leurs droits et règles de publication avant ouverture.
