#!/usr/bin/env bash
. ./deployment/database-urls.sh

readonly API_ENV_FILE="./api/.env"
readonly MAILER_DISABLED_KEY="MAILER_DISABLED"
restore_data=false
demo_mode=false
# Dossier des données à restaurer. Le jeu de démonstration vit à part et est
# versionné, contrairement aux dumps de travail qui restent locaux.
dump_dir="./dumps"

. ./init-scripts/ui.sh
. ./init-scripts/infisical.sh
. ./init-scripts/compose.sh
# Les scripts appelés ici n'affichent pas leur propre en-tête.
export ANDRIA_INIT=1

case "${1:-}" in
  "") ;;
  --with-data) restore_data=true ;;
  *)
    echo "Usage : npm run init [-- --with-data]"
    echo "La démonstration s'active avec la variable DEMO_MODE=true."
    exit 1
    ;;
esac

install_dependencies() {
  label="$1"
  directory="$2"
  shift 2

  if [[ -d "$directory/node_modules" ]] \
    && npm ls --depth=0 --prefix "$directory" > /dev/null 2>&1; then
    ok "Dépendances $label à jour"
    return
  fi

  info "Installation des dépendances $label"
  npm ci "$@" || { fail "Installation des dépendances $label"; exit 1; }
}

read_env_value() {
  key="$1"
  file="$2"
  value=$(grep -E "^${key}=" "$file" | tail -n 1 | cut -d'=' -f2-)
  value=${value#\"}
  value=${value%\"}
  printf '%s' "$value"
}

write_env_value() {
  key="$1"
  value="$2"
  file="$3"
  temporary_file="${file}.tmp"
  escaped_value=${value//\\/\\\\}
  escaped_value=${escaped_value//\"/\\\"}
  found=false
  : > "$temporary_file"

  while IFS= read -r line || [[ -n "$line" ]]; do
    case "$line" in
      "$key="*)
        printf '%s="%s"\n' "$key" "$escaped_value" >> "$temporary_file"
        found=true
        ;;
      *) printf '%s\n' "$line" >> "$temporary_file" ;;
    esac
  done < "$file"

  if [[ "$found" = false ]]; then
    printf '%s="%s"\n' "$key" "$escaped_value" >> "$temporary_file"
  fi
  mv "$temporary_file" "$file"
}

prompt_env_value() {
  key="$1"
  label="$2"
  secret="${3:-false}"
  file="$4"
  optional="${5:-false}"
  current_value=$(read_env_value "$key" "$file")

  while true; do
    if [[ -n "$current_value" ]]; then
      prompt="$key — $label [$current_value] : "
    else
      prompt="$key — $label : "
    fi

    if [[ "$secret" = true ]]; then
      read -r -s -p "$prompt" entered_value
      echo
    else
      read -r -p "$prompt" entered_value
    fi

    value="${entered_value:-$current_value}"
    if [[ -n "$value" ]] || [[ "$optional" = true ]]; then
      write_env_value "$key" "$value" "$file"
      return
    fi
    warn "Une valeur est requise pour $key"
  done
}

configure_development_mailer() {
  file="$1"
  if [[ ! -t 0 ]]; then
    fail "la configuration du mailer en développement nécessite un terminal interactif."
    exit 1
  fi

  while true; do
    read -r -p "Souhaitez-vous activer le mailer et obliger la vérification par mail des comptes utilisateurs ? [y/N] : " enable_mailer
    case "$enable_mailer" in
      o|O|oui|Oui|OUI|y|Y|yes|YES)
        # Conserver le mailer désactivé tant que sa configuration est incomplète.
        # Ainsi, une interruption relancera l'assistant au prochain `npm run init`.
        write_env_value "$MAILER_DISABLED_KEY" "true" "$file"
        break
        ;;
      ""|n|N|non|Non|NON|no|NO)
        write_env_value "$MAILER_DISABLED_KEY" "true" "$file"
        ok "Mailer désactivé : les comptes sont activés sans vérification par email."
        ok "Configuration enregistrée dans api/.env"
        return
        ;;
      *) echo "Répondez par y ou n." ;;
    esac
  done
  prompt_env_value "MAILER_EMAIL" "Compte email SMTP" false "$file"
  prompt_env_value "MAILER_PASSWORD" "Mot de passe SMTP" true "$file"
  prompt_env_value "MAILER_SMTP" "Serveur SMTP" false "$file"
  prompt_env_value "MAILER_DEV_RECIPIENT" "Destinataire des emails en développement" false "$file"
  prompt_env_value "MAILER_SMTP_PORT" "Port SMTP" false "$file"
  prompt_env_value "MAILER_FROM" "Expéditeur (nom et adresse)" false "$file"
  write_env_value "$MAILER_DISABLED_KEY" "false" "$file"
  ok "Configuration enregistrée dans api/.env"
}

