#!/bin/sh
# Point d'entrée unique des pipelines de déploiement du LXP.
#
# Le script ne lit aucun fichier de secrets : toute la configuration arrive par
# l'environnement du processus, typiquement via
#
#   ./deployment/with-infisical.sh ./deployment/deploy.sh
#
# Il pilote le démon Docker du serveur cible par `DOCKER_HOST=ssh://` lorsque
# `DEPLOY_SSH_HOST` est renseigné, et le démon local sinon. Le serveur cible
# n'héberge que les données persistantes : ni `.env`, ni fichier Compose, ni
# script SQL n'y sont déposés.
#
# Voir `deployment/README.md` pour le contrat d'entrée complet.

set -eu

# Jamais de `set -x` : `ssh`, `rsync` et `docker` héritent de tout
# l'environnement, jeton Infisical compris.
set +x

. "$(dirname "$0")/database-urls.sh"

die() {
    printf '%s\n' "$*" >&2
    exit 1
}

# Accumule les variables manquantes plutôt que d'échouer sur la première : un
# déploiement mal configuré se corrige en une passe.
require() {
    required_names="$1"
    missing=''
    for name in $required_names; do
        eval "value=\${$name-}"
        [ -n "${value}" ] || missing="$missing $name"
    done
    [ -z "$missing" ] || die "Variables d'environnement manquantes :$missing"
}

# Les pipelines placent leurs métadonnées sous le préfixe `PIPELINE_` avant
# l'injection Infisical. Elles reprennent ici la priorité sur les variables de
# même nom. Un ancien APP_ENV importé par erreur dans `/runtime` ne peut donc
# pas changer l'image, la stack ou la cible décidée par le pipeline.
restore_pipeline_metadata() {
    for name in \
        DEPLOY_MODE DEPLOY_PATH LXP_DEPLOYMENT_NAME \
        LXP_IMAGE LXP_IMAGE_TAG \
        APP_HOST COMPOSE_WAIT_TIMEOUT DEPLOY_PRUNE CADDY_NETWORK \
        ROOT_ACCOUNT_EMAIL
    do
        eval "is_set=\${PIPELINE_$name+x}"
        if [ "$is_set" = x ]; then
            eval "value=\${PIPELINE_$name}"
            export "$name=$value"
        fi
    done

    # Ces métadonnées ne sont même pas restaurées sur la démonstration. Les
    # éventuelles valeurs injectées par Infisical seront ensuite supprimées
    # avec le reste de la configuration IA.
    if [ "${DEMO_MODE:-false}" != "true" ]; then
        for name in LXP_AI_IMAGE LXP_AI_IMAGE_TAG; do
            eval "is_set=\${PIPELINE_$name+x}"
            if [ "$is_set" = x ]; then
                eval "value=\${PIPELINE_$name}"
                export "$name=$value"
            fi
        done
    fi
}

restore_pipeline_metadata

case "${DEMO_MODE-}" in
    true | false) ;;
    *) die "DEMO_MODE doit être défini explicitement à true ou false." ;;
esac

# Isole la configuration SSH et le jeton Docker de ce déploiement. Un agent
# Jenkins persistant conserve ainsi son ~/.ssh/config et son ~/.docker/config.
deploy_runtime_dir="$(mktemp -d "${TMPDIR:-/tmp}/lxp-deploy.XXXXXX")"
operation_lock_container=''
cleanup() {
    status=$?
    trap - 0 1 2 15
    if [ -n "$operation_lock_container" ]; then
        docker rm -f "$operation_lock_container" > /dev/null 2>&1 || true
    fi
    [ -z "${SSH_AGENT_PID:-}" ] || kill "$SSH_AGENT_PID" 2>/dev/null || true
    rm -rf "$deploy_runtime_dir"
    exit "$status"
}
trap cleanup 0 1 2 15

