#!/usr/bin/env bash
# Vérifie la copie initiale des modèles de prédiction. Nécessite Docker et
# l'image IA (LXP_AI_IMAGE, LXP_AI_IMAGE_TAG).

set -euo pipefail

repository_root="$(CDPATH='' cd -- "$(dirname -- "$0")/../.." && pwd)"
temporary_dir="$(mktemp -d "${TMPDIR:-/tmp}/lxp-ai-models-tests.XXXXXX")"
project="lxp-ai-models-test-$$"
champion="data/indicators/models/target_outcome/latest.joblib"

fail() {
    printf 'ECHEC: %s\n' "$*" >&2
    exit 1
}

# Les autres services ne sont pas lancés, mais Compose interpole leurs variables.
variables="DATABASE_URL MONGO_LOCAL_URL SECRET REGISTER_SECRET PORT ENVIRONMENT
    FRONT_URL UNSPLASH_ACCESS_KEY DOCKER_IA_AUTH_SECRET ANDRIA_AI_DB_URL
    LXP_DB_URL LXP_PUBLIC_BASE MISTRAL_STUDENT_API_KEY MISTRAL_CONTENT_API_KEY
    POSTGRES_USER POSTGRES_PASSWORD POSTGRES_DB MONGO_ADMIN_USERNAME
    MONGO_ADMIN_PASSWORD MONGO_DATABASE ANDRIA_POSTGRES_USER
    ANDRIA_POSTGRES_PASSWORD ANDRIA_POSTGRES_DB"
for variable in $variables; do
    export "$variable=test"
done
export DEPLOY_PATH="$temporary_dir" LXP_DEPLOYMENT_NAME="$project"

compose() {
    docker compose --project-directory "$repository_root/deployment" -p "$project" \
        -f "$repository_root/deployment/compose.yml" \
        -f "$repository_root/deployment/ai.compose.yml" "$@"
}

cleanup() {
    compose rm -fs ai-models-init >/dev/null 2>&1 || true
    rm -rf -- "$temporary_dir"
}
trap cleanup EXIT

seed() {
    compose run --rm --no-deps --pull never ai-models-init
}

mkdir -p "$temporary_dir/data"
seed
[[ -s "$temporary_dir/$champion" ]] || fail "le modele n'est pas copie sur une instance neuve"
[[ -s "$temporary_dir/data/indicators/models/registry.json" ]] || fail "le registre n'est pas copie"

printf 'modele local' >"$temporary_dir/$champion"
seed
[[ "$(cat "$temporary_dir/$champion")" == 'modele local' ]] || fail "un modele present a ete remplace"

# Dossier distinct : le partage de fichiers de Docker sur macOS peut montrer
# avec retard au conteneur une suppression faite sur l'hôte.
export DEPLOY_PATH="$temporary_dir/partiel"
mkdir -p "$DEPLOY_PATH/data/indicators/models"
printf 'registre local' >"$DEPLOY_PATH/data/indicators/models/registry.json"
seed
[[ -s "$DEPLOY_PATH/$champion" ]] || fail "le modele manquant n'est pas copie"
[[ "$(cat "$DEPLOY_PATH/data/indicators/models/registry.json")" == 'registre local' ]] \
    || fail "un fichier present a ete remplace"

printf 'Copie initiale des modeles : OK\n'