configure_development_password() {
  file="$1"
  configured_password=$(read_env_value "DEV_TEMPORARY_USER_PASSWORD" "$file")
  if [[ "$(read_env_value "$MAILER_DISABLED_KEY" "$file")" != "true" ]] \
    || { [[ -n "$configured_password" ]] && [[ "$configured_password" != "false" ]]; }; then
    return
  fi

  if (( BASH_VERSINFO[0] >= 4 )); then
    read -r -e -i "Abcdef@123456" -p "DEV_TEMPORARY_USER_PASSWORD — Mot de passe temporaire des utilisateurs : " entered_password
  else
    read -r -e -p "DEV_TEMPORARY_USER_PASSWORD — Mot de passe temporaire des utilisateurs [Abcdef@123456] : " entered_password
  fi
  write_env_value "DEV_TEMPORARY_USER_PASSWORD" "${entered_password:-Abcdef@123456}" "$file"
}

development_mailer_needs_configuration() {
  file="$1"
  if [[ "$(read_env_value "$MAILER_DISABLED_KEY" "$file")" != "false" ]]; then
    return 0
  fi

  for key in MAILER_EMAIL MAILER_PASSWORD MAILER_SMTP MAILER_DEV_RECIPIENT MAILER_SMTP_PORT MAILER_FROM; do
    if [[ -z "$(read_env_value "$key" "$file")" ]]; then
      return 0
    fi
  done
  return 1
}

# Le service IA a besoin des deux clés Mistral. Les valeurs saisies ne sont
# jamais réaffichées. Un refus écrit DISABLE_AI_FEATURES=true : la question
# n'est plus posée au prochain `npm run init`.
configure_development_ai() {
  file="$1"
  if [[ "$(read_env_value "DEMO_MODE" "$file")" = "true" ]]; then
    info "Service IA non configuré en mode démonstration"
    return 0
  fi
  [[ -t 0 ]] || return 0

  while true; do
    read -r -p "Souhaitez-vous activer le service IA (clés Mistral requises) ? [y/N] : " enable_ai
    case "$enable_ai" in
      o|O|oui|Oui|OUI|y|Y|yes|YES)
        for key in MISTRAL_STUDENT_API_KEY MISTRAL_CONTENT_API_KEY; do
          ai_key=""
          while [[ -z "$ai_key" ]]; do
            read -r -s -p "$key : " ai_key
            echo
            [[ -n "$ai_key" ]] || warn "Une valeur est requise pour $key"
          done
          write_env_value "$key" "$ai_key" "$file"
        done
        write_env_value "DISABLE_AI_FEATURES" "false" "$file"
        ok "Service IA activé"
        info "L'image Docker Hub studiostep/lxp-ai est téléchargée au démarrage des conteneurs (docker login peut être requis)"
        return
        ;;
      ""|n|N|non|Non|NON|no|NO)
        write_env_value "DISABLE_AI_FEATURES" "true" "$file"
        ok "Service IA désactivé (DISABLE_AI_FEATURES=true dans api/.env)"
        return
        ;;
      *) warn "Réponse non reconnue, répondez par y ou n" ;;
    esac
  done
}

# api/.env existant : la question n'est posée que si l'IA n'a été ni
# configurée ni refusée.
development_ai_needs_configuration() {
  file="$1"
  [[ "$(read_env_value "DEMO_MODE" "$file")" != "true" ]] || return 1
  [[ "$(read_env_value "DISABLE_AI_FEATURES" "$file")" != "true" ]] || return 1
  [[ -z "$(read_env_value "MISTRAL_STUDENT_API_KEY" "$file")" ]] \
    || [[ -z "$(read_env_value "MISTRAL_CONTENT_API_KEY" "$file")" ]]
}

# DEMO_MODE décide du jeu de données : il est lu avant tout nettoyage, depuis
# l'environnement (Infisical compris) puis api/.env.
detect_demo_mode() {
  value="${DEMO_MODE:-}"
  if [[ -z "$value" ]] && [[ -f "$API_ENV_FILE" ]]; then
    value=$(read_env_value "DEMO_MODE" "$API_ENV_FILE")
  fi
  [[ "$value" = "true" ]] || return 0

  demo_mode=true
  restore_data=true
  dump_dir="./dumps/demo"
}