# `ssh` résout `~` avec l'entrée passwd de l'utilisateur, jamais avec `$HOME` :
# surcharger `HOME` ne l'empêcherait pas de lire la configuration réelle de
# l'agent. On garde donc le vrai chemin, et on n'isole que Docker.
real_home="$HOME"
DOCKER_CONFIG="$deploy_runtime_dir/docker"
export DOCKER_CONFIG
mkdir -p "$DOCKER_CONFIG"
chmod 700 "$DOCKER_CONFIG"

# `docker compose` charge automatiquement un `.env` présent dans le répertoire
# du projet. L'environnement du processus reste prioritaire, mais un fichier
# oublié fournirait silencieusement une variable absente d'Infisical et
# masquerait une erreur de configuration.
[ ! -f .env ] || die "Un fichier .env se trouve à la racine du dépôt : le supprimer avant de déployer."

# --------------------------------------------------------------------------
# Mode de déploiement
# --------------------------------------------------------------------------

DEPLOY_MODE="${DEPLOY_MODE:-caddy}"
case "$DEPLOY_MODE" in
    caddy | direct) ;;
    *) die "DEPLOY_MODE doit valoir caddy ou direct, pas « $DEPLOY_MODE »." ;;
esac

# Les fichiers de `deployment/` sont le socle commun. Chaque mode ajoute une
# surcouche pour exposer `app` : `direct/publish.compose.yml` ou
# `caddy/compose.yml` (et `caddy/ai.compose.yml` avec l'IA), chargées après le
# fichier qu'elles complètent.
BASE_COMPOSE_FILE="deployment/compose.yml"
AI_COMPOSE_FILE="deployment/ai.compose.yml"
OBSERVABILITY_COMPOSE_FILE="deployment/observability.compose.yml"
MODE_BASE_COMPOSE_FILE="deployment/direct/publish.compose.yml"
MODE_AI_COMPOSE_FILE=""
if [ "$DEPLOY_MODE" = "caddy" ]; then
    MODE_BASE_COMPOSE_FILE="deployment/caddy/compose.yml"
    MODE_AI_COMPOSE_FILE="deployment/caddy/ai.compose.yml"
fi

# Toutes les variables réservées à l'overlay IA. Elles peuvent être injectées
# par Infisical ou par un pipeline, mais ne doivent pas rester dans
# l'environnement d'un déploiement de démonstration.
AI_SETTINGS="
ANDRIA_POSTGRES_USER ANDRIA_POSTGRES_PASSWORD ANDRIA_POSTGRES_DB
ANDRIA_AI_DB_URL LXP_DB_USER LXP_DB_PASSWORD LXP_DB_URL
DOCKER_IA_AUTH_SECRET
MISTRAL_STUDENT_API_KEY MISTRAL_CONTENT_API_KEY MISTRAL_MODEL
LXP_PUBLIC_BASE DISABLE_AI_FEATURES
QUIZ_TEMPERATURE QUIZ_MAX_TOKENS QUIZ_MAX_ATTEMPTS QUIZ_PARALLEL_SLOTS
QUIZ_MIN_PROMPT_LEN QUIZ_MIN_EXPLANATION_LEN DB_INGEST_MIN_WORDS
LXP_AI_IMAGE LXP_AI_IMAGE_TAG
PIPELINE_LXP_AI_IMAGE PIPELINE_LXP_AI_IMAGE_TAG
"

MAILER_SETTINGS="
MAILER_EMAIL MAILER_PASSWORD MAILER_SMTP
MAILER_DEV_RECIPIENT MAILER_SMTP_PORT MAILER_FROM
"

[ -f "$BASE_COMPOSE_FILE" ] || die "Fichier Compose introuvable : $BASE_COMPOSE_FILE (le script se lance depuis la racine du dépôt)."

