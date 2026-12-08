#!/usr/bin/env bash
# Secrets de développement via Infisical, facultatif. À sourcer depuis la racine.
#
# Le mode est actif quand `infisical.local.env` existe (fichier ignoré par Git,
# créé par `npm run init`). Sans lui, les variables viennent de api/.env et le
# projet n'a besoin d'aucun compte Infisical.
#
# La CLI Infisical tourne dans le conteneur officiel `infisical/cli` : rien à
# installer sur la machine. En local, la connexion se fait avec le compte
# personnel ; la session reste dans un volume Docker. Les pipelines ne passent
# pas par ce fichier.

INFISICAL_LOCAL_CONFIG="./infisical.local.env"
INFISICAL_IMAGE="${INFISICAL_IMAGE:-infisical/cli:0.45.14}"
INFISICAL_SESSION_VOLUME="lxp-infisical"

# LXP_INFISICAL_SKIPPED : repli sur api/.env choisi pour la commande en cours,
# hérité par les scripts qu'elle lance pour ne pas reposer la question.
infisical_enabled() {
  [[ "${LXP_INFISICAL_SKIPPED:-}" != "true" ]] && [[ -f "$INFISICAL_LOCAL_CONFIG" ]]
}

# Lit le fichier sans l'exécuter : seules les clés connues sont retenues.
infisical_load_config() {
  INFISICAL_DOMAIN="https://eu.infisical.com"
  INFISICAL_ENVIRONMENT="local"
  INFISICAL_SECRET_PATHS="/runtime /mailer"
  INFISICAL_PROJECT_ID=""
  [[ -f "$INFISICAL_LOCAL_CONFIG" ]] || return 0
  while IFS='=' read -r key value || [[ -n "$key" ]]; do
    value=${value%\"}; value=${value#\"}
    case "$key" in
      INFISICAL_DOMAIN|INFISICAL_ENVIRONMENT|INFISICAL_SECRET_PATHS|INFISICAL_PROJECT_ID)
        printf -v "$key" '%s' "$value" ;;
      *) ;;
    esac
  done < "$INFISICAL_LOCAL_CONFIG"
}

# infisical_cli <arguments> : exécute la CLI dans le conteneur, avec la session.
# Sans entrée : une session absente ou expirée échoue au lieu d'attendre une saisie.
infisical_cli() {
  docker run --rm -v "$INFISICAL_SESSION_VOLUME:/root" \
    -e INFISICAL_DISABLE_UPDATE_CHECK=true \
    "$INFISICAL_IMAGE" "$@" < /dev/null
}

# Propose la connexion par le navigateur (par défaut) ou dans le terminal.
infisical_login() {
  infisical_load_config
  [[ -t 0 ]] || { echo "Un terminal interactif est nécessaire." >&2; return 1; }
  echo "Comment vous connecter à Infisical ?"
  echo "  1  Navigateur : e-mail, Google ou SSO"
  echo "  2  Terminal : e-mail et mot de passe"
  read -r -p "Votre choix [1] : " choice || return 1
  local mode=""
  case "${choice:-1}" in
    1)
      echo
      echo "Ouvrez l'adresse affichée ci-dessous et connectez-vous."
      echo "Le navigateur ne peut pas toujours joindre le conteneur : copiez alors le"
      echo "jeton qu'il affiche et collez-le ici."
      ;;
    2) mode=--interactive ;;
    *) echo "Choix inconnu : répondez 1 ou 2." >&2; return 1 ;;
  esac
  docker run --rm -it -v "$INFISICAL_SESSION_VOLUME:/root" \
    -e INFISICAL_DISABLE_UPDATE_CHECK=true --entrypoint sh "$INFISICAL_IMAGE" \
    -c 'infisical vault set file > /dev/null 2>&1; exec infisical login --domain "$@"' \
    sh "$INFISICAL_DOMAIN" ${mode:+"$mode"} \
    || { echo "Connexion Infisical échouée." >&2; return 1; }
  echo "Compte connecté. Pour effacer la session : docker volume rm $INFISICAL_SESSION_VOLUME"
}

