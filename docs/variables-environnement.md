# Variables d'environnement

Cette page liste les variables à connaître pour démarrer ou déployer ANDRIA.
Les fichiers `env.example` restent les modèles à copier :

- `api/env.example` pour l'API en développement ;
- `front/env.example` pour le front en développement ;
- `deployment/env.example` pour Infisical et les pipelines.

Ne placez pas de secret réel dans un fichier suivi par Git. Les variables
`VITE_*` sont visibles dans le navigateur et ne doivent jamais contenir de
secret.

## Développement local

La commande `npm run init` copie les deux fichiers d'exemple. Vous pouvez
démarrer le projet sans modifier leurs valeurs. En développement, elle propose
à chaque exécution de configurer le mailer tant que `MAILER_DISABLED=true`.
Dans ce mode, l'action « Envoyer une invitation » active directement les comptes
inactifs avec le mot de passe de développement, sans envoyer d'email.
`DEV_TEMPORARY_USER_PASSWORD` est facultative. Si elle est absente, vide ou vaut `false`,
`npm run init` demande le mot de passe en affichant `Abcdef@123456` comme valeur
proposée, sans masquer la saisie. Sans valeur personnalisée, ce mot de passe
reste la valeur utilisée pour les comptes locaux.

### API : variables nécessaires

Fichier : `api/.env`

| Variable                            | Valeur locale                                              | Rôle                                         |
| ----------------------------------- | ---------------------------------------------------------- | -------------------------------------------- |
| `POSTGRES_USER`                     | `postgres`                                                 | Compte PostgreSQL utilisé pour générer l'URL. |
| `POSTGRES_PASSWORD`                 | `postgres`                                                 | Mot de passe PostgreSQL utilisé pour générer l'URL. |
| `MONGO_ADMIN_USERNAME`              | `root`                                                     | Compte MongoDB utilisé pour générer l'URL.   |
| `MONGO_ADMIN_PASSWORD`              | `root`                                                     | Mot de passe MongoDB utilisé pour générer l'URL. |
| `SECRET`                            | une valeur locale longue                                   | Signe les sessions.                          |
| `REGISTER_SECRET`                   | une autre valeur locale longue                             | Signe les liens de création de compte.       |
| `ROOT_ACTIVATION_TOKEN_TTL_MINUTES` | `30`                                                       | Durée des clés root générées sur le serveur, en minutes. |
| `ROOT_ACTIVATION_EMAIL_TOKEN_TTL_HOURS` | `24`                                                    | Durée des liens d'activation root envoyés par email, en heures. |
| `ENVIRONMENT`                       | `development`                                              | Active le comportement de développement.     |
| `PORT`                              | `3000`                                                     | Port de l'API.                               |

`NODE_ENV` n'a pas besoin d'être ajouté au fichier. Les commandes npm le
définissent pour le développement, les tests et la production.

L'API calcule `DATABASE_URL` et `MONGO_LOCAL_URL` en mémoire. Par défaut, elle
utilise PostgreSQL sur `localhost:5500`, MongoDB sur `localhost:27000` et la
base `lxp`. L'API accepte encore les anciennes URL explicites pour
compatibilité. Vous pouvez les retirer de `api/.env`.

### Bases Docker locales

Ces variables configurent les conteneurs lancés par `npm run init` et
`npm run services:up`. Ils utilisent les fichiers Compose de déploiement
(`deployment/compose.yml` et `ai.compose.yml`) et la surcouche
`deployment/local.compose.yml`, qui publie les ports sur `127.0.0.1` :
PostgreSQL `5500`, pgvector `5501`, MongoDB `27000`, service IA `8000`. Le
projet Compose s'appelle `lxp-local`. Docker Compose utilise les valeurs du
tableau si une variable manque.

| Variable                   | Valeur par défaut | Rôle                              |
| -------------------------- | ----------------- | --------------------------------- |
| `POSTGRES_USER`            | `postgres`        | Compte PostgreSQL du LXP.         |
| `POSTGRES_PASSWORD`        | `postgres`        | Mot de passe PostgreSQL du LXP.   |
| `POSTGRES_DB`              | `lxp`             | Nom de la base PostgreSQL du LXP. |
| `MONGO_ADMIN_USERNAME`     | `root`            | Compte administrateur MongoDB.    |
| `MONGO_ADMIN_PASSWORD`     | `root`            | Mot de passe MongoDB.             |
| `MONGO_DATABASE`           | `lxp`             | Nom de la base MongoDB.           |
| `ANDRIA_POSTGRES_USER`     | `andria`          | Compte de la base IA.             |
| `ANDRIA_POSTGRES_PASSWORD` | `andria`          | Mot de passe de la base IA.       |
| `ANDRIA_POSTGRES_DB`       | `lxp_ai`          | Nom de la base IA.                |