# La couche IA est superposée au socle sauf en mode démonstration, où
# `DEMO_MODE=true` la coupe déjà côté applicatif : la déployer ne ferait que
# consommer un conteneur, un cache de modèles et un accès sortant.
#
# La valeur se lit dans l'environnement, plus par `grep` sur un fichier.
if [ "${DEMO_MODE:-false}" = "true" ]; then
    DEMO_ENABLED=true
    AI_ENABLED=false
    COMPOSE_FILES="-f $BASE_COMPOSE_FILE"
    COMPOSE_FILES="$COMPOSE_FILES -f $MODE_BASE_COMPOSE_FILE"
    LOG_SERVICES="app"
    for name in $AI_SETTINGS; do
        unset "$name"
    done
    for name in $MAILER_SETTINGS; do
        unset "$name"
    done
    # L'observabilité n'est jamais déployée sur l'instance publique de
    # démonstration, même si OBSERVABILITY_ENABLED y est défini par erreur.
    OBSERVABILITY_ENABLED=false
    echo "Mode démonstration : le déploiement ignore les couches IA et mailer ainsi que leur configuration."
else
    DEMO_ENABLED=false
    AI_ENABLED=true
    COMPOSE_FILES="-f $BASE_COMPOSE_FILE -f $AI_COMPOSE_FILE"
    # Les surcouches du mode suivent les fichiers qu'elles complètent.
    COMPOSE_FILES="$COMPOSE_FILES -f $MODE_BASE_COMPOSE_FILE"
    [ -z "$MODE_AI_COMPOSE_FILE" ] || COMPOSE_FILES="$COMPOSE_FILES -f $MODE_AI_COMPOSE_FILE"
    LOG_SERVICES="app ai dropout-worker follow-up-mail-worker"

    # Couche optionnelle : journaux (VictoriaLogs, Vector).
    case "${OBSERVABILITY_ENABLED:-false}" in
        true)
            OBSERVABILITY_ENABLED=true
            [ -f "$OBSERVABILITY_COMPOSE_FILE" ] || die "Fichier Compose introuvable : $OBSERVABILITY_COMPOSE_FILE"
            COMPOSE_FILES="$COMPOSE_FILES -f $OBSERVABILITY_COMPOSE_FILE"
            LOG_SERVICES="$LOG_SERVICES victorialogs vector"
            ;;
        false)
            OBSERVABILITY_ENABLED=false
            ;;
        *) die "OBSERVABILITY_ENABLED doit valoir true ou false." ;;
    esac
fi

# --------------------------------------------------------------------------
# Validation de la configuration
# --------------------------------------------------------------------------

settings="
PORT ENVIRONMENT FRONT_URL REGISTER_SECRET SECRET
POSTGRES_USER POSTGRES_PASSWORD
MONGO_ADMIN_USERNAME MONGO_ADMIN_PASSWORD
UNSPLASH_ACCESS_KEY
LXP_IMAGE LXP_IMAGE_TAG LXP_DEPLOYMENT_NAME
"

# Le mode Caddy publie l'application par les labels du proxy partagé ; le mode
# direct publie le port 80 de l'hôte et n'a pas besoin d'un domaine.
if [ "$DEPLOY_MODE" = "caddy" ]; then
    settings="$settings APP_HOST"
fi

if [ "$DEMO_ENABLED" = "true" ]; then
    # Les trois comptes empruntés par les visiteurs, sans lesquels /demo répond
    # « La démonstration n'est pas configurée sur cette instance ».
    settings="$settings DEMO_ADMIN_EMAIL DEMO_TEACHER_EMAIL DEMO_STUDENT_EMAIL"
else
    settings="$settings
    MAILER_EMAIL MAILER_PASSWORD MAILER_SMTP MAILER_SMTP_PORT MAILER_FROM
    ANDRIA_POSTGRES_USER ANDRIA_POSTGRES_PASSWORD
    DOCKER_IA_AUTH_SECRET
    MISTRAL_STUDENT_API_KEY MISTRAL_CONTENT_API_KEY LXP_PUBLIC_BASE
    LXP_AI_IMAGE LXP_AI_IMAGE_TAG
    "
fi

require "$settings"

if { [ -n "${LXP_DB_USER:-}" ] && [ -z "${LXP_DB_PASSWORD:-}" ]; } || \
   { [ -z "${LXP_DB_USER:-}" ] && [ -n "${LXP_DB_PASSWORD:-}" ]; }; then
    die "LXP_DB_USER et LXP_DB_PASSWORD doivent être définies ensemble."