configure_demo_environment() {
  [[ "$demo_mode" = true ]] || return 0

  if infisical_enabled; then
    for key in DEMO_ADMIN_EMAIL DEMO_STUDENT_EMAIL; do
      if [[ -z "${!key:-}" ]]; then
        fail "$key doit être renseignée dans Infisical pour initialiser la démo."
        return 1
      fi
    done
    return 0
  fi

  for key in DEMO_ADMIN_EMAIL DEMO_STUDENT_EMAIL; do
    if [[ -z "$(read_env_value "$key" "$API_ENV_FILE")" ]]; then
      if [[ ! -t 0 ]]; then
        fail "$key doit être renseignée dans api/.env pour initialiser la démo sans terminal interactif."
        return 1
      fi
      prompt_env_value "$key" "Adresse du compte de démonstration" false "$API_ENV_FILE"
    fi
  done
}

# Avec Infisical, rien n'est saisi ni écrit : on indique seulement ce qui a été
# reçu pour que l'absence du service IA ne soit pas silencieuse.
report_infisical_ai() {
  if [[ "${DEMO_MODE:-false}" = "true" ]]; then
    info "Service IA désactivé en mode démonstration"
  elif [[ "${DISABLE_AI_FEATURES:-false}" = "true" ]]; then
    info "Service IA désactivé par Infisical (DISABLE_AI_FEATURES=true)"
  elif [[ -n "${MISTRAL_STUDENT_API_KEY:-}" ]] && [[ -n "${MISTRAL_CONTENT_API_KEY:-}" ]]; then
    ok "Service IA activé : clés Mistral fournies par Infisical"
  else
    warn "Service IA non démarré : MISTRAL_STUDENT_API_KEY et MISTRAL_CONTENT_API_KEY sont absentes d'Infisical"
    info "Ajoutez-les dans le dossier /runtime, ou définissez DISABLE_AI_FEATURES=true pour couper l'IA"
  fi
}

configure_development_env() {
  file="$1"
  environment=$(read_env_value "ENVIRONMENT" "$file")
  if [[ "$environment" != "development" ]]; then
    return
  fi
  if [[ ! -t 0 ]]; then
    fail "la création de api/.env en développement nécessite un terminal interactif."
    exit 1
  fi

  step "Services de développement"
  prompt_env_value "UNSPLASH_ACCESS_KEY" "Clé d'accès Unsplash (optionnel)" false "$file" true
  configure_development_mailer "$file"
  configure_development_password "$file"
  step "Service IA"
  configure_development_ai "$file"
}

# Infisical est facultatif : sans lui, les variables viennent de api/.env.
# La question n'est posée qu'une fois, à la première configuration.
configure_infisical() {
  [[ ! -f "$API_ENV_FILE" ]] && [[ ! -f "$INFISICAL_LOCAL_CONFIG" ]] && [[ -t 0 ]] || return 0

  read -r -p "Utiliser Infisical pour les variables d'environnement ? [y/N] : " use_infisical
  case "$use_infisical" in
    o|O|oui|Oui|OUI|y|Y|yes|YES) ;;
    *) return 0 ;;
  esac

  infisical_load_config
  read -r -p "Identifiant du projet Infisical : " project_id
  [[ -n "$project_id" ]] || { warn "Identifiant vide, Infisical ignoré"; return 0; }
  read -r -p "Domaine Infisical [$INFISICAL_DOMAIN] : " entered_domain
  read -r -p "Environnement [$INFISICAL_ENVIRONMENT] : " entered_environment
  infisical_write_config "${entered_domain:-$INFISICAL_DOMAIN}" "$project_id" \
    "${entered_environment:-$INFISICAL_ENVIRONMENT}" "$INFISICAL_SECRET_PATHS"
  ok "Configuration enregistrée dans $INFISICAL_LOCAL_CONFIG (ignoré par Git)"

  info "Téléchargement de la CLI Infisical (conteneur $INFISICAL_IMAGE)"
  docker pull "$INFISICAL_IMAGE" > /dev/null || { fail "Image Infisical"; exit 1; }
  if ! infisical_export_secrets > /dev/null 2>&1; then
    info "Connexion à Infisical requise"
    infisical_login || { rm -f "$INFISICAL_LOCAL_CONFIG"; fail "Authentification Infisical"; exit 1; }
    infisical_export_secrets > /dev/null || { rm -f "$INFISICAL_LOCAL_CONFIG"; fail "Lecture des secrets Infisical"; exit 1; }
  fi
  ok "Secrets Infisical accessibles"
  info "Session expirée ou autre compte : npm run infisical:login."
  info "Documentation : README.md (encadré « Infisical, facultatif ») et deployment/README.md (« Préparer Infisical »)"
}