Si vous changez un identifiant, l'API recalcule l'URL de connexion au prochain
démarrage.

### Front

Fichier : `front/.env`

| Variable                | Valeur locale            | Rôle                                         |
| ----------------------- | ------------------------ | -------------------------------------------- |
| `VITE_API_BASE_URL`     | `http://localhost:3000/` | Adresse de l'API.                            |
| `VITE_CSV_DOWNLOAD_URL` | `http://localhost:3000`  | Adresse utilisée pour les exports CSV.       |
| `VITE_ENVIRONMENT`      | `development`            | Nom de l'environnement affiché par le front. |

Vite lit ces variables au démarrage. Relancez `npm run dev` après une
modification.

### Fonctions facultatives en développement

Ces variables peuvent rester vides si vous n'utilisez pas la fonction
associée.

| Variable                 | Rôle                                                                         |
| ------------------------ | ---------------------------------------------------------------------------- |
| `FRONT_URL`              | Adresse utilisée dans les liens envoyés par courriel.                        |
| `MAILER_EMAIL`           | Compte de connexion au serveur SMTP.                                         |
| `MAILER_PASSWORD`        | Mot de passe du compte SMTP.                                                 |
| `DEV_TEMPORARY_USER_PASSWORD` | Mot de passe des comptes locaux lorsque le mailer est désactivé.       |
| `MAILER_SMTP`            | Nom du serveur SMTP.                                                         |
| `MAILER_DEV_RECIPIENT`   | Destinataire de redirection des messages en développement.                   |
| `MAILER_SMTP_PORT`       | Port du serveur SMTP.                                                        |
| `MAILER_FROM`            | Nom et adresse de l'expéditeur.                                              |
| `UNSPLASH_ACCESS_KEY`    | Clé utilisée pour les images de connexion.                                   |
| `DOCKER_IA_API_BASE_URL` | Adresse du service IA, en général `http://localhost:8000`.                   |
| `DOCKER_IA_AUTH_SECRET`  | Secret partagé avec `SECRET_KEY` dans ANDRIA-IA.                             |
| `DISABLE_AI_FEATURES`    | `true` coupe les fonctions IA. La valeur par défaut est `false`.             |
| `DEMO_MODE`              | `true` active le mode de démonstration. La valeur par défaut est `false`.    |
| `DEMO_URL`               | Adresse de l'instance de démonstration annoncée aux utilisateurs.            |
| `DEMO_EXIT_URL`          | Adresse ouverte quand un visiteur quitte la démonstration.                   |
| `ALTCHA_HMAC_KEY`        | Signe le contrôle anti-robot. L'API utilise `SECRET` si cette valeur manque. |
| `DEMO_ADMIN_EMAIL` | Compte administrateur utilisé par la démonstration.                        |
| `DEMO_TEACHER_EMAIL`       | Compte équipe pédagogique utilisé par la démonstration.                      |
| `DEMO_STUDENT_EMAIL`     | Compte apprenant utilisé par la démonstration.                               |

`DEMO_ADMIN_EMAIL`, `DEMO_TEACHER_EMAIL` et `DEMO_STUDENT_EMAIL` deviennent obligatoires quand
`DEMO_MODE=true`.

### Infisical (facultatif)

Par défaut, les variables viennent de `api/.env`. Les membres de l'équipe
peuvent les lire dans Infisical à la place, dans l'environnement `local` (distinct de `dev`, réservé à l'instance de développement partagée, et de `prod`). Le choix est proposé au premier
`npm run init` et enregistré dans `infisical.local.env` (ignoré par Git) :