fi

# Les URL complètes sont des données dérivées : seules les paires
# utilisateur/mot de passe sont conservées dans Infisical. Les noms de bases
# gardent des valeurs conventionnelles, surchargeables si nécessaire.
if [ "$AI_ENABLED" = "true" ]; then
    database_build_urls db-pg 5432 db-mongo 27017 db-ai 5432
else
    database_build_urls db-pg 5432 db-mongo 27017
fi

if [ "$DEPLOY_MODE" = "caddy" ]; then
    # `APP_HOST` alimente les labels du proxy partagé : un nom mal formé y
    # injecterait une directive Caddy.
    if ! printf '%s' "$APP_HOST" | grep -Eq '^[A-Za-z0-9]([A-Za-z0-9.-]*[A-Za-z0-9])?$'; then
        die "APP_HOST doit être un nom DNS sans protocole, chemin ni joker."
    fi

    if printf '%s' "$APP_HOST" | grep -Fq '..'; then
        die "APP_HOST contient deux points consécutifs."
    fi
fi

# --------------------------------------------------------------------------
# Accès au démon Docker cible
# --------------------------------------------------------------------------

if [ -n "${DEPLOY_SSH_HOST:-}" ]; then
    require "DEPLOY_SSH_USER"

    deploy_ssh_port="${DEPLOY_SSH_PORT:-22}"
    deploy_ssh_target="${DEPLOY_SSH_USER}@${DEPLOY_SSH_HOST}"

    if [ -n "${DEPLOY_SSH_KEY_FILE:-}" ]; then
        # Clé déjà posée sur le disque par l'agent, par exemple le
        # `sshUserPrivateKey` de Jenkins. Ce chemin est propre à une exécution :
        # conservé d'un build à l'autre, il ne désigne plus rien et `ssh`
        # échoue sur un « Permission denied (publickey) » qui ne dit pas
        # pourquoi.
        [ -r "$DEPLOY_SSH_KEY_FILE" ] || die "DEPLOY_SSH_KEY_FILE désigne un fichier introuvable ou illisible : $DEPLOY_SSH_KEY_FILE
Cette variable ne sert qu'aux agents qui déposent eux-mêmes la clé, et son chemin ne survit pas à l'exécution.
Si la clé vient d'Infisical, retirez DEPLOY_SSH_KEY_FILE du coffre et ne gardez que DEPLOY_SSH_PRIVATE_KEY."
        deploy_key_file="$DEPLOY_SSH_KEY_FILE"
    else
        require "DEPLOY_SSH_PRIVATE_KEY"
        deploy_key_file="$deploy_runtime_dir/deploy-key"
        printf '%s\n' "$DEPLOY_SSH_PRIVATE_KEY" > "$deploy_key_file"
        chmod 600 "$deploy_key_file"
    fi

    # Aucun fichier de configuration : il faudrait l'écrire dans le `~/.ssh` réel
    # de l'agent, partagé par tous les jobs, et deux déploiements simultanés s'y
    # écraseraient. La clé passe par un agent propre au processus, et la cible
    # est nommée en clair dans `DOCKER_HOST`.
    ssh-add -l > /dev/null 2>&1 || eval "$(ssh-agent -s)" > /dev/null
    ssh-add "$deploy_key_file" > /dev/null 2>&1 \
        || die "ssh-add refuse la clé de déploiement.
Vérifiez DEPLOY_SSH_PRIVATE_KEY : la valeur doit contenir la clé entière, lignes -----BEGIN et -----END comprises."

    # `docker` lance son propre `ssh` sans lui transmettre d'option : l'empreinte
    # du serveur doit être connue avant, dans le known_hosts réel de l'agent.
    # L'ajout est idempotent, donc sans risque entre deux jobs simultanés.
    mkdir -p "$real_home/.ssh"
    chmod 700 "$real_home/.ssh"
    ssh-keyscan -p "$deploy_ssh_port" -H "$DEPLOY_SSH_HOST" \
        >> "$real_home/.ssh/known_hosts" 2>/dev/null || true
    sort -u -o "$real_home/.ssh/known_hosts" "$real_home/.ssh/known_hosts"

    # `rsync` reprend le port par cette variable, sans toucher aux appels.
    RSYNC_RSH="ssh -p $deploy_ssh_port"
    export RSYNC_RSH

    DOCKER_HOST="ssh://${deploy_ssh_target}:${deploy_ssh_port}"
    export DOCKER_HOST
    REMOTE=true
