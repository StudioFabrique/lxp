#!/usr/bin/env bash
# Sauvegarde de PostgreSQL, MongoDB, de la base IA et des fichiers televerses
# vers les destinations Restic activees.

set -euo pipefail
set +x

script_dir="$(CDPATH='' cd -- "$(dirname -- "$0")" && pwd)"
# shellcheck source=deployment/backup-common.sh
source "$script_dir/backup-common.sh"

backup_validate_destination_flags
if ! backup_has_enabled_destination; then
    if [[ "${BACKUP_REQUIRE_ENABLED:-false}" == true ]]; then
        backup_require_enabled_destination
    fi
    printf 'Sauvegarde desactivee : aucune destination ne vaut true.\n'
    exit 0
fi

backup_restore_pipeline_metadata
backup_require LXP_DEPLOYMENT_NAME
backup_validate_stack_name

BACKUP_REASON="${BACKUP_REASON:-scheduled}"
case "$BACKUP_REASON" in
    scheduled | pre-deploy | post-deploy | manual) ;;
    *) backup_die "BACKUP_REASON doit valoir scheduled, pre-deploy, post-deploy ou manual." ;;
esac

cleanup_status=0
lock_container=''
staging_volume=''
cleanup() {
    cleanup_status=$?
    trap - EXIT INT TERM
    if [[ -n "$staging_volume" ]]; then
        docker volume rm -f "$staging_volume" >/dev/null 2>&1 || true
    fi
    if [[ -n "$lock_container" ]]; then
        docker rm -f "$lock_container" >/dev/null 2>&1 || true
    fi
    backup_cleanup_target_docker
    exit "$cleanup_status"
}
trap cleanup EXIT INT TERM

backup_setup_target_docker
backup_resolve_deploy_path

postgres_container="$LXP_DEPLOYMENT_NAME-db-pg"
mongo_container="$LXP_DEPLOYMENT_NAME-db-mongo"
app_container="$LXP_DEPLOYMENT_NAME-app"

postgres_exists=false
mongo_exists=false
docker container inspect "$postgres_container" >/dev/null 2>&1 && postgres_exists=true
docker container inspect "$mongo_container" >/dev/null 2>&1 && mongo_exists=true

if [[ "$postgres_exists" == false && "$mongo_exists" == false ]]; then
    if [[ "${BACKUP_ALLOW_UNINITIALIZED:-false}" == true ]]; then
        persisted_data=''
        docker volume inspect "${LXP_DEPLOYMENT_NAME}_pg" >/dev/null 2>&1 \
            && persisted_data="${persisted_data} ${LXP_DEPLOYMENT_NAME}_pg"
        docker volume inspect "${LXP_DEPLOYMENT_NAME}_mongo" >/dev/null 2>&1 \
            && persisted_data="${persisted_data} ${LXP_DEPLOYMENT_NAME}_mongo"
        docker volume inspect "${LXP_DEPLOYMENT_NAME}_pg_ai" >/dev/null 2>&1 \
            && persisted_data="${persisted_data} ${LXP_DEPLOYMENT_NAME}_pg_ai"
        if backup_target_sh "test -d '$DEPLOY_PATH/uploads' && find '$DEPLOY_PATH/uploads' -mindepth 1 -print -quit | grep -q ."; then
            persisted_data="${persisted_data} $DEPLOY_PATH/uploads"
        fi
        [[ -z "$persisted_data" ]] \
            || backup_die "Les conteneurs sont absents, mais la cible contient encore ces volumes ou fichiers persistants :$persisted_data"
        printf 'Cible non initialisee : aucune donnee active a sauvegarder avant le premier deploiement.\n'
        exit 0
    fi
    backup_die "Les conteneurs PostgreSQL et MongoDB de la stack sont absents."
fi
[[ "$postgres_exists" == true && "$mongo_exists" == true ]] \
    || backup_die "La cible est partiellement initialisee : un seul des deux conteneurs de base existe."

# La base IA n'existe que sur les stacks deployees avec la couche IA.
ai_database_container="$LXP_DEPLOYMENT_NAME-db-ai"
ai_database_exists=false
if docker container inspect "$ai_database_container" >/dev/null 2>&1; then
    ai_database_exists=true
elif docker container inspect "$LXP_DEPLOYMENT_NAME-ai" >/dev/null 2>&1; then
    backup_die "Le service IA est present mais sa base $ai_database_container est absente."
fi

[[ -d "$DEPLOY_PATH" || "${BACKUP_REMOTE:-false}" == true ]] || backup_die "DEPLOY_PATH n'existe pas."
backup_validate_repositories
backup_validate_upload_mount "$app_container"
backup_export_restic_environment
backup_pull_tools