| Variable               | Défaut                      | Rôle                                  |
| ---------------------- | --------------------------- | ------------------------------------- |
| `INFISICAL_PROJECT_ID` | à saisir                    | Identifiant du projet Infisical.      |
| `INFISICAL_DOMAIN`     | `https://eu.infisical.com`  | Instance Infisical (région EU).       |
| `INFISICAL_ENVIRONMENT`| `local`                     | Environnement lu (`local`, `dev` ou `prod`). |
| `INFISICAL_SECRET_PATHS`| `/runtime /mailer`         | Dossiers lus, dans l'ordre ; le dernier l'emporte en cas de doublon. |

La CLI Infisical s'exécute dans le conteneur officiel `infisical/cli` (version
épinglée dans `init-scripts/infisical.sh`).

En local, connectez-vous avec votre compte personnel. `npm run infisical:login`
(et `npm run init`, si besoin) propose :

1. **Navigateur** (par défaut) : e-mail, Google ou SSO. La CLI affiche une adresse
   à ouvrir ; si le navigateur ne peut pas la joindre, collez dans le terminal le
   jeton qu'il affiche.
2. **Terminal** : e-mail et mot de passe.

La session reste dans le volume Docker `lxp-infisical` jusqu'à son expiration.
Elle donne les droits de votre compte à quiconque peut utiliser Docker sur le
poste : `docker volume rm lxp-infisical` l'efface. Les pipelines continuent
d'utiliser leur Machine Identity.

- `npm run dev`, `npm run demo:seed`, `npm run generate-activation-key`,
  `npm run services:up`, `npm run dump` et `npm run notify-triggers --prefix api`
  chargent les secrets à la volée. Ils restent en mémoire et ne sont écrits dans
  aucun fichier.
- Si les secrets sont illisibles (session expirée, par exemple), ces commandes
  et `npm run init` proposent dans un terminal interactif de se reconnecter ou
  d'utiliser `api/.env`. Le repli vaut pour la commande en cours seulement ; si
  `api/.env` n'existe pas, seul `npm run init` le propose et crée le fichier.
  Sans terminal interactif, la commande échoue.
- Les valeurs d'Infisical priment sur `api/.env`. Pour revenir au mode sans
  Infisical, supprimez `infisical.local.env` puis relancez `npm run init`.

## ANDRIA-IA en développement

Le service IA est téléchargé depuis Docker Hub (`studiostep/lxp-ai`) par le
Compose local. Il démarre quand `DISABLE_AI_FEATURES` n'est pas `true` et que
les deux clés Mistral sont définies (dans `api/.env` ou dans Infisical). Les
valeurs liées aux bases, à `SECRET_KEY` et aux chemins sont calculées par le
Compose ; `SECRET_KEY` prend la valeur de `DOCKER_IA_AUTH_SECRET`. En
déploiement, `DOCKER_IA_API_BASE_URL` vaut toujours `http://ai:8000` : le
Compose la fixe, ne la saisissez pas. Seules ces variables sont à renseigner :

| Variable                  | Obligatoire | Valeur ou rôle                                            |
| ------------------------- | ----------- | --------------------------------------------------------- |
| `MISTRAL_STUDENT_API_KEY` | oui         | Clé Mistral pour les fonctions apprenant.                 |
| `MISTRAL_CONTENT_API_KEY` | oui         | Clé Mistral pour la création de contenu.                  |
| `MISTRAL_MODEL`           | non         | `mistral-small-latest`                                    |
| `DB_INGEST_MIN_WORDS`     | non         | Nombre minimal de mots à indexer. Valeur courante : `20`. |
| `LXP_AI_IMAGE`            | non         | Image du service IA, `studiostep/lxp-ai` par défaut.      |
| `LXP_AI_IMAGE_TAG`        | non         | Tag de l'image, `latest` par défaut.                      |

Si vous utilisez Infisical, les clés Mistral de développement se trouvent dans
le dossier `/runtime` de l'environnement `local`. Le guide
[Développement avec ANDRIA-IA](developpement-ia.md) donne les commandes de
démarrage et de contrôle.

### Références entre secrets Infisical

Une valeur qui doit rester identique à une autre se saisit une seule fois, puis
se référence : `${<environnement>.<dossier>.<CLE>}`. La CLI développe les
références (`--expand`, actif par défaut). Exemple pour l'environnement `local`,
qui réutilise les clés Mistral et le SMTP de `dev` :

```text
MISTRAL_STUDENT_API_KEY=${dev.runtime.MISTRAL_STUDENT_API_KEY}
MISTRAL_CONTENT_API_KEY=${dev.runtime.MISTRAL_CONTENT_API_KEY}
MAILER_PASSWORD=${dev.mailer.MAILER_PASSWORD}
```

