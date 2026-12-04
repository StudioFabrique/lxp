# Sauvegarder et restaurer ANDRIA

Les scripts utilisent Restic pour sauvegarder :

- PostgreSQL ;
- la base IA (`db-ai`), sur les stacks déployées avec la couche IA ;
- MongoDB ;
- le dossier `uploads` ;
- les journaux applicatifs (`logs`), seulement si la couche d'observabilité
  (`observability.compose.yml`) est déployée.

La base IA ne se reconstruit pas à partir du LXP : elle contient notamment les
conversations (`andria_memory`, `andria_rag_interaction`), les questions de quiz
et les règles d'alerte. Seul le cache des modèles n'est pas sauvegardé.

Les snapshots créés avant l'ajout de la base IA ne la contiennent pas.

> RGPD : la base IA contient les messages saisis par les apprenants. Comme les
> journaux, elle reste récupérable pendant toute la rétention des sauvegardes.

### Journaux et observabilité

La sauvegarde copie les fichiers `application-*.log` écrits par l'API, pas le
volume de VictoriaLogs : l'index en dérive et Vector le reconstruit à partir des
fichiers. L'API ne conserve que 14 jours de fichiers (rotation winston), alors que
VictoriaLogs en garde 30 : un snapshot contient donc au plus ces 14 jours.

À la restauration, les journaux sont recopiés dans `logs` **sans écraser les
fichiers existants**. Le volume VictoriaLogs n'est pas modifié ; Vector indexe les
fichiers qu'il n'a pas encore lus.

> RGPD : les journaux contiennent des identifiants d'utilisateur et des adresses
> IP. Les snapshots suivent la rétention des sauvegardes (7 jours, 8 semaines,
> 12 mois) : ces données restent donc récupérables bien au-delà des 30 jours de
> VictoriaLogs. Ce délai doit figurer dans la durée de conservation déclarée.

## Choisir les destinations

Vous pouvez activer une ou plusieurs destinations :

| Destination       | Variable d'activation            | Emplacement                         |
| ----------------- | -------------------------------- | ----------------------------------- |
| Disque du serveur | `BACKUP_LOCAL_ENABLED`           | `BACKUP_LOCAL_REPOSITORY`           |
| Autre volume      | `BACKUP_EXTERNAL_VOLUME_ENABLED` | `BACKUP_EXTERNAL_VOLUME_REPOSITORY` |
| Stockage S3       | `BACKUP_S3_ENABLED`              | `BACKUP_S3_REPOSITORY`              |

Les trois variables d'activation valent `false` par défaut. Une destination
active qui échoue fait échouer toute la sauvegarde.

Une copie sur le disque du serveur protège d'une suppression accidentelle.
Elle ne protège pas d'une panne ou de la perte du serveur. Ajoutez une copie
sur un autre volume ou sur S3.