else
    # Démon local : le script sert alors à monter la stack sur un poste de
    # développement.
    REMOTE=false
fi

# Le meme verrou est utilise par backup.sh et restore.sh. Il empeche une
# sauvegarde planifiee de lire les volumes pendant une migration ou une
# restauration. Le conteneur n'est jamais demarre ; son nom suffit comme
# primitive atomique geree par le demon Docker cible.
backup_helper_image="${BACKUP_HELPER_IMAGE:-busybox:1.37.0}"
docker pull "$backup_helper_image" > /dev/null
requested_operation_lock="$LXP_DEPLOYMENT_NAME-backup-lock"
if ! docker create \
    --name "$requested_operation_lock" \
    --label "eco.step.lxp.backup-lock=true" \
    --label "eco.step.lxp.stack=$LXP_DEPLOYMENT_NAME" \
    "$backup_helper_image" sleep 86400 > /dev/null; then
    die "Une sauvegarde, une restauration ou un autre deploiement est deja en cours pour $LXP_DEPLOYMENT_NAME."
fi
operation_lock_container="$requested_operation_lock"

# Découpage en mots volontaire : `COMPOSE_FILES` porte plusieurs arguments.
compose() {
    docker compose $COMPOSE_FILES "$@"
}

target_sh() {
    remote_command="$1"
    if [ "$REMOTE" = "true" ]; then
        ssh -p "$deploy_ssh_port" "$deploy_ssh_target" "$remote_command"
    else
        sh -c "$remote_command"
    fi
}

# Préfixe un chemin de destination pour `rsync` selon la cible.
target_path() {
    if [ "$REMOTE" = "true" ]; then
        printf '%s:%s' "$deploy_ssh_target" "$1"
    else
        printf '%s' "$1"
    fi
}

# --------------------------------------------------------------------------
# Préparation du serveur cible
# --------------------------------------------------------------------------

# Chemin des données sur le serveur cible. À défaut, le foyer du compte de
# déploiement, complété du nom de la stack — soit `~/lxp-dev` pour un compte
# `martin`. Le foyer est demandé au serveur plutôt que supposé sous `/home` :
# le dépôt ne porte alors ni nom de compte, ni hypothèse sur son emplacement.
#
# Le tilde lui-même ne conviendrait pas : ce chemin sert de source aux montages
# Docker, et le démon exige un chemin absolu qu'il n'expanse pas.
if [ -z "${DEPLOY_PATH:-}" ]; then
    deploy_home="$(target_sh 'printf %s "$HOME"')"
    [ -n "$deploy_home" ] || die "Impossible de déterminer le répertoire du compte de déploiement sur le serveur cible."
    DEPLOY_PATH="$deploy_home/$LXP_DEPLOYMENT_NAME"
    export DEPLOY_PATH
    echo "Chemin de déploiement déduit : $DEPLOY_PATH"
fi

# `:?` plutôt que `$DEPLOY_PATH` nu : un chemin vide ferait retomber le `cd`
# distant sur le répertoire personnel, et le `rm -rf` qui suit s'y appliquerait.
: "${DEPLOY_PATH:?DEPLOY_PATH doit être défini}"