# Écrit la configuration locale et active le mode Infisical.
infisical_write_config() {
  umask 077
  {
    printf 'INFISICAL_DOMAIN="%s"\n' "$1"
    printf 'INFISICAL_PROJECT_ID="%s"\n' "$2"
    printf 'INFISICAL_ENVIRONMENT="%s"\n' "$3"
    printf 'INFISICAL_SECRET_PATHS="%s"\n' "$4"
  } > "$INFISICAL_LOCAL_CONFIG"
}

# Exporte les secrets de chaque dossier dans le processus courant, dans l'ordre
# de INFISICAL_SECRET_PATHS (`/runtime /mailer` par défaut) : une variable d'un
# dossier ultérieur remplace la même variable d'un dossier précédent. Les
# valeurs ne sont jamais écrites sur disque.
infisical_export_secrets() {
  infisical_load_config
  [[ -n "$INFISICAL_PROJECT_ID" ]] || { echo "INFISICAL_PROJECT_ID manquant dans $INFISICAL_LOCAL_CONFIG" >&2; return 1; }

  # Rien n'est exporté tant que tous les dossiers n'ont pas été lus : un repli
  # sur api/.env ne doit pas hériter d'une partie des secrets.
  local all_exports=""
  for secret_path in $INFISICAL_SECRET_PATHS; do
    infisical_export_path "$secret_path" || return 1
    all_exports+="$exports"$'\n'
  done

  eval "$all_exports"
}

# Place dans `exports` les affectations d'un dossier, sans les exécuter.
# JSON plutôt que dotenv : le guillemetage est refait ici.
infisical_export_path() {
  local secrets_path="$1"
  secrets_json=$(infisical_cli secrets-manager secrets export \
    --domain "$INFISICAL_DOMAIN" \
    --projectId "$INFISICAL_PROJECT_ID" \
    --env "$INFISICAL_ENVIRONMENT" \
    --path "$secrets_path" \
    --format json --silent) || return 1

  exports=$(printf '%s' "$secrets_json" | node -e '
    const input = require("fs").readFileSync(0, "utf8");
    const data = JSON.parse(input);
    const entries = Array.isArray(data)
      ? data.map((item) => [item.key ?? item.secretKey, item.value ?? item.secretValue])
      : Object.entries(data);
    const quote = (v) => "\x27" + String(v).replace(/\x27/g, "\x27\\\x27\x27") + "\x27";
    for (const [key, value] of entries) {
      if (/^[A-Za-z_][A-Za-z0-9_]*$/.test(key) && value !== undefined) {
        console.log("export " + key + "=" + quote(value));
      }
    }
  ') || return 1
}

# Secrets illisibles (session expirée le plus souvent) : se reconnecter ou se
# replier sur api/.env. Le repli est proposé sans api/.env pendant `npm run init`
# seulement, qui sait le créer.
infisical_recover() {
  local choice local_label="" retry_status
  if [[ -f ./api/.env ]]; then
    local_label="Utiliser les variables locales de api/.env"
  elif [[ -n "${ANDRIA_INIT:-}" ]]; then
    local_label="Utiliser des variables locales (api/.env sera créé)"
  fi

  while true; do
    echo
    echo "Secrets Infisical indisponibles. Que voulez-vous faire ?"
    echo "  1  Se reconnecter et continuer avec Infisical"
    if [[ -n "$local_label" ]]; then
      echo "  2  $local_label"
    else
      echo "  (api/.env absent : lancez npm run init pour travailler en local)"
    fi
    echo "  q  Abandonner"
    read -r -p "Votre choix [1] : " choice || return 1

    case "${choice:-1}" in
      1)
        infisical_login || continue
        retry_status=0
        infisical_export_secrets || retry_status=$?
        [[ "$retry_status" -ne 0 ]] || return 0
        ;;
      2)
        [[ -n "$local_label" ]] || continue
        export LXP_INFISICAL_SKIPPED=true
        echo "Variables locales utilisées pour cette commande. Infisical reste configuré."
        return 0
        ;;
      q|Q) return 1 ;;
      *) echo "Choix inconnu." >&2 ;;
    esac
  done
}

# Charge les secrets si le mode Infisical est actif ; sinon ne fait rien.
load_secrets() {
  infisical_enabled || return 0
  infisical_export_secrets && return 0

  if [[ ! -t 0 ]]; then
    echo "Secrets Infisical indisponibles. Reconnectez-vous : npm run infisical:login" >&2
    return 1
  fi
  infisical_recover
}