Le déploiement échoue si une référence n'est pas résolue. Réservez-les aux
valeurs identiques par nature ; les secrets de `local`, `dev` et `prod` restent
distincts.

## Déploiement

Le script `deployment/deploy.sh` lit ses variables depuis le processus. Les
pipelines les chargent depuis Infisical et ajoutent les valeurs liées au job.
Aucun fichier `.env` ne doit être présent à la racine du dépôt pendant un
déploiement.

Le front de production utilise `front/.env.production`. Ses trois variables
`VITE_*` valent `/`, `/` et `production`. Le build les place dans les fichiers
du front. Elles ne viennent pas d'Infisical.

### Variables de configuration des instances

Ces variables vont dans le dossier `runtime` de la cible, sauf indication dans
la colonne « Source ». Elles sont obligatoires en production normale, à
l'exception de `MAILER_DEV_RECIPIENT`, qui ne sert qu'en développement. En mode
démonstration, le wrapper omet le dossier `mailer` et les variables `MAILER_*`.

| Variable                            | Source    | Rôle                                                                                         |
| ----------------------------------- | --------- | -------------------------------------------------------------------------------------------- |
| `DEMO_MODE`                         | `runtime` | `false` pour une instance normale, `true` pour la démonstration. La valeur doit être écrite. |
| `PORT`                              | `runtime` | Port interne de l'API, en général `3000`.                                                    |
| `ENVIRONMENT`                       | `runtime` | `production`.                                                                                |
| `FRONT_URL`                         | `runtime` | Adresse publique avec `https://` et un `/` final.                                            |
| `REGISTER_SECRET`                   | `runtime` | Secret long pour les liens de création de compte.                                            |
| `ROOT_ACTIVATION_TOKEN_TTL_MINUTES` | `runtime` | Durée des clés root générées sur le serveur, en minutes (`30` par défaut).                    |
| `ROOT_ACTIVATION_EMAIL_TOKEN_TTL_HOURS` | `runtime` | Durée des liens d'activation root envoyés par email, en heures (`24` par défaut).         |
| `SECRET`                            | `runtime` | Secret long et différent pour les sessions.                                                  |
| `POSTGRES_USER`                     | `runtime` | Compte PostgreSQL du LXP.                                                                    |
| `POSTGRES_PASSWORD`                 | `runtime` | Mot de passe PostgreSQL du LXP.                                                              |
| `MONGO_ADMIN_USERNAME`              | `runtime` | Compte administrateur MongoDB.                                                               |
| `MONGO_ADMIN_PASSWORD`              | `runtime` | Mot de passe MongoDB.                                                                        |
| `MAILER_EMAIL`                      | `mailer`  | Compte de connexion SMTP.                                                                    |
| `MAILER_PASSWORD`                   | `mailer`  | Mot de passe SMTP.                                                                           |
| `MAILER_SMTP`                       | `mailer`  | Nom du serveur SMTP.                                                                         |
| `MAILER_DEV_RECIPIENT`              | `mailer`  | Facultatif en production. Destinataire de redirection des messages en développement.         |
| `MAILER_SMTP_PORT`                  | `mailer`  | Port SMTP.                                                                                   |
| `MAILER_FROM`                       | `mailer`  | Nom et adresse de l'expéditeur.                                                              |
| `UNSPLASH_ACCESS_KEY`               | `runtime` | Clé Unsplash. L'API l'exige en production.                                                   |
| `LXP_IMAGE`                         | pipeline  | Nom de l'image du LXP.                                                                       |
| `LXP_IMAGE_TAG`                     | pipeline  | Tag de l'image du LXP. Utilisez un tag fixe pour pouvoir revenir en arrière.                 |
| `LXP_DEPLOYMENT_NAME`               | pipeline  | Nom stable de la stack, des conteneurs et des volumes.                                       |

`POSTGRES_DB` et `MONGO_DATABASE` sont facultatives et valent `lxp` par
défaut. Le pipeline génère et encode `DATABASE_URL` et `MONGO_LOCAL_URL` ; ne
les ajoutez pas dans Infisical.

### Variables requises avec l'IA

Le script déploie la couche IA quand `DEMO_MODE=false`. Il exige alors toutes
les variables de ce tableau, même si `DISABLE_AI_FEATURES=true`.