La page [Variables d'environnement](variables-environnement.md#sauvegarde-et-restauration)
liste toutes les variables Restic et S3.

## Préparer une cible

1. Créez le bucket S3 et montez le volume externe, si ces destinations sont
   utilisées.
2. Donnez au démon Docker le droit d'écrire dans le volume externe.
3. Placez les variables dans `/backup` en développement ou dans
   `<préfixe>/backup` en production.
4. Définissez `BACKUP_RESTIC_PASSWORD`.
5. Passez la variable `BACKUP_*_ENABLED` de chaque destination prête à `true`.

Placez `BACKUP_LOCAL_REPOSITORY` hors de `DEPLOY_PATH`. Le dépôt sur volume
externe doit utiliser un autre système de fichiers. Si le dossier local
`BACKUP_LOCAL_REPOSITORY` n'existe pas, le script le crée via SSH avec le
compte Linux `DEPLOY_SSH_USER`.

Conservez une copie de `BACKUP_RESTIC_PASSWORD` dans un autre coffre. Sans ce
mot de passe, Restic ne peut pas lire les sauvegardes.

## Lancer une sauvegarde

Depuis un agent qui a chargé les variables Infisical de la cible :

```bash
BACKUP_REASON=manual ./deployment/backup.sh
```

Les valeurs acceptées pour `BACKUP_REASON` sont :

- `manual` ;
- `scheduled` ;
- `pre-deploy` ;
- `post-deploy`.

Chaque déploiement crée une sauvegarde avant les migrations et une autre après
le démarrage. Sur une cible vide, la première sauvegarde accepte l'absence des
bases. Le pipeline crée le premier snapshot après le déploiement.

## Planifier les sauvegardes avec Jenkins

Créez un job par cible avec `deployment/backup.Jenkinsfile`. Lancez une première
sauvegarde manuelle avec les bons paramètres :

- préfixe Infisical ;
- nom de la stack ;
- chemin de déploiement ;
- fréquence `BACKUP_CRON`, au format cron Jenkins.

Après cette première sauvegarde, Jenkins lance le job à la fréquence indiquée.
La valeur par défaut `H H/6 * * *` répartit la charge et exécute une sauvegarde
toutes les six heures. Par exemple, `H 2 * * *` planifie une sauvegarde chaque
jour autour de 2 h. Une valeur vide ou une expression cron invalide fait échouer
la configuration de la planification.

Le paramètre `OPERATION` propose quatre actions :

| Action          | Effet                                                      |
| --------------- | ---------------------------------------------------------- |
| `backup`        | Crée un snapshot sur toutes les destinations actives.      |
| `list-backup`   | Affiche les snapshots dans la console Jenkins.             |
| `verify-backup` | Contrôle le dernier snapshot de chaque destination active. |
| `stop-backup`   | Retire la planification sans supprimer les snapshots.      |

`stop-backup` arrête seulement le job planifié. Les sauvegardes placées avant
et après un déploiement restent actives.

Restic conserve les snapshots des sept derniers jours, huit sauvegardes
hebdomadaires et douze sauvegardes mensuelles.

## Contrôler une sauvegarde

Le contrôle lit tout le dépôt, vérifie les sommes des fichiers, puis restaure
PostgreSQL, MongoDB et, si le snapshot la contient, la base IA dans des conteneurs
temporaires.

Contrôler le dernier snapshot S3 :

```bash
RESTORE_SOURCE=s3 RESTORE_SNAPSHOT=latest \
  ./deployment/restore.sh verify
```

Contrôler un snapshot local précis :

```bash
RESTORE_SOURCE=local RESTORE_SNAPSHOT=<id-restic> \
  ./deployment/restore.sh verify
```

Les valeurs de `RESTORE_SOURCE` sont `local`, `external-volume` et `s3`.

Lancez un contrôle après un changement majeur de PostgreSQL, pgvector, MongoDB ou
Restic.

Pour tester le cycle complet de sauvegarde et de restauration sur des données
fictives, avec Docker :

```bash
./deployment/tests/backup-restore.test.sh
```

## Restaurer une instance

> Cette commande remplace PostgreSQL, la base IA, MongoDB et `uploads` (les
> journaux sont seulement ajoutés). Vérifiez le nom de la stack et l'identifiant
> du snapshot avant de continuer.

La restauration demande un identifiant Restic précis. Elle refuse `latest`.
`RESTORE_CONFIRM` doit contenir le nom exact de la stack :

```bash
RESTORE_SOURCE=s3 \
RESTORE_SNAPSHOT=<id-restic> \
RESTORE_CONFIRM="$LXP_DEPLOYMENT_NAME" \
  ./deployment/restore.sh restore
```

Le script effectue d'abord le contrôle complet du snapshot. Il arrête ensuite
l'application, `dropout-worker` et le service IA, remplace les données, prépare le
service IA si besoin et redémarre les services.

Les bases PostgreSQL du LXP et de l'IA sont supprimées puis recréées avant le
rechargement : rien de postérieur au snapshot n'y subsiste. Les sauvegardes ne
contiennent pas les droits SQL. Si `LXP_DB_USER` désigne un compte distinct de
`POSTGRES_USER`, accordez-lui de nouveau ses droits de lecture après la
restauration.

Si le snapshot contient la base IA, la couche IA doit être déployée sur la cible.
S'il ne la contient pas, la base IA existante reste inchangée et le script le
signale.

Si une erreur survient après l'arrêt, le script garde l'application arrêtée.
Vous évitez ainsi de servir des données incomplètes.

## Éviter deux opérations en même temps

Les scripts de déploiement, de sauvegarde et de restauration utilisent le même
verrou Docker : `<nom-de-stack>-backup-lock`.

Après un arrêt brutal de l'agent, vérifiez qu'aucune opération ne tourne. Vous
pouvez ensuite retirer un verrou resté présent :

```bash
docker rm -f <nom-de-stack>-backup-lock
```
