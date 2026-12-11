#!/usr/bin/env bash
# Réinitialise les données locales sans recréer les conteneurs ni les volumes,
# réinstaller les dépendances ou reconfigurer l'environnement.
cd "$(dirname "$0")/.." || exit 1
. ./init-scripts/ui.sh
. ./init-scripts/infisical.sh
. ./init-scripts/compose.sh
. ./init-scripts/data.sh

box "$c_cyan$c_bold" "ANDRIA  Réinitialisation des données" "Bases de données et fichiers d'activités"
show_cancel_hint

load_secrets || { fail "Chargement des secrets Infisical"; exit 1; }
export_host_database_env

running_services=$(lxp_compose ps --status running --services) \
  || { fail "Lecture de l'état des conteneurs"; exit 1; }
is_running() { grep -qx "$1" <<< "$running_services"; }

if ! is_running db-pg || ! is_running db-mongo; then
  fail "Les bases ne sont pas démarrées"
  info "Les démarrer avec $(cmd "npm run services:up"), puis relancer $(cmd "npm run reset")"
  exit 1
fi

if [[ -t 0 ]]; then
  echo
  if [[ -f ./api/dumps/dump-pgsql.sql ]] || [[ -d ./api/dumps/dump-mongo ]]; then
    info "Une sauvegarde est disponible dans api/dumps"
  else
    warn "Aucune sauvegarde réalisée (npm run dump)"
  fi
  read -r -p "Supprimer toutes les données du projet ? [y/N] : " confirm_reset
  if [[ ! "$confirm_reset" =~ ^[Yy]$ ]]; then
    echo "Réinitialisation annulée, aucune donnée supprimée."
    exit 0
  fi
fi

step_cmd "Suppression des données"

info "PostgreSQL"
# --force coupe les connexions ouvertes par l'API et le service IA.
lxp_compose exec -T -e PGPASSWORD="$POSTGRES_PASSWORD" db-pg \
  dropdb --force --if-exists -U "$POSTGRES_USER" "$POSTGRES_DB" \
  || { fail "Suppression de la base PostgreSQL"; exit 1; }
lxp_compose exec -T -e PGPASSWORD="$POSTGRES_PASSWORD" db-pg \
  createdb -U "$POSTGRES_USER" "$POSTGRES_DB" \
  || { fail "Création de la base PostgreSQL"; exit 1; }

info "MongoDB"
# Les documents sont supprimés mais pas les collections : une API déjà lancée
# ne recréerait les index qu'à son prochain démarrage. Seul unique_root_user est
# supprimé, car il cible l'identifiant de l'ancien rôle root.
lxp_compose exec -T db-mongo mongosh "$MONGO_DATABASE" --quiet \
  --username "$MONGO_ADMIN_USERNAME" --password "$MONGO_ADMIN_PASSWORD" \
  --authenticationDatabase admin \
  --eval 'db.getCollectionNames().filter((name) => !name.startsWith("system.")).forEach((name) => { const collection = db.getCollection(name); collection.deleteMany({}); if (collection.getIndexes().some((index) => index.name === "unique_root_user")) collection.dropIndex("unique_root_user"); })' \
  || { fail "Suppression des données MongoDB"; exit 1; }

# Les tables sont vidées sans être supprimées : le schéma appartient au service IA.
if is_running db-ai; then
  info "Base du service IA"
  lxp_compose exec -T -e PGPASSWORD="$ANDRIA_POSTGRES_PASSWORD" db-ai \
    psql -v ON_ERROR_STOP=1 -q -U "$ANDRIA_POSTGRES_USER" -d "$ANDRIA_POSTGRES_DB" <<'SQL' || { fail "Suppression des données IA"; exit 1; }
DO $$
DECLARE tables text;
BEGIN
  SELECT string_agg(format('%I.%I', schemaname, tablename), ', ') INTO tables
    FROM pg_tables
    WHERE schemaname NOT IN ('pg_catalog', 'information_schema')
      AND tablename NOT IN ('alembic_version', '_prisma_migrations');
  IF tables IS NOT NULL THEN
    EXECUTE 'TRUNCATE ' || tables || ' RESTART IDENTITY CASCADE';
  END IF;
END $$;
SQL
else
  warn "Base du service IA arrêtée, ses données sont conservées"
fi

cd api || { fail "Dossier api introuvable"; exit 1; }
remove_data_files

step_cmd "Migrations"
npx --no-install prisma contract emit || { fail "Émission du contrat Prisma"; exit 1; }
npx --no-install prisma db migrate --to current || { fail "Migrations"; exit 1; }

# Comme `npm run init`, une démonstration repart de son jeu de données.
if [[ "${DEMO_MODE:-false}" = "true" ]]; then
  step_cmd "Données de démonstration"
  restore_dump "./dumps/demo"
  npm run demo:seed || { fail "Comptes de démonstration"; exit 1; }
fi

step_cmd "Triggers du serveur IA"
npm run notify-triggers || { fail "Notification des triggers"; exit 1; }

close_step
echo
box "$c_green$c_bold" "TERMINÉ  Données réinitialisées"
cd ..

# Plus aucun compte n'existe : la clé du premier administrateur est régénérée.
if [[ "${DEMO_MODE:-false}" != "true" ]]; then
  if ! npm run generate-activation-key; then
    warn "La clé d'activation n'a pas pu être générée"
    info "Réessayer à la racine du projet : $(cmd "npm run generate-activation-key")"
  fi
fi