| Variable                   | Rôle                                                                                |
| -------------------------- | ----------------------------------------------------------------------------------- |
| `ANDRIA_POSTGRES_USER`     | Compte PostgreSQL du service IA.                                                    |
| `ANDRIA_POSTGRES_PASSWORD` | Mot de passe PostgreSQL du service IA.                                              |
| `DOCKER_IA_AUTH_SECRET`    | Secret partagé avec le service IA, qui le reçoit sous le nom `SECRET_KEY`.          |
| `MISTRAL_STUDENT_API_KEY`  | Clé Mistral pour les fonctions apprenant.                                           |
| `MISTRAL_CONTENT_API_KEY`  | Clé Mistral pour la création de contenu.                                            |
| `LXP_PUBLIC_BASE`          | Adresse publique du LXP, sans `/` final.                                            |
| `LXP_AI_IMAGE`             | Nom de l'image ANDRIA-IA, fourni par le pipeline.                                   |
| `LXP_AI_IMAGE_TAG`         | Tag de l'image ANDRIA-IA, fourni par le pipeline.                                   |

`ANDRIA_POSTGRES_DB` est facultative et vaut `lxp_ai` par défaut. Le pipeline
calcule `ANDRIA_AI_DB_URL` avec ces identifiants et fournit `LXP_DB_URL` à
partir du compte PostgreSQL du LXP. Pour conserver un accès en lecture seule,
définissez la paire facultative `LXP_DB_USER` et `LXP_DB_PASSWORD` ; l'URL est
alors calculée avec ce compte.

Réglages facultatifs de la couche IA et des clés root (le Compose porte ces
valeurs par défaut : ne les enregistrez que pour les modifier) :

| Variable                   | Valeur par défaut      |
| -------------------------- | ---------------------- |
| `MISTRAL_MODEL`            | `mistral-small-latest` |
| `QUIZ_TEMPERATURE`         | `0.5`                  |
| `QUIZ_MAX_TOKENS`          | `1200`                 |
| `QUIZ_MAX_ATTEMPTS`        | `3`                    |
| `QUIZ_PARALLEL_SLOTS`      | `3`                    |
| `QUIZ_MIN_PROMPT_LEN`      | `12`                   |
| `QUIZ_MIN_EXPLANATION_LEN` | `10`                   |
| `DB_INGEST_MIN_WORDS`      | `20`                   |
| `DISABLE_AI_FEATURES`      | `false`                |

### Variables du mode démonstration

Définissez `DEMO_MODE=true`. Le déploiement ignore alors toutes les variables
IA et `MAILER_*`, ne consulte pas le dossier Infisical `mailer`, et demande ces
trois comptes :

| Variable             | Obligatoire | Rôle                                                            |
| -------------------- | ----------- | --------------------------------------------------------------- |
| `DEMO_ADMIN_EMAIL` | oui   | Compte administrateur ouvert aux visiteurs.                     |
| `DEMO_TEACHER_EMAIL`   | oui         | Compte équipe pédagogique ouvert aux visiteurs.                 |
| `DEMO_STUDENT_EMAIL` | oui         | Compte apprenant ouvert aux visiteurs.                          |
| `DEMO_EXIT_URL`      | non         | Adresse ouverte à la sortie de la démonstration.                |
| `ALTCHA_HMAC_KEY`    | non         | Clé du contrôle anti-robot. `SECRET` sert de valeur de secours. |

`DEMO_URL` se renseigne sur les autres instances pour afficher un lien vers la
démonstration.

### Variables liées à la cible

| Variable               | Obligatoire     | Rôle                                                                                                   |
| ---------------------- | --------------- | ------------------------------------------------------------------------------------------------------ |
| `DEPLOY_MODE`          | non             | `caddy` par défaut, ou `direct`. Le pipeline la définit.                                               |
| `DEPLOY_PATH`          | non             | Dossier des données sur le serveur. Par défaut : dossier personnel du compte suivi du nom de la stack. |
| `APP_HOST`             | en mode `caddy` | Domaine sans protocole ni chemin.                                                                      |
| `COMPOSE_WAIT_TIMEOUT` | non             | Délai maximal de démarrage, `240` secondes par défaut.                                                 |
| `DEPLOY_PRUNE`         | non             | `true` supprime les images Docker inutilisées après le déploiement.                                    |
| `CADDY_NETWORK`        | non             | Réseau Docker du proxy, `caddy` par défaut.                                                            |