case "$DEPLOY_PATH" in
    /*) ;;
    *) die "DEPLOY_PATH doit être un chemin absolu." ;;
esac

case "/$DEPLOY_PATH/" in
    */../* | */./*) die "DEPLOY_PATH ne doit contenir ni . ni ..." ;;
    *) ;;
esac

echo "Préparation des répertoires persistants..."
target_sh "mkdir -p '$DEPLOY_PATH/data' '$DEPLOY_PATH/uploads' '$DEPLOY_PATH/logs'"

# Retire les fichiers déposés par les versions précédentes des pipelines, qui
# laissaient le `.env` et les Compose sur la machine.
target_sh "cd '$DEPLOY_PATH' && rm -f .env .deploy.env compose.yml ai.compose.yml && rm -rf deployment api"

echo "Synchronisation des contenus initiaux..."
rsync -avz api/uploads/ "$(target_path "$DEPLOY_PATH/uploads/")"

# Le démon Docker cible peut être distant : les fichiers de configuration
# montés par l'overlay doivent exister sur cette machine, pas dans l'espace de
# travail de l'agent.
if [ "$OBSERVABILITY_ENABLED" = "true" ]; then
    echo "Synchronisation de la configuration d'observabilité..."
    rsync -avz --delete deployment/observability/ \
        "$(target_path "$DEPLOY_PATH/observability/")"
fi

if [ "$DEPLOY_MODE" = "caddy" ]; then
    echo "Vérification du réseau Caddy partagé..."
    docker network inspect "${CADDY_NETWORK:-caddy}" > /dev/null
fi

# `--quiet` est indispensable : sans lui, la commande imprime la configuration
# interpolée, donc les secrets. Pour déboguer, utiliser `config --no-interpolate`.
compose config --quiet

if [ -n "${REGISTRY_USER:-}" ] && [ -n "${REGISTRY_TOKEN:-}" ]; then
    if [ -n "${REGISTRY_URL:-}" ]; then
        printf '%s' "$REGISTRY_TOKEN" | docker login "$REGISTRY_URL" --username "$REGISTRY_USER" --password-stdin
    else
        printf '%s' "$REGISTRY_TOKEN" | docker login --username "$REGISTRY_USER" --password-stdin
    fi
fi

echo "Récupération des images..."
compose pull

if [ "$AI_ENABLED" = "true" ]; then
    echo "Vérification de l'image IA..."
    compose run --rm --no-deps ai python -c \
        'import app.db_provision; print("Module app.db_provision disponible")'
fi

# --------------------------------------------------------------------------
# Bases de données
# --------------------------------------------------------------------------

echo "Démarrage des bases..."
compose up -d db-pg db-mongo

echo "Attente des bases..."
until compose exec -T db-pg sh -c \
    'pg_isready -U "$POSTGRES_USER" -d "$POSTGRES_DB"'; do
    sleep 2
done

if [ "$AI_ENABLED" = "true" ]; then
    compose up -d db-ai

    until compose exec -T db-ai sh -c \
        'pg_isready -U "$POSTGRES_USER" -d "$POSTGRES_DB"'; do
        sleep 2
    done
fi

# Les bases gardent le mot de passe de leur création : l'aligner sur Infisical
# avant que l'application ne se connecte, pour qu'une rotation ne la bloque pas.
. ./deployment/database-passwords.sh
if [ "$AI_ENABLED" = "true" ]; then
    align_database_passwords ai
else
    align_database_passwords
fi

if [ "$DEMO_ENABLED" = "true" ]; then
    # Le jeu de démonstration est un dump de données seules : il ne se rejoue
    # que sur une base vide. Prisma 8 conserve son marqueur de migration hors
    # du schema public : effacer ce schema seul laisse le marqueur en place et
    # `db migrate` croit que les tables existent encore.
    echo "Arrêt de l'application de démonstration avant la remise à zéro..."
    compose stop app
    echo "Recréation de la base de démonstration..."
    compose exec -T db-pg sh -eu -c '
        case "$POSTGRES_DB" in
            postgres | template0 | template1) echo "POSTGRES_DB désigne une base système." >&2; exit 1 ;;
        esac
        dropdb --force -U "$POSTGRES_USER" --maintenance-db=postgres "$POSTGRES_DB"
        createdb -U "$POSTGRES_USER" --maintenance-db=postgres -T template0 "$POSTGRES_DB"
    '
fi

echo "Migration Prisma..."
compose run --rm --no-deps -w /app/api app npx prisma db migrate --to current

if [ "$DEMO_ENABLED" = "true" ]; then
    echo "Restauration du jeu de démonstration..."
    compose exec -T db-pg sh -c \
        'psql -q -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB"' \
        < api/dumps/demo/dump-pgsql.sql

    compose cp api/dumps/demo/dump-mongo db-mongo:/tmp/dump-mongo
    # `--nsFrom/--nsTo` : le dump est pris sur la base `lxp`, que l'instance
    # peut avoir nommée autrement.
    compose exec -T db-mongo sh -c \
        'mongorestore --quiet --drop \
            --username "$MONGO_INITDB_ROOT_USERNAME" \
            --password "$MONGO_INITDB_ROOT_PASSWORD" \
            --authenticationDatabase admin \
            --nsInclude "lxp.*" --nsFrom "lxp.*" \
            --nsTo "$MONGO_INITDB_DATABASE.*" \
            /tmp/dump-mongo'
    compose exec -T db-mongo rm -rf /tmp/dump-mongo

    echo "Synchronisation des activités de démonstration..."
    rsync -avz --delete api/dumps/demo/activities/ \
        "$(target_path "$DEPLOY_PATH/uploads/activities/")"
fi

# Posés après la restauration : rejouer un dump n'est pas un changement de
# contenu à signaler, et le trigger tournerait une fois par ligne insérée.
# `pg_dump` vide en outre le search_path de sa session, ce que la fonction
# encaisse depuis qu'elle porte sa propre clause SET. Installés dans les deux
# modes, ce sont de simples `pg_notify` sans écouteur, qui gardent le schéma de
# la démonstration identique à celui de la production.
echo "Installation des triggers ANDRIA..."
compose exec -T db-pg sh -c \
    'psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB"' \
    < api/src/scripts/andria_notify_triggers.sql

if [ "$DEMO_ENABLED" = "true" ]; then
    echo "Préparation des comptes de démonstration..."
    compose run --rm --no-deps app npm run demo:seed
fi

if [ "$AI_ENABLED" = "true" ]; then
    echo "Provisionnement de la base IA..."
    compose run --rm ai python -m app.db_provision
fi

# --------------------------------------------------------------------------
# Démarrage
# --------------------------------------------------------------------------

# `ai` est tiré par le `depends_on` de `app` quand l'overlay est chargé ;
# `--remove-orphans` retire les conteneurs IA d'une stack qui bascule en
# démonstration.
echo "Démarrage des applications..."
if [ "$AI_ENABLED" = "true" ]; then
    compose up -d --remove-orphans --wait --wait-timeout "${COMPOSE_WAIT_TIMEOUT:-600}" app dropout-worker follow-up-mail-worker
else
    compose up -d --remove-orphans --wait --wait-timeout "${COMPOSE_WAIT_TIMEOUT:-600}" app
fi

if [ "$OBSERVABILITY_ENABLED" = "true" ]; then
    echo "Démarrage de l'observabilité..."
    compose up -d --remove-orphans --wait --wait-timeout "${COMPOSE_WAIT_TIMEOUT:-600}" victorialogs vector
fi

if [ "$DEMO_ENABLED" = "false" ] && [ -n "${ROOT_ACCOUNT_EMAIL:-}" ]; then
    echo "Envoi de l'invitation de création d'un compte root..."
    compose exec -T app npm run send-root-invitation -- "$ROOT_ACCOUNT_EMAIL"
fi

echo "État des services..."
compose ps
compose logs --no-color --tail=100 $LOG_SERVICES

if [ "${DEPLOY_PRUNE:-false}" = "true" ]; then
    echo "Nettoyage des images inutilisées..."
    docker image prune -f
fi

if [ "$DEPLOY_MODE" = "caddy" ]; then
    echo "LXP disponible via le Caddy partagé sur https://$APP_HOST"
else
    echo "LXP disponible sur le port 80 du serveur cible."
fi
