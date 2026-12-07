#!/usr/bin/env bash
# Verifie ou restaure une sauvegarde Restic du LXP.

set -euo pipefail
set +x

script_dir="$(CDPATH='' cd -- "$(dirname -- "$0")" && pwd)"
# shellcheck source=deployment/backup-common.sh
source "$script_dir/backup-common.sh"

usage() {
    printf '%s\n' \
        "Usage : deployment/restore.sh verify|verify-enabled|restore" \
        "  verify  controle et restaure le snapshot dans des conteneurs temporaires" \
        "  verify-enabled controle successivement toutes les destinations activees" \
        "  restore remplace les donnees de la stack apres confirmation explicite"
}

[[ $# -eq 1 ]] || { usage >&2; exit 2; }
operation="$1"
case "$operation" in verify | verify-enabled | restore) ;; *) usage >&2; exit 2 ;; esac

backup_restore_pipeline_metadata
backup_require LXP_DEPLOYMENT_NAME
backup_validate_stack_name

if [[ "$operation" == verify-enabled ]]; then
    backup_validate_destination_flags
    backup_require_enabled_destination
    if [[ "${BACKUP_LOCAL_ENABLED:-false}" == true ]]; then
        printf 'Verification du depot local au VPS...\n'
        RESTORE_SOURCE=local "$0" verify
    fi
    if [[ "${BACKUP_EXTERNAL_VOLUME_ENABLED:-false}" == true ]]; then
        printf 'Verification du volume externe...\n'
        RESTORE_SOURCE=external-volume "$0" verify
    fi
    if [[ "${BACKUP_S3_ENABLED:-false}" == true ]]; then
        printf 'Verification du depot S3...\n'
        RESTORE_SOURCE=s3 "$0" verify
    fi
    exit 0
fi

cleanup_status=0
lock_container=''
restore_volume=''
verify_pg=''
verify_mongo=''
verify_ai=''
cleanup() {
    cleanup_status=$?
    trap - EXIT INT TERM
    [[ -z "$verify_pg" ]] || docker rm -f -v "$verify_pg" >/dev/null 2>&1 || true
    [[ -z "$verify_mongo" ]] || docker rm -f -v "$verify_mongo" >/dev/null 2>&1 || true
    [[ -z "$verify_ai" ]] || docker rm -f -v "$verify_ai" >/dev/null 2>&1 || true
    [[ -z "$restore_volume" ]] || docker volume rm -f "$restore_volume" >/dev/null 2>&1 || true
    [[ -z "$lock_container" ]] || docker rm -f "$lock_container" >/dev/null 2>&1 || true
    backup_cleanup_target_docker
    exit "$cleanup_status"
}
trap cleanup EXIT INT TERM

backup_setup_target_docker
backup_resolve_deploy_path

RESTORE_SOURCE="${RESTORE_SOURCE:-s3}"
RESTORE_SNAPSHOT="${RESTORE_SNAPSHOT:-latest}"
case "$RESTORE_SOURCE" in
    local | external-volume | s3) ;;
    *) backup_die "RESTORE_SOURCE doit valoir local, external-volume ou s3." ;;
esac
[[ "$RESTORE_SNAPSHOT" =~ ^(latest|[a-f0-9]{8,64})$ ]] \
    || backup_die "RESTORE_SNAPSHOT doit valoir latest ou un identifiant hexadecimal Restic."
if [[ "$operation" == restore && "$RESTORE_SNAPSHOT" == latest ]]; then
    backup_die "Une restauration destructive exige un identifiant Restic immuable, pas latest."
fi
if [[ "$RESTORE_SOURCE" == local ]]; then
    backup_validate_local_repository
elif [[ "$RESTORE_SOURCE" == external-volume ]]; then
    backup_validate_external_volume_repository
else
    backup_validate_s3_repository
fi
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