### Accès au registre et au serveur

| Variable                 | Obligatoire              | Dossier Infisical                         | Rôle                       |
| ------------------------ | ------------------------ | ----------------------------------------- | -------------------------- |
| `REGISTRY_USER`          | si le registre est privé | dev:`/ci`, production:`/<instance>/ci`    | Compte du registre Docker. |
| `REGISTRY_TOKEN`         | si le registre est privé | même dossier                              | Jeton du registre Docker.  |
| `REGISTRY_URL`           | non                      | même dossier                              | Registre alternatif, par exemple `ghcr.io`; vide pour Docker Hub. |
| `DEPLOY_SSH_HOST`        | pour un serveur distant  | `dev:/runtime`, production:`<préfixe>/ci` | Nom ou adresse du serveur. |
| `DEPLOY_SSH_USER`        | avec `DEPLOY_SSH_HOST`   | même dossier                              | Compte SSH.                |
| `DEPLOY_SSH_PORT`        | non                      | même dossier                              | Port SSH, `22` par défaut. |
| `DEPLOY_SSH_PRIVATE_KEY` | avec `DEPLOY_SSH_HOST`   | même dossier                              | Clé privée complète.       |

`DEPLOY_SSH_KEY_FILE` remplace `DEPLOY_SSH_PRIVATE_KEY` quand un agent écrit la
clé dans un fichier temporaire. Ne placez pas `DEPLOY_SSH_KEY_FILE` dans
Infisical : le chemin change à chaque exécution.

Sans `DEPLOY_SSH_HOST`, les scripts utilisent le Docker local.

### Variables Infisical des pipelines

Jenkins demande les valeurs suivantes :

| Variable ou paramètre                    | Rôle                                                                       |
| ---------------------------------------- | -------------------------------------------------------------------------- |
| `INFISICAL_UNIVERSAL_AUTH_CLIENT_ID`     | Identifiant de la Machine Identity, fourni par le credential Jenkins.      |
| `INFISICAL_UNIVERSAL_AUTH_CLIENT_SECRET` | Secret de la Machine Identity, fourni par le credential Jenkins.           |
| `INFISICAL_PROJECT_ID`                   | Identifiant du projet LXP.                                                 |
| `INFISICAL_ENVIRONMENT`                  | `dev`, `pre-prod` (Caddy) ou `prod`.                                       |
| `INFISICAL_PATH_PREFIX`                  | Instance hors développement au premier niveau, par exemple `/client-a`.    |
| `INFISICAL_DOMAIN`                       | `https://eu.infisical.com` par défaut.                                     |
| `INFISICAL_CREDENTIAL_ID`                | Nom du credential Jenkins. La valeur proposée est `INFISICAL_CREDENTIALS`. |
| `ROOT_ACCOUNT_EMAIL`                     | Optionnel. Adresse qui reçoit un nouveau lien root après chaque déploiement. |

GitHub Actions demande trois variables dans l'environnement GitHub
`development` :

| Variable GitHub          | Rôle                                                                                           |
| ------------------------ | ---------------------------------------------------------------------------------------------- |
| `INFISICAL_IDENTITY_ID`  | Identité OIDC autorisée à lire les secrets.                                                    |
| `INFISICAL_PROJECT_SLUG` | Nom du projet Infisical.                                                                       |
| `APP_HOST`               | Domaine du LXP de développement. Le workflow utilise `lxp.dev.step.eco` si la variable manque. |
| `LXP_IMAGE`              | Facultatif. Nom complet de l'image LXP si elle n'est pas sur Docker Hub.                        |
| `LXP_AI_IMAGE`           | Facultatif. Nom complet de l'image IA si elle n'est pas sur Docker Hub.                         |

### Répartition dans Infisical

| Cible         | Dossiers lus                                                                          |
| ------------- | ------------------------------------------------------------------------------------- |
| Développement | `/ci`, `/runtime`, `/mailer` et `/backup`                                             |
| Production    | `/<instance>/ci`, `/<instance>/runtime`, `/<instance>/mailer` et `/<instance>/backup` |

- le dossier `ci` contient `REGISTRY_USER`, `REGISTRY_TOKEN`, éventuellement
  `REGISTRY_URL`, et l'accès SSH de l'instance en production ;