configure_infisical
if infisical_enabled; then
  load_secrets || { fail "Chargement des secrets Infisical"; exit 1; }
fi
detect_demo_mode

if [[ "$demo_mode" = true ]]; then init_mode="démonstration"
elif [[ "$restore_data" = true ]]; then init_mode="avec données"
else init_mode="installation à partir de zéro"; fi
box "$c_cyan$c_bold" "ANDRIA  Initialisation du projet" "Mode : $init_mode"
show_cancel_hint

# --with-data et la démonstration restaurent dans des bases vides : sans nettoyage, le dump
# échoue sur les clés déjà présentes. Seule l'installation simple propose en plus
# de récupérer une sauvegarde locale.
requested_restore=$restore_data

if [[ "$requested_restore" = true ]]; then
  if [[ -t 0 ]] && has_project_volumes; then
    echo
    warn "La restauration remplace toutes les données existantes"
    read -r -p "Êtes-vous sûr de réinitialiser les volumes des conteneurs ? [y/N] : " confirm_reset
    if [[ ! "$confirm_reset" =~ ^[Yy]$ ]]; then
      echo "Initialisation annulée, aucune donnée supprimée."
      exit 0
    fi
  fi

  step "Nettoyage des données existantes"
  ./init-scripts/clean-project-data.sh || { fail "Nettoyage des données"; exit 1; }
else
  # Une sauvegarde locale (npm run dump) permet de proposer sa récupération.
  # Sans terminal interactif, le nettoyage reste automatique comme avant.
  work_dump_dir="./api/dumps"
  has_backup=false
  if [[ -f "$work_dump_dir/dump-pgsql.sql" ]] || [[ -d "$work_dump_dir/dump-mongo" ]]; then
    has_backup=true
  fi

  # Sans volume Docker existant, il n'y a aucune donnée à perdre : pas de question.
  if [[ -t 0 ]] && has_project_volumes; then
    echo
    if [[ "$has_backup" = true ]]; then
      warn "Une sauvegarde de données a été détectée dans api/dumps"
      read -r -p "Supprimer toutes les données existantes ? [y/N] (N : récupérer les données sauvegardées) : " wipe_data
      if [[ ! "$wipe_data" =~ ^[Yy]$ ]]; then
        # Les volumes sont tout de même recréés : la restauration cible des bases vides.
        restore_data=true
        init_mode="avec données (sauvegarde récupérée)"
        info "Les données sauvegardées seront récupérées"
      fi
    else
      warn "Aucune sauvegarde réalisée"
      read -r -p "Êtes-vous sûr de réinitialiser les volumes des conteneurs ? [y/N] : " confirm_reset
      if [[ ! "$confirm_reset" =~ ^[Yy]$ ]]; then
        echo "Initialisation annulée, aucune donnée supprimée."
        exit 0
      fi
    fi
  fi

  step "Nettoyage des données existantes"
  ./init-scripts/clean-project-data.sh || { fail "Nettoyage des données"; exit 1; }
fi

install_dependencies "racine" "." --ignore-scripts
install_dependencies "API" "api" --prefix api
install_dependencies "frontend" "front" --prefix front

step "Configuration de l'environnement"
api_env_created=false
if infisical_enabled; then
  info "Variables fournies par Infisical (environnement $(infisical_load_config; echo "$INFISICAL_ENVIRONMENT")), api/.env non utilisé"
elif [[ ! -f "$API_ENV_FILE" ]]; then
  if grep -q '^ENVIRONMENT=development' ./api/env.example && [[ ! -t 0 ]]; then
    fail "la création de api/.env en développement nécessite un terminal interactif."
    exit 1
  fi
  cp ./api/env.example "$API_ENV_FILE" || { fail "Copie des variables d'environnement"; exit 1; }
  api_env_created=true
fi
configure_demo_environment || exit 1
if infisical_enabled; then
  step "Service IA"
  report_infisical_ai
fi
if [[ "$api_env_created" = true ]]; then
  configure_development_env "$API_ENV_FILE"
