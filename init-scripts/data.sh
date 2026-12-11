#!/usr/bin/env bash
# Opérations sur les données locales, partagées par `init`, `clean` et `reset`.
# À sourcer après ui.sh et compose.sh, puis à appeler depuis le dossier api.

# Supprime les fichiers liés aux données. La personnalisation de l'instance en
# fait partie : la conserver ferait croire à une nouvelle instance que
# l'onboarding root est déjà terminé.
remove_data_files() {
  info "Suppression des fichiers d'activités"
  rm ./uploads/activities/* 2> /dev/null
  rm ./uploads/activities/files/* 2> /dev/null
  rm ./uploads/activities/images/* 2> /dev/null
  rm ./uploads/activities/videos/* 2> /dev/null

  info "Réinitialisation de la personnalisation de l'instance"
  rm -f ./uploads/instance/instance-settings.json \
    ./uploads/instance/instance-logo.jpeg \
    ./uploads/instance/instance-color.txt
}

# restore_dump <dossier> : restaure PostgreSQL, MongoDB et les fichiers
# d'activités dans des bases vides et déjà migrées.
restore_dump() {
  local dump_dir="$1"

  # Restauration PostgreSQL
  if [[ -f "$dump_dir/dump-pgsql.sql" ]]; then
    info "Injection du dump PostgreSQL"
    # Prisma 7 exposait Course.dates comme une liste non nullable, mais sa DDL
    # PostgreSQL autorisait encore NULL. Prisma 8 aligne le stockage sur le type.
    # La restauration normalise ces anciennes lignes dans une transaction unique.
    lxp_compose exec -T -e PGPASSWORD="$POSTGRES_PASSWORD" db-pg \
      psql --single-transaction -v ON_ERROR_STOP=1 \
      -U "$POSTGRES_USER" -d "$POSTGRES_DB" \
      -c 'ALTER TABLE public."Course" ALTER COLUMN "dates" DROP NOT NULL' \
      -f - \
      -c 'UPDATE public."Course" SET "dates" = ARRAY[]::jsonb[] WHERE "dates" IS NULL; ALTER TABLE public."Course" ALTER COLUMN "dates" SET NOT NULL' \
      < "$dump_dir/dump-pgsql.sql" || { fail "Import SQL"; exit 1; }
  else
    warn "Aucun fichier $dump_dir/dump-pgsql.sql, import PostgreSQL ignoré"
  fi

  # Restauration MongoDB
  if [[ -d "$dump_dir/dump-mongo" ]]; then
    info "Injection du dump MongoDB"
    lxp_compose cp "$dump_dir/dump-mongo" db-mongo:/dump-mongo || { fail "Copie du dump Mongo"; exit 1; }
    lxp_compose exec -T db-mongo mongorestore --username "$MONGO_ADMIN_USERNAME" --password "$MONGO_ADMIN_PASSWORD" --authenticationDatabase admin --nsInclude="lxp.*" /dump-mongo || { fail "Import MongoDB"; exit 1; }
  else
    warn "Aucun dossier $dump_dir/dump-mongo, import MongoDB ignoré"
  fi

  info "Restauration des fichiers d'activités"
  if [[ -d "$dump_dir/activities" ]]; then
    mkdir -p ./uploads/
    rm -rf ./uploads/activities
    cp -R "$dump_dir/activities" ./uploads/ || { fail "Copie fichiers activités"; exit 1; }
    ok "Activités restaurées"
  else
    warn "Dossier $dump_dir/activities introuvable, restauration ignorée"
  fi
}