- `runtime` contient la configuration de l'application ;
- `mailer` contient les six variables `MAILER_*` de la cible ;
- `backup` contient les variables de sauvegarde.

Il n'existe plus de `/ci` global en production. Chaque instance est placée
directement à la racine : `/client-a`, et non `/instances/client-a`.

Les variables calculées par un pipeline utilisent le préfixe `PIPELINE_`. Ne
les ajoutez pas dans Infisical. Les scripts les remettent sous leur nom normal
avant le déploiement.

`INFISICAL_SECRET_PATHS` sert aux scripts Jenkins pour choisir les dossiers à
charger. Les jobs du dépôt la définissent. Vous n'avez pas besoin de l'ajouter
dans Infisical.

Les autres noms créés par les scripts, comme `AI_ENABLED`, `COMPOSE_FILES`,
`DOCKER_CONFIG` ou `INFISICAL_TOKEN`, sont des variables internes. Vous ne
devez pas les configurer.

## Sauvegarde et restauration

Les trois destinations sont désactivées par défaut.

| Variable                            | Obligatoire            | Rôle                                                                         |
| ----------------------------------- | ---------------------- | ---------------------------------------------------------------------------- |
| `BACKUP_LOCAL_ENABLED`              | non                    | Active une copie sur le disque du serveur. La valeur par défaut est `false`. |
| `BACKUP_LOCAL_REPOSITORY`           | copie locale active    | Dossier Restic situé hors de `DEPLOY_PATH`.                                  |
| `BACKUP_EXTERNAL_VOLUME_ENABLED`    | non                    | Active une copie sur un autre volume. La valeur par défaut est `false`.      |
| `BACKUP_EXTERNAL_VOLUME_REPOSITORY` | volume externe actif   | Dossier Restic sur un autre système de fichiers.                             |
| `BACKUP_S3_ENABLED`                 | non                    | Active une copie S3. La valeur par défaut est `false`.                       |
| `BACKUP_S3_REPOSITORY`              | S3 actif               | URL Restic du dépôt S3.                                                      |
| `BACKUP_S3_ACCESS_KEY`              | S3 actif               | Clé d'accès S3.                                                              |
| `BACKUP_S3_SECRET_KEY`              | S3 actif               | Clé secrète S3.                                                              |
| `BACKUP_S3_REGION`                  | non                    | Région S3. La valeur par défaut du script est `us-east-1`.                   |
| `BACKUP_RESTIC_PASSWORD`            | une destination active | Mot de passe de chiffrement Restic.                                          |

Variables utilisées lors d'une commande manuelle :

| Variable                     | Rôle                                                                                             |
| ---------------------------- | ------------------------------------------------------------------------------------------------ |
| `BACKUP_REASON`              | `scheduled`, `pre-deploy`, `post-deploy` ou `manual`.                                            |
| `BACKUP_ALLOW_UNINITIALIZED` | Autorise l'absence de bases avant le premier déploiement.                                        |
| `BACKUP_REQUIRE_ENABLED`     | Fait échouer la commande si aucune destination n'est active.                                     |
| `RESTORE_SOURCE`             | `local`, `external-volume` ou `s3`.                                                              |
| `RESTORE_SNAPSHOT`           | `latest` pour un contrôle, ou l'identifiant Restic pour une restauration.                        |
| `RESTORE_CONFIRM`            | Nom exact de la stack. Obligatoire pour remplacer les données.                                   |
| `BACKUP_CRON`                | Fréquence du job Jenkins au format cron. La valeur par défaut est `H H/6 * * *`.                 |
| `OPERATION`                  | Action du job Jenkins de sauvegarde : `backup`, `list-backup`, `verify-backup` ou `stop-backup`. |

Les variables `BACKUP_RESTIC_IMAGE`, `BACKUP_HELPER_IMAGE`,
`BACKUP_POSTGRES_IMAGE`, `BACKUP_PGVECTOR_IMAGE` et `BACKUP_MONGO_IMAGE` servent
seulement à remplacer les images des outils. Gardez leurs valeurs par défaut hors des tests.

L'ancienne variable `BACKUP_ENABLED` n'est plus utilisée. Retirez-la
d'Infisical. Les scripts arrêtent l'opération s'ils la trouvent.

Le guide [Sauvegarder et restaurer](sauvegardes.md) décrit les commandes.