restore_volume="${LXP_DEPLOYMENT_NAME}_restore_$(date -u +'%Y%m%dT%H%M%S')_$$"
docker volume create "$restore_volume" >/dev/null

restic_selected() {
    local docker_args=(--rm -e RESTIC_PASSWORD -v "$restore_volume:/restore")
    local repository
    if [[ "$RESTORE_SOURCE" == local ]]; then
        docker_args+=(-v "$BACKUP_LOCAL_REPOSITORY:/repository")
        repository=/repository
    elif [[ "$RESTORE_SOURCE" == external-volume ]]; then
        docker_args+=(-v "$BACKUP_EXTERNAL_VOLUME_REPOSITORY:/repository")
        repository=/repository
    else
        docker_args+=(-e AWS_ACCESS_KEY_ID -e AWS_SECRET_ACCESS_KEY -e AWS_DEFAULT_REGION)
        repository="$BACKUP_S3_REPOSITORY"
    fi
    docker run "${docker_args[@]}" "$BACKUP_RESTIC_IMAGE" -r "$repository" "$@"
}

printf 'Verification integrale du depot %s...\n' "$RESTORE_SOURCE"
restic_selected check --read-data
restic_selected restore "$RESTORE_SNAPSHOT" \
    --host "$LXP_DEPLOYMENT_NAME" --target /restore

database_path=/restore/source/databases
uploads_path=/restore/source/uploads
docker run --rm -v "$restore_volume:/restore:ro" "$BACKUP_HELPER_IMAGE" \
    sh -eu -c "
        test -s '$database_path/postgresql.dump'
        test -s '$database_path/mongodb.archive.gz'
        test -s '$database_path/manifest.txt'
        test -d '$uploads_path'
        cd '$database_path'
        grep -E '^[0-9a-f]{64}  ' manifest.txt > /tmp/checksums
        sha256sum -c /tmp/checksums
    "

# Les snapshots anterieurs a la sauvegarde de la base IA ne la contiennent pas.
ai_database_saved=false
if docker run --rm -v "$restore_volume:/restore:ro" "$BACKUP_HELPER_IMAGE" \
    grep -q '  ai-postgresql.dump$' "$database_path/manifest.txt"; then
    ai_database_saved=true
fi

printf 'Restauration de controle dans PostgreSQL et MongoDB temporaires...\n'
docker pull "$BACKUP_POSTGRES_IMAGE" >/dev/null
docker pull "$BACKUP_MONGO_IMAGE" >/dev/null
verify_pg="$LXP_DEPLOYMENT_NAME-verify-pg-$$"
verify_mongo="$LXP_DEPLOYMENT_NAME-verify-mongo-$$"
docker run -d --name "$verify_pg" \
    -e POSTGRES_PASSWORD=verify -e POSTGRES_DB=verify \
    "$BACKUP_POSTGRES_IMAGE" >/dev/null
docker run -d --name "$verify_mongo" "$BACKUP_MONGO_IMAGE" >/dev/null

# L'attente passe par TCP : pendant son initialisation, l'image PostgreSQL
# demarre un serveur temporaire qui ne repond que sur le socket local.
wait_for_verify_postgres() {
    local container="$1"
    for _ in $(seq 1 90); do
        docker exec "$container" pg_isready -h 127.0.0.1 -U postgres -d verify >/dev/null 2>&1 && return 0
        sleep 2
    done
    backup_die "Le PostgreSQL temporaire $container n'est pas devenu disponible."
}

verify_postgres_dump() {
    local container="$1" image="$2" dump="$3"
    docker run --rm --network "container:$container" \
        -e PGPASSWORD=verify -v "$restore_volume:/restore:ro" \
        "$image" pg_restore \
            --exit-on-error --no-owner --no-privileges \
            -h 127.0.0.1 -U postgres -d verify "$dump"
}

wait_for_verify_postgres "$verify_pg"
for _ in $(seq 1 90); do
    docker exec "$verify_mongo" mongosh --quiet --eval 'quit(db.adminCommand("ping").ok ? 0 : 1)' >/dev/null 2>&1 && break
    sleep 2
