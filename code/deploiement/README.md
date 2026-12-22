# Installation de ChantierSync en conteneurs

Ce dossier assemble toute l'application avec Docker Compose. Il sert sur un
serveur de l'entreprise, sur un VPS, ou pour essayer l'ensemble sur un poste.
Le même assemblage est construit et essayé par les contrôles automatiques à
chaque envoi (`.github/workflows/controles.yml`, tâche « Images Docker »).

| Conteneur | Rôle | Image |
| --- | --- | --- |
| `base` | PostgreSQL 16, données dans le volume `donnees` | `postgres:16-alpine` |
| `publication` | Migrations (rôle de migration) puis partitions, à chaque démarrage, puis s'arrête | serveur |
| `api` | API Django servie par Gunicorn | serveur (`code/backend/Dockerfile`) |
| `planificateur` | Les dix traitements planifiés | serveur |
| `web` | Poste de pilotage (site construit) + relais de `/api`, `/admin`, `/static` | web (`code/frontend/web/Dockerfile`) |

Le navigateur ne parle qu'à Nginx (`web`) : le site et l'API partagent la
même adresse, donc aucune règle CORS n'est nécessaire.

## Démarrer

Prérequis : Docker avec Docker Compose v2.

```sh
cd code/deploiement
cp .env.example .env        # puis remplacer chaque <à renseigner>
docker compose up -d --build
```

Le site répond sur `http://localhost:8080` (variable `PORT_HTTP`). La santé du
serveur se lit sur `http://localhost:8080/api/sante/aptitude`.

Données de démonstration (facultatif ; rejouable sans doublon, jamais sur
une base de production) :

```sh
docker compose run --rm api charger_demo
```

Le mot de passe des comptes de démonstration vient de la variable
`DEMO_MOT_DE_PASSE`, à ajouter à `.env`. Sans elle, la commande prend le mot
de passe par défaut connu de toute l'équipe : le remplacer dès que
l'installation est joignable depuis Internet.

## Ce qui se passe au premier démarrage

1. `base` crée les trois rôles PostgreSQL et la base `DB_NOM` avec le script
   de référence `code/backend/sql/00_roles_et_bases.sql`
   (`initdb/01-roles.sh`). Cette étape n'a lieu qu'une fois, tant que le
   volume `donnees` existe : changer ensuite un mot de passe dans `.env` ne
   suffit pas, il faut aussi le changer dans la base (`ALTER ROLE`).
2. `publication` applique les migrations sous le rôle de migration (les
   tables appartiennent au propriétaire, jamais à l'application : RG-S8) et
   prépare les partitions mensuelles.
3. `api`, `planificateur` puis `web` démarrent quand la publication a réussi.

## Traitements planifiés

`planificateur` lance chaque traitement par `manage.py lancer_traitement`
(passages visibles dans `GET /api/metriques`). Heures du conteneur, en UTC,
soit l'heure d'Abidjan :

| Quand | Traitements |
| --- | --- |
| Chaque heure | `relancer_validations`, `rappeler_alertes` |
| 00 h | `creer_partitions`, `cycler_fiches_route` |
| 02 h | `purger_synchronisation`, `purger_notifications`, `consolider_avancement` |
| 03 h | `sauvegarder_base` (seulement si `SAUVEGARDE_CLE` est renseignée) |
| 06 h | `signaler_retards` ; le lundi, `preparer_rapport_hebdomadaire` |

La modélisation fixe la fréquence, pas l'heure : ces heures sont modifiables
dans `code/backend/docker/traitements.sh` (table partagée avec la
démonstration hébergée, voir `HEBERGEMENT-PROVISOIRE.md`).

## Sauvegardes

Les sauvegardes chiffrées vont dans le volume `sauvegardes`. Il faut :

- générer la clé une fois et la garder hors du serveur
  (`python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"`) ;
- copier régulièrement le volume hors du serveur (EF-ADM-01 : copie hors
  site) ;
- s'exercer à restaurer : voir « Sauvegarde et restauration » dans
  `code/backend/README.md`.

## HTTPS

Nginx écoute en HTTP sur le port 80 du conteneur. En service réel, placer
devant lui un mandataire qui termine TLS (répartiteur de la plateforme, ou
Nginx/Caddy de l'hôte avec un certificat), puis dans `.env` :

- `DJANGO_REDIRECTION_HTTPS=true` ;
- `DJANGO_HOTES_AUTORISES=localhost,<domaine>` ;
- `DJANGO_ORIGINES_CSRF=https://<domaine>` ;
- `NOMBRE_MANDATAIRES=2` (le mandataire TLS + Nginx).

Les routes `/api/sante/…` restent accessibles en HTTP pour les sondes.

## Mettre à jour

```sh
git pull
docker compose up -d --build
```

`publication` rejoue les migrations avant le redémarrage de l'API.

## Limites connues

- Pas de sauvegarde continue de PostgreSQL (restauration à un instant
  donné) : seulement les sauvegardes du planificateur. Un hébergeur de base
  gérée l'apporte.
- Le planificateur est un simple minuteur : un traitement manqué pendant un
  arrêt n'est pas rattrapé ; il passe au créneau suivant.
