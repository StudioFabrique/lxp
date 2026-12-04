#!/usr/bin/env bash
# Sauvegarde puis restaure une stack factice deja initialisee, avec de vraies
# bases et un depot Restic local. Necessite Docker ; aucune donnee reelle.

set -euo pipefail

repository_root="$(CDPATH='' cd -- "$(dirname -- "$0")/../.." && pwd)"
backup_script="$repository_root/deployment/backup.sh"
restore_script="$repository_root/deployment/restore.sh"
# shellcheck source=deployment/backup-common.sh
source "$repository_root/deployment/backup-common.sh"

stack="lxp-restore-test-$$"
temporary_dir="$(mktemp -d "${TMPDIR:-/tmp}/lxp-restore-tests.XXXXXX")"
data_dir="$temporary_dir/data"
repository="$temporary_dir/repository"
containers=("$stack-app" "$stack-dropout-worker" "$stack-ai" "$stack-db-pg" "$stack-db-ai" "$stack-db-mongo")

cleanup() {
    status=$?
    trap - EXIT INT TERM
    docker rm -f -v "${containers[@]}" >/dev/null 2>&1 || true
    # Restic ecrit en root dans le depot : la suppression passe par un conteneur.
    docker run --rm -v "$temporary_dir:/target" "$BACKUP_HELPER_IMAGE" \
        sh -c 'rm -rf /target/* /target/.[!.]*' >/dev/null 2>&1 || true
    rm -rf -- "$temporary_dir"
    exit "$status"
}
trap cleanup EXIT INT TERM

fail() {
    printf 'ECHEC: %s\n' "$*" >&2
    exit 1
}

pg() {
    docker exec -i "$stack-$1" psql -q -At -v ON_ERROR_STOP=1 -U lxp -d lxp -c "$2"
}

mongo() {
    docker exec "$stack-db-mongo" mongosh --quiet -u root -p test \
        --authenticationDatabase admin lxp --eval "$1"
}

wait_until() {
    local description="$1"
    shift
    for _ in $(seq 1 60); do
        "$@" >/dev/null 2>&1 && return 0
        sleep 2
    done
    fail "$description"
}

run_script() {
    env \
        LXP_DEPLOYMENT_NAME="$stack" DEPLOY_PATH="$data_dir" TMPDIR="$temporary_dir" \
        BACKUP_LOCAL_ENABLED=true BACKUP_LOCAL_REPOSITORY="$repository" \
        BACKUP_EXTERNAL_VOLUME_ENABLED=false BACKUP_S3_ENABLED=false \
        BACKUP_RESTIC_PASSWORD=test DEPLOY_SSH_HOST= \
        "$@"
}

mkdir -p "$data_dir/uploads" "$data_dir/logs" "$repository"
printf 'original\n' > "$data_dir/uploads/document.txt"

for image in "$BACKUP_HELPER_IMAGE" "$BACKUP_POSTGRES_IMAGE" "$BACKUP_PGVECTOR_IMAGE" "$BACKUP_MONGO_IMAGE"; do
    docker image inspect "$image" >/dev/null 2>&1 || docker pull -q "$image" >/dev/null
done

printf 'Preparation de la stack factice %s...\n' "$stack"
for database in db-pg db-ai; do
    image="$BACKUP_POSTGRES_IMAGE"
    [[ "$database" != db-ai ]] || image="$BACKUP_PGVECTOR_IMAGE"
    docker run -d --name "$stack-$database" \
        -e POSTGRES_USER=lxp -e POSTGRES_PASSWORD=test -e POSTGRES_DB=lxp \
        "$image" >/dev/null
done
docker run -d --name "$stack-db-mongo" \
    -e MONGO_INITDB_ROOT_USERNAME=root -e MONGO_INITDB_ROOT_PASSWORD=test \
    -e MONGO_INITDB_DATABASE=lxp "$BACKUP_MONGO_IMAGE" >/dev/null
docker run -d --name "$stack-app" -v "$data_dir/uploads:/app/api/dist/uploads" \
    "$BACKUP_HELPER_IMAGE" sleep 3600 >/dev/null
docker run -d --name "$stack-dropout-worker" "$BACKUP_HELPER_IMAGE" sleep 3600 >/dev/null
# Le faux service IA accepte `python -m app.db_provision`.
docker run -d --name "$stack-ai" "$BACKUP_HELPER_IMAGE" \
    sh -c 'printf "#!/bin/sh\n" > /bin/python; chmod +x /bin/python; exec sleep 3600' >/dev/null