done
docker exec "$verify_mongo" mongosh --quiet --eval 'quit(db.adminCommand("ping").ok ? 0 : 1)' >/dev/null 2>&1 \
    || backup_die "Le MongoDB temporaire n'est pas devenu disponible."

verify_postgres_dump "$verify_pg" "$BACKUP_POSTGRES_IMAGE" "$database_path/postgresql.dump"
if [[ "$ai_database_saved" == true ]]; then
    docker pull "$BACKUP_PGVECTOR_IMAGE" >/dev/null
    verify_ai="$LXP_DEPLOYMENT_NAME-verify-ai-$$"
    docker run -d --name "$verify_ai" \
        -e POSTGRES_PASSWORD=verify -e POSTGRES_DB=verify \
        "$BACKUP_PGVECTOR_IMAGE" >/dev/null
    wait_for_verify_postgres "$verify_ai"
    verify_postgres_dump "$verify_ai" "$BACKUP_PGVECTOR_IMAGE" "$database_path/ai-postgresql.dump"
fi
# L'archive n'est lisible que par root, or le point d'entree de l'image mongo
# change d'utilisateur : il est contourne.
docker run --rm --network "container:$verify_mongo" \
    -v "$restore_volume:/restore:ro" --entrypoint mongorestore "$BACKUP_MONGO_IMAGE" \
        --quiet --host 127.0.0.1 --archive="$database_path/mongodb.archive.gz" --gzip

if [[ "$operation" == verify ]]; then
    printf 'Verification terminee : le snapshot %s est restaurable depuis %s.\n' \
        "$RESTORE_SNAPSHOT" "$RESTORE_SOURCE"
    exit 0
fi

[[ "${RESTORE_CONFIRM:-}" == "$LXP_DEPLOYMENT_NAME" ]] \
    || backup_die "Restauration refusee : RESTORE_CONFIRM doit contenir exactement $LXP_DEPLOYMENT_NAME."

postgres_container="$LXP_DEPLOYMENT_NAME-db-pg"
mongo_container="$LXP_DEPLOYMENT_NAME-db-mongo"
app_container="$LXP_DEPLOYMENT_NAME-app"
ai_container="$LXP_DEPLOYMENT_NAME-ai"
ai_database_container="$LXP_DEPLOYMENT_NAME-db-ai"
worker_container="$LXP_DEPLOYMENT_NAME-dropout-worker"
mail_worker_container="$LXP_DEPLOYMENT_NAME-follow-up-mail-worker"
docker container inspect "$postgres_container" "$mongo_container" "$app_container" >/dev/null \
    || backup_die "La stack cible doit etre deployee avant une restauration."
backup_validate_upload_mount "$app_container"
if [[ "$ai_database_saved" == true ]]; then
    docker container inspect "$ai_database_container" >/dev/null \
        || backup_die "Le snapshot contient la base IA : deployez la couche IA avant de restaurer."
fi

# Remplace une base entiere. Vider le seul schema public laisserait les autres
# schemas, dont celui du marqueur Prisma, et pg_restore echouerait sur eux.
restore_postgres_database() {
    local container="$1" dump="$2"
    docker exec "$container" sh -eu -c '
        case "$POSTGRES_DB" in
            postgres | template0 | template1) echo "POSTGRES_DB designe une base systeme." >&2; exit 1 ;;
        esac
        dropdb --force -U "$POSTGRES_USER" --maintenance-db=postgres "$POSTGRES_DB"
        createdb -U "$POSTGRES_USER" --maintenance-db=postgres -T template0 "$POSTGRES_DB"
    '
    docker run --rm -v "$restore_volume:/restore:ro" "$BACKUP_HELPER_IMAGE" \
        cat "$dump" \
        | docker exec -i "$container" sh -eu -c \
            'pg_restore --exit-on-error --no-owner --no-privileges \
                -U "$POSTGRES_USER" -d "$POSTGRES_DB"'
}

