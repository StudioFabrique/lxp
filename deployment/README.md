# Déployer ANDRIA

Les pipelines construisent les images, lisent les secrets dans Infisical et
pilotent Docker sur le serveur cible. Le serveur conserve seulement les bases,
les fichiers envoyés par les utilisateurs et les journaux.

Consultez la [liste des variables](../docs/variables-environnement.md#déploiement)
avant de préparer une nouvelle instance.

## Choisir le mode de déploiement

| Mode                  | Fichier                            | Usage                                                       |
| --------------------- | ---------------------------------- | ----------------------------------------------------------- |
| `caddy`               | `deployment/caddy/Jenkinsfile`     | Le serveur utilise un proxy Caddy partagé.                  |
| `direct`              | `deployment/direct/Jenkinsfile`    | Le LXP publie lui-même le port 80 du serveur.               |
| développement partagé | `.github/workflows/deploy-dev.yml` | Une fusion dans `beta` déploie l'instance de développement. |

Le mode `caddy` demande un réseau Docker externe nommé `caddy` par défaut. Le
mode `direct` ne demande pas de proxy.

Les fichiers `compose.yml`, `ai.compose.yml` et `observability.compose.yml` de
`deployment/` forment le socle commun, qui ne publie aucun port. Chaque mode
ajoute une surcouche qui expose `app` :

- `direct/publish.compose.yml` publie le port 80 de l'hôte ;
- `caddy/compose.yml` et `caddy/ai.compose.yml` ajoutent réseau et labels du
  proxy, un `backend` interne et le réseau de sortie de l'IA.

Les surcouches se chargent après les fichiers qu'elles complètent :

```bash
# direct
docker compose -f compose.yml -f ai.compose.yml -f direct/publish.compose.yml up -d
# caddy
docker compose -f compose.yml -f ai.compose.yml \
  -f caddy/compose.yml -f caddy/ai.compose.yml up -d
```

Une modification d'un service (variable, volume, healthcheck) se fait donc une
seule fois, dans `deployment/`.

## Services déployés

Le fichier `compose.yml` démarre :

- l'application `app` ;
- PostgreSQL `db-pg` ;
- MongoDB `db-mongo`.

Le fichier `ai.compose.yml` ajoute le service `ai`, sa base `db-ai`, le cache
des modèles et `dropout-worker`. Ce dernier reprend l'analyse hebdomadaire du
décrochage et les récapitulatifs mensuels après un arrêt, sans charger le
processus HTTP. Les pipelines chargent ce second fichier quand
`DEMO_MODE=false`.

Une instance de démonstration utilise seulement `compose.yml`. Elle ne démarre
pas le service IA.

### Modèles de prédiction

Les modèles sont livrés dans l'image IA, mais le montage de
`${DEPLOY_PATH}/data` sur `/app/data` les masque. Avant chaque démarrage de
`ai`, le service ponctuel `ai-models-init` les copie dans ce dossier si
`indicators/models/target_outcome/latest.joblib` est absent.

Un modèle présent n'est jamais remplacé : publier un nouveau modèle dans l'image
ne met donc pas à jour une instance existante. Pour reprendre celui de l'image,
mettez de côté `${DEPLOY_PATH}/data/indicators/models`, puis relancez le
déploiement (en local, `npm run services:up`).


Hors démonstration, `follow-up-mail-worker` envoie aux apprenants le formulaire de suivi de leur
parcours, une fois celui-ci terminé et le délai choisi écoulé. Il passe toutes les cinq minutes,
reprend les envois en échec et exige les mêmes variables `MAILER_*` que l'application.

Le même service envoie les messages saisis dans le centre des notifications. Il consulte leur file
toutes les quinze secondes et reprend aussi les envois en échec.

## Mots de passe des bases

PostgreSQL et MongoDB n'appliquent leurs mots de passe qu'à la création du
volume. Avant le démarrage de l'application, `deploy.sh` exécute donc
`database-passwords.sh` : il réalise un `ALTER ROLE ... PASSWORD` sur `db-pg` et
`db-ai`, et un `changeUserPassword` sur MongoDB, pour que la base suive la valeur
courante d'Infisical. Une rotation se fait ainsi dans Infisical seul, puis un
déploiement.

- Seul le mot de passe est aligné, pas le nom du compte ni de la base
  (`POSTGRES_USER`, `POSTGRES_DB`, etc.) : les changer demande une migration.
- PostgreSQL se corrige sans connaître l'ancien mot de passe.
- MongoDB exige d'être authentifié. Si l'ancien mot de passe est refusé, le
  déploiement s'arrête avec un message ; relancez-le avec l'ancienne valeur dans
  `MONGO_ADMIN_PASSWORD_PREVIOUS` (variable du job, pas d'Infisical).
- Aucun mot de passe ne passe dans les arguments d'une commande de l'hôte.
- Le Compose local fait la même chose à chaque `npm run services:up`.

## Observabilité (optionnelle)

`observability.compose.yml`, commun aux deux modes, se superpose aux autres fichiers. Le
pipeline le charge quand `OBSERVABILITY_ENABLED=true`, et jamais en mode
démonstration (`DEMO_MODE=true` le désactive).

```bash
docker compose -f compose.yml -f ai.compose.yml -f observability.compose.yml up -d
```

- **VictoriaLogs + Vector** : Vector lit `${DEPLOY_PATH}/logs` en lecture seule
  (aucun accès au socket Docker) et alimente VictoriaLogs, avec 30 jours de
  rétention. VictoriaLogs n'a ni port publié ni label de proxy : seule l'API le
  joint, par le réseau interne `observability`.
- **Accès** : `https://<instance>/v1/observability/select/vmui/`, réservé au
  compte root (rang 0) via `checkPermissions` et `checkRoleRank([0])`. Lecture
  seule, limitée à `/select/`. La route répond 404 sans `OBSERVABILITY_URL`.
  Exemples de requêtes LogsQL :
  - connexions : `event:"auth.login"` ;
  - actions d'un utilisateur : `user:~"^42-"` ;
  - erreurs : `level:error`.

## Préparer un serveur

Le serveur doit fournir :

- Docker avec le module Compose ;
- un compte SSH autorisé à utiliser Docker ;
- `rsync` ;
- le réseau Caddy pour un déploiement en mode `caddy` ;
- assez d'espace pour les bases, les fichiers et les images Docker.

Le pipeline crée ces dossiers sous `DEPLOY_PATH` :

```text
DEPLOY_PATH/
├── data/
├── logs/
└── uploads/
```

Le pipeline ne copie aucun secret, fichier Compose ou script sur le serveur.
Il utilise Docker à distance avec SSH.

## Préparer Infisical

### Instance de développement

Le workflow GitHub Actions lit :

```text
/ci       accès au registre Docker
/runtime  application et accès SSH
/mailer   accès SMTP (hors démonstration)
/backup   sauvegardes
```

Il utilise toujours l'environnement Infisical `dev`.

### Instance de production

Un job Jenkins lit :

```text
/<instance>/ci         accès au registre et accès SSH de la cible
/<instance>/runtime    application
/<instance>/mailer     accès SMTP de la cible (hors démonstration)
/<instance>/backup     sauvegardes
```

Le préfixe place obligatoirement l'instance au premier niveau :

- `/client-a` pour une instance cliente ;
- `/demo` pour la démonstration.

Chaque cible doit avoir ses propres dossiers `ci`, `runtime` et `backup`. Les
instances normales ont aussi un dossier `mailer`, inutile sur une cible où
`DEMO_MODE=true`. Chaque instance conserve `REGISTRY_USER`, `REGISTRY_TOKEN` et
`REGISTRY_URL`, si elle l'utilise, dans son dossier `ci`.
Le dossier `mailer` contient les variables `MAILER_*` propres à l'instance.

Pour migrer une configuration existante :

1. déplacez `/instances/<slug>` vers `/<slug>` ;
2. copiez `REGISTRY_USER`, `REGISTRY_TOKEN` et, si nécessaire, `REGISTRY_URL`
   dans `/<slug>/ci` pour chaque instance, puis supprimez le `/ci` global ;
3. remplacez le paramètre Jenkins `/instances/<slug>` par `/<slug>` ;
4. pour chaque instance normale, copiez les variables `MAILER_*` dans
   `/<slug>/mailer`, puis supprimez le dossier `/mailer` global une fois toutes
   les instances migrées ;
5. retirez les quatre variables d'URL de base de données du dossier `runtime`.

Le fichier [`deployment/env.example`](env.example) fournit un modèle sans
secret. La page
[Variables d'environnement](../docs/variables-environnement.md#répartition-dans-infisical)
explique où placer chaque valeur.

## Déployer avec Jenkins

### 1. Créer le credential Infisical

Créez un credential Jenkins de type « Username with password » :

- le nom d'utilisateur contient le Client ID Universal Auth ;
- le mot de passe contient le Client Secret Universal Auth.

Le nom proposé par les Jenkinsfiles est `INFISICAL_CREDENTIALS`. Vous pouvez le
changer avec le paramètre `INFISICAL_CREDENTIAL_ID`.

### 2. Créer les jobs

| Job                    | Script Path                     |
| ---------------------- | ------------------------------- |
| Construire l'image LXP | `deployment/build.Jenkinsfile`  |
| Déployer avec Caddy    | `deployment/caddy/Jenkinsfile`  |
| Déployer sans Caddy    | `deployment/direct/Jenkinsfile` |
| Sauvegarder une cible  | `deployment/backup.Jenkinsfile` |

### 3. Renseigner les paramètres

Vérifiez au minimum :

- `INFISICAL_PROJECT_ID` ;
- `INFISICAL_ENVIRONMENT` ;
- `INFISICAL_PATH_PREFIX` sous la forme `/<instance>` pour une cible hors développement, y compris le job de build ;
- `LXP_DEPLOYMENT_NAME` ;
- `APP_HOST` en mode Caddy ;
- les noms complets et les tags des images.

Gardez le même `LXP_DEPLOYMENT_NAME` pendant toute la vie d'une instance. Un
nouveau nom crée de nouveaux volumes Docker et donne l'impression que les
données ont disparu.

### 4. Lancer le job

Le job effectue une sauvegarde, déploie l'application, puis crée une seconde
sauvegarde. Aucune sauvegarde n'est créée si les trois variables
`BACKUP_*_ENABLED` valent `false`.

La [documentation des serveurs STEP](https://docs.dev.step.eco/2-deploiement-lxp/0-deployer-avec-jenkins/)
explique la création des jobs et le retour à une ancienne image.

## Déployer le développement avec GitHub Actions

Le workflow `.github/workflows/deploy-dev.yml` effectue deux actions :

- sur une pull request vers `beta`, il lance le lint, les types et les tests ;
- après une fusion dans `beta`, il construit l'image et déploie le serveur de
  développement.

Ajoutez ces variables dans l'environnement GitHub `development` :

- `INFISICAL_IDENTITY_ID` ;
- `INFISICAL_PROJECT_SLUG` ;
- `APP_HOST`.

Le workflow utilise OIDC pour accéder à Infisical. Aucun secret Infisical ne
doit être enregistré dans GitHub.

La [documentation des serveurs STEP](https://docs.dev.step.eco/2-deploiement-lxp/1-deployer-avec-github-actions/)
décrit la configuration de l'identité OIDC.

## Déployer une instance de démonstration

Définissez `DEMO_MODE=true` dans le dossier `runtime` de la cible. Ajoutez aussi
`DEMO_ADMIN_EMAIL`, `DEMO_TEACHER_EMAIL` et `DEMO_STUDENT_EMAIL`.

Le pipeline :

1. ignore les variables et l'image IA, ainsi que le dossier Infisical et les
   variables du mailer ;
2. remet les bases dans leur état de démonstration ;
3. charge les données présentes dans `api/dumps/demo/` ;
4. prépare les deux comptes de visite.

N'activez pas `DEMO_MODE` sur une instance qui contient des données à garder.
Le déploiement efface les données de cette instance.

Consultez [Mode démonstration](../docs/mode-demo.md) pour produire les données
et tester le parcours visiteur.

## Déploiement manuel

`deployment/deploy.sh` sert surtout aux pipelines. Vous pouvez aussi le lancer
depuis un agent qui possède Docker, `rsync` et toutes les variables requises.

Sans `DEPLOY_SSH_HOST`, le script utilise le Docker local :

```bash
./deployment/with-infisical.sh ./deployment/deploy.sh
```

Le wrapper lit `runtime` avant `mailer` et omet ce dernier lorsque
`DEMO_MODE=true`.

Le script doit partir de la racine du dépôt. Il refuse de démarrer si un
fichier `.env` est présent à cette racine.

## Sauvegardes

Les déploiements peuvent copier PostgreSQL, la base IA, MongoDB, `uploads` (et les
journaux quand l'observabilité est déployée) vers un dépôt
Restic local, un volume externe ou S3. Consultez
[Sauvegarder et restaurer](../docs/sauvegardes.md) pour préparer les dépôts,
contrôler un snapshot ou remplacer les données d'une instance.

## Fichiers principaux

| Fichier                        | Rôle                                                                   |
| ------------------------------ | ---------------------------------------------------------------------- |
| `deployment/deploy.sh`         | Valide les variables, applique les migrations et démarre les services. |
| `deployment/with-infisical.sh` | Charge les secrets Infisical pour Jenkins.                             |
| `deployment/build.sh`          | Construit et publie l'image du LXP.                                    |
| `deployment/backup.sh`         | Crée une sauvegarde.                                                   |
| `deployment/restore.sh`        | Contrôle ou restaure une sauvegarde.                                   |
| `deployment/env.example`       | Liste les variables avec des exemples sans secret.                     |