for database in db-pg db-ai; do
    wait_until "$database indisponible" \
        docker exec "$stack-$database" pg_isready -h 127.0.0.1 -U lxp -d lxp
done
# Meme precaution que pour PostgreSQL : le serveur d'initialisation de MongoDB
# n'ecoute que sur la boucle locale.
wait_until "db-mongo indisponible" docker exec "$stack-db-mongo" sh -c \
    'mongosh --quiet --host "$(hostname -i)" -u root -p test --authenticationDatabase admin --eval "db.adminCommand(\"ping\")"'

# Comme Prisma 8, le marqueur de migration vit hors du schema public.
pg db-pg "CREATE SCHEMA prisma_contract;
    CREATE TABLE prisma_contract.marker (hash text);
    INSERT INTO prisma_contract.marker VALUES ('initial');
    CREATE TABLE public.course (title text);
    INSERT INTO public.course VALUES ('cours fictif');"
pg db-ai "CREATE EXTENSION vector;
    CREATE TABLE andria_memory (id bigserial PRIMARY KEY, message text);
    CREATE TABLE andria_window (embedding vector(3));
    CREATE INDEX ON andria_window USING hnsw (embedding vector_cosine_ops);
    INSERT INTO andria_memory (message) VALUES ('conversation fictive');
    INSERT INTO andria_window VALUES ('[1,2,3]');"
mongo 'db.notes.insertOne({ title: "note fictive" })' >/dev/null

printf 'Sauvegarde...\n'
run_script BACKUP_REASON=manual "$backup_script" > "$temporary_dir/backup.log" 2>&1 \
    || { cat "$temporary_dir/backup.log" >&2; fail "la sauvegarde a echoue"; }
snapshot="$(
    docker run --rm -e RESTIC_PASSWORD=test -v "$repository:/repository" \
        "$BACKUP_RESTIC_IMAGE" -r /repository snapshots --json \
        | grep -o '"short_id":"[a-f0-9]*"' | head -n 1 | cut -d '"' -f 4
)"
[[ -n "$snapshot" ]] || fail "aucun snapshot cree"

# La base cible diverge du snapshot : donnees, marqueur et objets ajoutes.
pg db-pg "UPDATE prisma_contract.marker SET hash = 'plus recent';
    DELETE FROM public.course;
    CREATE SCHEMA ajout; CREATE TABLE ajout.residu (id int);"
pg db-ai "DELETE FROM andria_memory;"
mongo 'db.notes.deleteMany({})' >/dev/null
printf 'modifie\n' > "$data_dir/uploads/document.txt"

printf 'Restauration sur la stack deja initialisee...\n'
run_script RESTORE_SOURCE=local RESTORE_SNAPSHOT="$snapshot" RESTORE_CONFIRM="$stack" \
    "$restore_script" restore > "$temporary_dir/restore.log" 2>&1 \
    || { cat "$temporary_dir/restore.log" >&2; fail "la restauration a echoue"; }

[[ "$(pg db-pg 'SELECT title FROM public.course')" == 'cours fictif' ]] \
    || fail "les donnees PostgreSQL ne sont pas restaurees"
[[ "$(pg db-pg 'SELECT hash FROM prisma_contract.marker')" == initial ]] \
    || fail "le marqueur Prisma n'est pas restaure"
[[ -z "$(pg db-pg "SELECT 1 FROM pg_namespace WHERE nspname = 'ajout'")" ]] \
    || fail "des objets posterieurs au snapshot subsistent"
[[ "$(pg db-ai 'SELECT message FROM andria_memory')" == 'conversation fictive' ]] \
    || fail "la base IA n'est pas restauree"
[[ "$(pg db-ai 'SELECT embedding FROM andria_window')" == '[1,2,3]' ]] \
    || fail "les vecteurs de la base IA ne sont pas restaures"
[[ "$(mongo 'db.notes.countDocuments()')" == 1 ]] \
    || fail "MongoDB n'est pas restaure"
[[ "$(cat "$data_dir/uploads/document.txt")" == original ]] \
    || fail "les fichiers televerses ne sont pas restaures"
for container in app dropout-worker ai; do
    [[ "$(docker inspect --format '{{.State.Running}}' "$stack-$container")" == true ]] \
        || fail "le conteneur $container n'est pas redemarre"
done

printf 'Test de restauration: OK\n'