requested_lock_container="$LXP_DEPLOYMENT_NAME-backup-lock"
if ! docker create \
    --name "$requested_lock_container" \
    --label "eco.step.lxp.backup-lock=true" \
    --label "eco.step.lxp.stack=$LXP_DEPLOYMENT_NAME" \
    "$BACKUP_HELPER_IMAGE" sleep 86400 >/dev/null; then
    backup_die "Une sauvegarde ou restauration est deja en cours pour $LXP_DEPLOYMENT_NAME."
fi
lock_container="$requested_lock_container"

backup_set_id="$(date -u +'%Y%m%dT%H%M%SZ')-$(printf '%06d' "$$")"
backup_tag="backup-set=$backup_set_id"
staging_volume="${LXP_DEPLOYMENT_NAME}_backup_${backup_set_id//[^A-Za-z0-9]/_}"
docker volume create "$staging_volume" >/dev/null

printf 'Export PostgreSQL...\n'
docker exec "$postgres_container" sh -eu -c \
    'pg_dump --format=custom --no-owner --no-privileges -U "$POSTGRES_USER" -d "$POSTGRES_DB"' \
    | docker run --rm -i -v "$staging_volume:/staging" "$BACKUP_HELPER_IMAGE" \
        sh -eu -c 'umask 077; cat > /staging/postgresql.dump'
docker run --rm -v "$staging_volume:/staging:ro" "$BACKUP_POSTGRES_IMAGE" \
    pg_restore --list /staging/postgresql.dump >/dev/null

printf 'Export MongoDB...\n'
docker exec "$mongo_container" sh -eu -c \
    'mongodump --quiet --archive --gzip \
        --username "$MONGO_INITDB_ROOT_USERNAME" \
        --password "$MONGO_INITDB_ROOT_PASSWORD" \
        --authenticationDatabase admin \
        --db "$MONGO_INITDB_DATABASE"' \
    | docker run --rm -i -v "$staging_volume:/staging" "$BACKUP_HELPER_IMAGE" \
        sh -eu -c 'umask 077; cat > /staging/mongodb.archive.gz'
docker run --rm -v "$staging_volume:/staging:ro" "$BACKUP_HELPER_IMAGE" \
    cat /staging/mongodb.archive.gz \
    | docker exec -i "$mongo_container" sh -eu -c \
        'mongorestore --quiet --dryRun --archive --gzip \
            --username "$MONGO_INITDB_ROOT_USERNAME" \
            --password "$MONGO_INITDB_ROOT_PASSWORD" \
            --authenticationDatabase admin' >/dev/null

database_files='postgresql.dump mongodb.archive.gz'
if [[ "$ai_database_exists" == true ]]; then
    printf 'Export de la base IA...\n'
    docker exec "$ai_database_container" sh -eu -c \
        'pg_dump --format=custom --no-owner --no-privileges -U "$POSTGRES_USER" -d "$POSTGRES_DB"' \
        | docker run --rm -i -v "$staging_volume:/staging" "$BACKUP_HELPER_IMAGE" \
            sh -eu -c 'umask 077; cat > /staging/ai-postgresql.dump'
    docker run --rm -v "$staging_volume:/staging:ro" "$BACKUP_POSTGRES_IMAGE" \
        pg_restore --list /staging/ai-postgresql.dump >/dev/null
    database_files="$database_files ai-postgresql.dump"
else
    printf 'Aucune base IA sur cette stack : elle ne figure pas dans ce snapshot.\n'
fi

app_image="$(docker inspect --format '{{.Config.Image}}' "$app_container" 2>/dev/null || printf 'unknown')"
docker run --rm \
    -e BACKUP_SET_ID="$backup_set_id" \
    -e BACKUP_CREATED_AT="$(date -u +'%Y-%m-%dT%H:%M:%SZ')" \
    -e BACKUP_REASON \
    -e LXP_DEPLOYMENT_NAME \
    -e APP_IMAGE="$app_image" \
    -e DATABASE_FILES="$database_files" \
    -v "$staging_volume:/staging" \
    "$BACKUP_HELPER_IMAGE" sh -eu -c '
        cd /staging
        {
            printf "backup_set=%s\n" "$BACKUP_SET_ID"
            printf "created_at=%s\n" "$BACKUP_CREATED_AT"
            printf "reason=%s\n" "$BACKUP_REASON"
            printf "stack=%s\n" "$LXP_DEPLOYMENT_NAME"
            printf "app_image=%s\n" "$APP_IMAGE"
            sha256sum $DATABASE_FILES
        } > manifest.txt
    '