fi
if [[ "$api_env_created" = false ]] && [[ -f "$API_ENV_FILE" ]] \
  && [[ "$(read_env_value "ENVIRONMENT" "$API_ENV_FILE")" = "development" ]] \
  && development_mailer_needs_configuration "$API_ENV_FILE"; then
  step "Mailer de développement"
  configure_development_mailer "$API_ENV_FILE"
  configure_development_password "$API_ENV_FILE"
fi
if [[ "$api_env_created" = false ]] && ! infisical_enabled && [[ -f "$API_ENV_FILE" ]] \
  && [[ "$(read_env_value "ENVIRONMENT" "$API_ENV_FILE")" = "development" ]] \
  && development_ai_needs_configuration "$API_ENV_FILE"; then
  step "Service IA"
  configure_development_ai "$API_ENV_FILE"
fi
cp ./front/env.example ./front/.env || { fail "Copie des variables d'environnement"; exit 1; }

# Prisma a besoin de DATABASE_URL, mais le développeur ne conserve que les
# identifiants dans api/.env. La valeur n'existe que dans ce processus.
export_host_database_env

if has_legacy_volumes; then
  warn "Les volumes de l'ancien Compose (projet lxp-api) ne sont plus utilisés."
  info "Pour les récupérer : $(cmd "npm run dump") avec l'ancienne version, puis $(cmd "docker volume rm lxp-api_pg2 lxp-api_pg_ai lxp-api_mongo2")"
fi

step_cmd "Conteneurs Docker"
start_local_services || { fail "Démarrage des containers"; lxp_compose logs --tail=80; exit 1; }

# Naviguer vers le repertoire api pour la suite
cd api

step_cmd "Contrat Prisma"
npx --no-install prisma contract emit || { fail "Émission du contrat Prisma"; exit 1; }

step_cmd "Migrations"
npx --no-install prisma db migrate --to current || { fail "Migrations"; exit 1; }

if [[ "$restore_data" = true ]]; then
  step_cmd "Restauration des données"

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
fi

if [[ "$demo_mode" = true ]]; then
  step_cmd "Comptes de démonstration"
  npm run demo:seed || { fail "Comptes de démonstration"; exit 1; }
fi

step_cmd "Triggers du serveur IA"
npm run notify-triggers || { fail "Notification des triggers"; exit 1; }

close_step
echo
if [[ "$demo_mode" = true ]]; then
  box "$c_green$c_bold" "TERMINÉ  Instance de démonstration ANDRIA prête"
elif [[ "$restore_data" = true ]]; then
  box "$c_green$c_bold" "TERMINÉ  ANDRIA configuré avec les données restaurées"
else
  box "$c_green$c_bold" "TERMINÉ  ANDRIA configuré"
fi
cd ..

# Installation à partir de zéro : aucun compte n'existe encore, la clé du premier
# administrateur est générée directement. Un échec n'annule pas l'initialisation.
if [[ "$demo_mode" = false ]] && [[ "$restore_data" = false ]]; then
  if npm run generate-activation-key; then
    info "Nouvelle clé si celle-ci expire : $(cmd "npm run generate-activation-key")"
  else
    warn "La clé d'activation n'a pas pu être générée"
    info "Réessayer à la racine du projet : $(cmd "npm run generate-activation-key")"
  fi
fi

# Les journaux sont indisponibles en démonstration : le mode coupe la route
# côté API, inutile alors de proposer de les démarrer.
show_observability_hint() {
  [[ "$demo_mode" = false ]] || return 0
  info "Journaux (facultatif) : $(cmd "npm run observability:dev") à la racine du projet"
  info "Puis dans api/.env : $(cmd "OBSERVABILITY_ENABLED=true"), $(cmd "OBSERVABILITY_URL=http://localhost:9428") et $(cmd "DEMO_MODE=false")"
  info "Arrêt : $(cmd "npm run observability:dev:down")"
}

if [[ ! -t 0 ]]; then
  info "Prochaine étape : lancer $(cmd "npm run dev") à la racine du projet"
  show_observability_hint
  exit 0
fi

while true; do
  read -r -p "Voulez-vous lancer le serveur de développement maintenant ? [y/N] : " start_dev
  case "$start_dev" in
    o|O|oui|Oui|OUI|y|Y|yes|YES)
      show_observability_hint
      exec npm run dev
      ;;
    ""|n|N|non|Non|NON|no|NO)
      info "Lancer $(cmd "npm run dev") plus tard à la racine du projet"
      show_observability_hint
      break
      ;;
    *) echo "Répondez par y ou n." ;;
  esac
done