printf 'Arret des services applicatifs...\n'
docker stop "$app_container" >/dev/null
for container in "$worker_container" "$mail_worker_container" "$ai_container"; do
    if docker container inspect "$container" >/dev/null 2>&1; then
        docker stop "$container" >/dev/null
    fi
done

printf 'Remplacement de PostgreSQL...\n'
restore_postgres_database "$postgres_container" "$database_path/postgresql.dump"
if [[ "$ai_database_saved" == true ]]; then
    printf 'Remplacement de la base IA...\n'
    restore_postgres_database "$ai_database_container" "$database_path/ai-postgresql.dump"
elif docker container inspect "$ai_database_container" >/dev/null 2>&1; then
    printf 'Attention : ce snapshot ne contient pas la base IA, elle reste inchangee.\n' >&2
fi

printf 'Remplacement de MongoDB...\n'
docker run --rm -v "$restore_volume:/restore:ro" "$BACKUP_HELPER_IMAGE" \
    cat "$database_path/mongodb.archive.gz" \
    | docker exec -i "$mongo_container" sh -eu -c \
        'mongorestore --quiet --drop --archive --gzip \
            --username "$MONGO_INITDB_ROOT_USERNAME" \
            --password "$MONGO_INITDB_ROOT_PASSWORD" \
            --authenticationDatabase admin \
            --nsInclude "$MONGO_INITDB_DATABASE.*"'

printf 'Remplacement des fichiers televerses...\n'
docker run --rm \
    -v "$restore_volume:/restore:ro" \
    -v "$DEPLOY_PATH/uploads:/destination" \
    "$BACKUP_HELPER_IMAGE" sh -eu -c "
        find /destination -mindepth 1 -maxdepth 1 -exec rm -rf -- {} +
        cp -a '$uploads_path/.' /destination/
    "

# Presents seulement si la sauvegarde incluait VictoriaLogs. Les fichiers
# existants ne sont jamais ecrases : une restauration ne doit pas faire perdre
# les journaux plus recents. Vector reindexe les fichiers qu'il n'a pas encore lus.
logs_path=/restore/source/logs
if docker run --rm -v "$restore_volume:/restore:ro" "$BACKUP_HELPER_IMAGE" \
    test -d "$logs_path"; then
    printf 'Restauration des journaux applicatifs (sans ecraser les fichiers existants)...\n'
    docker run --rm \
        -v "$restore_volume:/restore:ro" \
        -v "$DEPLOY_PATH/logs:/destination" \
        "$BACKUP_HELPER_IMAGE" sh -eu -c '
            cd /restore/source/logs
            find . -type f | while IFS= read -r file; do
                [ -e "/destination/$file" ] && continue
                mkdir -p "/destination/$(dirname "$file")"
                cp -a "$file" "/destination/$file"
            done
        '
fi

if docker container inspect "$ai_container" >/dev/null 2>&1; then
    printf 'Reprovisionnement de la couche IA...\n'
    docker start "$ai_container" >/dev/null
    backup_wait_for_healthy "$ai_container" 120 \
        || backup_die "Le service IA n'est pas redevenu disponible. L'application reste arretee."
    docker exec "$ai_container" python -m app.db_provision
fi

printf 'Redemarrage de l application...\n'
docker start "$app_container" >/dev/null
backup_wait_for_healthy "$app_container" 120 \
    || backup_die "L'application n'est pas redevenue disponible apres restauration."
for container in "$worker_container" "$mail_worker_container"; do
    if docker container inspect "$container" >/dev/null 2>&1; then
        docker start "$container" >/dev/null
    fi
done
printf 'Restauration du snapshot %s terminee depuis %s.\n' "$RESTORE_SNAPSHOT" "$RESTORE_SOURCE"