[[ "${BACKUP_LOCAL_ENABLED:-false}" != true ]] \
    || backup_ensure_repository backup_restic_local
[[ "${BACKUP_EXTERNAL_VOLUME_ENABLED:-false}" != true ]] \
    || backup_ensure_repository backup_restic_external_volume
[[ "${BACKUP_S3_ENABLED:-false}" != true ]] \
    || backup_ensure_repository backup_restic_s3

backup_sources=(
    -v "$staging_volume:/source/databases:ro"
    -v "$DEPLOY_PATH/uploads:/source/uploads:ro"
)
backup_paths=(/source/databases /source/uploads)

# Les journaux applicatifs ne sont sauvegardes que si la couche
# d'observabilite est deployee. Les fichiers winston sont la source de verite :
# VictoriaLogs en derive, et Vector les reindexe apres une restauration. Les
# copier en cours d'ecriture est sans risque (fichiers en ajout seul).
if docker container inspect "$LXP_DEPLOYMENT_NAME-victorialogs" >/dev/null 2>&1; then
    printf 'Journaux applicatifs inclus dans la sauvegarde.\n'
    backup_sources+=(-v "$DEPLOY_PATH/logs:/source/logs:ro")
    backup_paths+=(/source/logs)
fi

backup_write_filesystem_repository() {
    local repository_path="$1" description="$2"
    printf 'Ecriture de la copie %s...\n' "$description"
    docker run --rm \
        -e RESTIC_PASSWORD \
        -v "$repository_path:/repository" \
        "${backup_sources[@]}" \
        "$BACKUP_RESTIC_IMAGE" -r /repository backup \
            --host "$LXP_DEPLOYMENT_NAME" \
            --tag "$backup_tag" --tag "$BACKUP_REASON" \
            "${backup_paths[@]}"
}

if [[ "${BACKUP_LOCAL_ENABLED:-false}" == true ]]; then
    backup_write_filesystem_repository "$BACKUP_LOCAL_REPOSITORY" \
        'locale sur le disque du VPS'
fi
if [[ "${BACKUP_EXTERNAL_VOLUME_ENABLED:-false}" == true ]]; then
    backup_write_filesystem_repository "$BACKUP_EXTERNAL_VOLUME_REPOSITORY" \
        'locale sur le volume externe'
fi
if [[ "${BACKUP_S3_ENABLED:-false}" == true ]]; then
    printf 'Ecriture de la copie hors site S3...\n'
    docker run --rm \
        -e RESTIC_PASSWORD \
        -e AWS_ACCESS_KEY_ID \
        -e AWS_SECRET_ACCESS_KEY \
        -e AWS_DEFAULT_REGION \
        "${backup_sources[@]}" \
        "$BACKUP_RESTIC_IMAGE" -r "$BACKUP_S3_REPOSITORY" backup \
            --host "$LXP_DEPLOYMENT_NAME" \
            --tag "$backup_tag" --tag "$BACKUP_REASON" \
            "${backup_paths[@]}"
fi

[[ "${BACKUP_LOCAL_ENABLED:-false}" != true ]] \
    || backup_snapshot_exists backup_restic_local "$backup_tag"
[[ "${BACKUP_EXTERNAL_VOLUME_ENABLED:-false}" != true ]] \
    || backup_snapshot_exists backup_restic_external_volume "$backup_tag"
[[ "${BACKUP_S3_ENABLED:-false}" != true ]] \
    || backup_snapshot_exists backup_restic_s3 "$backup_tag"

printf 'Application de la retention 7 jours, 8 semaines et 12 mois...\n'
if [[ "${BACKUP_LOCAL_ENABLED:-false}" == true ]]; then
    backup_restic_local forget \
        --host "$LXP_DEPLOYMENT_NAME" --keep-within 7d --keep-weekly 8 --keep-monthly 12 --prune
    backup_restic_local check
fi
if [[ "${BACKUP_EXTERNAL_VOLUME_ENABLED:-false}" == true ]]; then
    backup_restic_external_volume forget \
        --host "$LXP_DEPLOYMENT_NAME" --keep-within 7d --keep-weekly 8 --keep-monthly 12 --prune
    backup_restic_external_volume check
fi
if [[ "${BACKUP_S3_ENABLED:-false}" == true ]]; then
    backup_restic_s3 forget \
        --host "$LXP_DEPLOYMENT_NAME" --keep-within 7d --keep-weekly 8 --keep-monthly 12 --prune
    backup_restic_s3 check
fi

printf 'Sauvegarde terminee sur toutes les destinations activees : %s (%s).\n' \
    "$backup_set_id" "$BACKUP_REASON"
