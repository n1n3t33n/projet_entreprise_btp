# Guide d'administration — ChantierSync

<p class="garde">Italia Construction · Schiavone Group — chantier de Grand-Bassam<br>
Installation, configuration, comptes, exploitation et dépannage · version du 2 décembre 2026</p>

Ce guide s'adresse à la personne qui installe et fait vivre ChantierSync :
mise en place des postes, réglages, comptes et droits, sauvegardes,
traitements planifiés, mise en ligne et suivi du projet. Les commandes sont
données pour **Windows PowerShell**, depuis la racine du dépôt.

> **À retenir.** Mot de passe de tous les comptes de démonstration :
> la valeur de `DEMO_MOT_DE_PASSE` dans `code/backend/.env`, choisie par
> l'équipe et communiquée à part. Ce fichier contient les secrets du serveur :
> il n'est jamais committé ni transmis, et aucun mot de passe n'est écrit dans
> les guides. En base, les mots de passe sont toujours enregistrés hachés.

**Sommaire**

[TOC]

## 1. Vue d'ensemble

| Partie | Technologie | Dossier | Rôle |
| --- | --- | --- | --- |
| Serveur (API) | Django 5.2, Django REST, PostgreSQL 16 | `code/backend` | règles métier, données, sécurité, journaux immuables |
| Poste de pilotage | React 18, TypeScript, Vite | `code/frontend/web` | écrans de bureau |
| Application de chantier | Flutter 3.50 (Android) | `code/frontend/mobile` | saisie hors réseau, synchronisation |

Le serveur est **complet** (jalons B1 à B7) mais **pas encore en ligne**.
Le web et le mobile fonctionnent sur des **données simulées** ; leur
branchement au serveur est la prochaine étape.

**Sécurité de la base.** Le serveur se connecte à PostgreSQL avec un rôle
*applicatif* qui n'est propriétaire d'aucune table : il ne peut ni modifier
ni vider les journaux immuables (mouvements de stock, validations, journal
d'exécution). Les migrations passent par un second rôle, *migration*, qui
agit sous le rôle *propriétaire*. Des déclencheurs en base protègent en plus
ces journaux.

## 2. Installer le serveur (poste de développement)

Prérequis : Python 3.13, PostgreSQL 16 en service local.

```powershell
cd code\backend

# 1. Environnement virtuel et dépendances
python -m venv ..\venv ; ..\venv\Scripts\Activate.ps1
pip install -r requirements\dev.txt

# 2. Configuration : copier le modèle, puis renseigner les secrets (§ 5)
Copy-Item .env.example .env

# 3. Rôles et base (une seule fois, en superutilisateur PostgreSQL)
& "C:\Program Files\PostgreSQL\16\bin\psql.exe" -U postgres -h 127.0.0.1 `
    -v mdp_migration="<DB_MIGRATION_MOT_DE_PASSE>" -v mdp_application="<DB_MOT_DE_PASSE>" `
    -f sql\00_roles_et_bases.sql

# 4. Schéma : TOUJOURS par la connexion « migration »
python manage.py migrate --database migration

# 5. Données de démonstration (mot de passe commun : DEMO_MOT_DE_PASSE du .env)
python manage.py charger_demo

# 6. Serveur de développement
python manage.py runserver 8000
```

> Un simple `python manage.py migrate` **échoue par construction** : le rôle
> applicatif n'a pas le droit de modifier le schéma. Utilisez toujours
> `--database migration`.

Vérification : `http://127.0.0.1:8000/api/sante/vivacite` répond `200`.

`charger_demo` est **rejouable** : il recrée le jeu de démonstration sans
doublon et remet le mot de passe commun sur tous les comptes de
démonstration. Ne le lancez jamais sur une base de production.

## 3. Installer le poste de pilotage web

Prérequis : Node.js et npm.

```powershell
cd code\frontend\web
npm install
Copy-Item .env.example .env
npm run dev          # http://localhost:5173
```

Réglages du fichier `.env` du web :

| Variable | Rôle | Valeur actuelle |
| --- | --- | --- |
| `VITE_API_BASE_URL` | adresse de l'API | `/api` |
| `VITE_PROXY_API` | serveur vers lequel Vite relaie `/api` (facultatif) | `http://127.0.0.1:8000` |
| `VITE_USE_MOCKS` | `true` : données simulées ; `false` : serveur réel | `true` |

Avec `/api`, le serveur de développement de Vite (et `npm run preview`)
relaie les appels vers Django : le navigateur ne parle qu'à une seule
adresse, aucun réglage CORS n'est nécessaire.

État du branchement : l'authentification (connexion, session, menu selon les
droits, comptes et matrice des droits) fonctionne avec `false`. Les autres
écrans seront branchés aux étapes suivantes ; d'ici là, ils peuvent afficher
des erreurs en mode serveur réel.

Un compte de terrain (magasinier, gestionnaire de stock, technicien, chef de
chantier) se connecte sur l'application mobile : le poste de pilotage le
refuse avec un message qui l'y renvoie. La matrice des droits du web ne
montre donc que les cinq rôles du poste de pilotage, et son enregistrement
ne touche jamais aux droits du mobile ni de l'API.

Production : `npm run build` produit le dossier `dist/`, à servir par
n'importe quel hébergement de fichiers statiques. Deux montages possibles :
l'hébergement relaie `/api` vers le serveur (même principe qu'en
développement), ou `VITE_API_BASE_URL` reçoit l'adresse complète du serveur
et l'adresse du site doit alors figurer dans `CORS_ORIGINES_AUTORISEES`.

## 4. Installer l'application mobile

Prérequis : Flutter **3.50** et le SDK Android (Android Studio). L'appareil
doit être sous **Android 6** au minimum.

```powershell
cd code\frontend\mobile
flutter pub get
flutter run                         # sur un téléphone branché ou un émulateur
flutter build apk --release         # paquet à installer sur les téléphones
```

Réglages, passés à la compilation :

| Réglage | Rôle | Défaut |
| --- | --- | --- |
| `--dart-define=API_SIMULEE=true` | serveur simulé intégré | `true` |
| `--dart-define=API_BASE_URL=…` | adresse de l'API (HTTPS en production) | `https://api.chantiersync.local/api` |

**Versions exigées par Flutter 3.50**, déjà en place dans le projet :
Gradle 9.5.0, plugin Android 9.3.1, Kotlin 2.4.20, Java 17, NDK 28.2.
Les icônes viennent des polices Phosphor embarquées
(`lib/theme/icones.dart`) : le paquet `phosphor_flutter` ne compile plus
avec Flutter 3.50 et a été retiré.

## 5. Configuration du serveur (`.env`)

Le modèle `code/backend/.env.example` liste toutes les variables. En
production, elles sont saisies dans la console de l'hébergeur ; aucun
fichier n'est lu.

| Groupe | Variables | Remarques |
| --- | --- | --- |
| Django | `DJANGO_SETTINGS_MODULE`, `DJANGO_SECRET_KEY`, `DJANGO_HOTES_AUTORISES`, `DJANGO_HSTS_PRECHARGEMENT` | clé secrète longue et aléatoire ; préchargement HSTS seulement avec le domaine définitif |
| Web autorisé | `CORS_ORIGINES_AUTORISEES` | adresses du poste de pilotage (local : `http://localhost:5173`) |
| Base | `DB_NOM`, `DB_HOTE`, `DB_PORT`, `DB_UTILISATEUR`, `DB_MOT_DE_PASSE` | connexion du rôle applicatif |
| Migrations | `DB_MIGRATION_UTILISATEUR`, `DB_MIGRATION_MOT_DE_PASSE`, `DB_MIGRATION_ROLE`, `BD_ROLE_APPLICATION`, `BD_ROLE_PROPRIETAIRE` | rôles PostgreSQL |
| Jetons | `JETON_DUREE_MOBILE_JOURS` (14), `JETON_DUREE_WEB_HEURES` (8), `JETON_RENOUVELLEMENT_HEURES` (24) | durée des sessions |
| Limitation | `LIMITE_CONNEXION_IP` (20/min), `LIMITE_CONNEXION_IDENTIFIANT` (10/min), `LIMITE_UTILISATEUR` (600/min), `LIMITE_SYNCHRONISATION` (30/min), `LIMITE_ANONYME` (60/min), `NOMBRE_MANDATAIRES` | protections contre les abus |
| Conservation | `CONSERVATION_LOTS_JOURS` (90), `CONSERVATION_ANOMALIES_TRAITEES_JOURS` (180), `CONSERVATION_NOTIFICATIONS_LUES_JOURS` (90), `CONSERVATION_NOTIFICATIONS_NON_LUES_JOURS` (365) | les journaux immuables et l'audit ne sont **jamais** purgés |
| Sauvegarde | `SAUVEGARDE_CLE`, `SAUVEGARDE_DOSSIER`, `SAUVEGARDE_CONSERVATION` (14), `SAUVEGARDE_OUTILS_PG` | voir § 9 |
| Partitions | `PARTITIONS_MOIS_AVANCE` (3) | journaux découpés par mois |
| Alertes | `EMAIL_*`, `ALERTES_EXPEDITEUR`, `ALERTES_DESTINATAIRES`, `ALERTES_SEUIL_ERREURS`, `ALERTES_FENETRE_MINUTES`, `ALERTES_INTERVALLE_MINUTES` | courriels techniques ; en développement ils s'affichent dans la console |
| Journaux | `NIVEAU_JOURNAL` | `INFO` par défaut |
| Démonstration | `DEMO_MOT_DE_PASSE` | mot de passe commun de `charger_demo` ; obligatoire (12 caractères au moins, pas un mot de passe courant), sinon la commande refuse de se lancer |

Une modification du `.env` n'est prise en compte qu'au **redémarrage** du
serveur.

Quatre de ces valeurs se changent aussi à l'écran, sans redémarrage :
`JETON_DUREE_WEB_HEURES`, `JETON_DUREE_MOBILE_JOURS`,
`LIMITE_CONNEXION_IDENTIFIANT` et `CONSERVATION_NOTIFICATIONS_LUES_JOURS`.
La valeur saisie à l'écran (§ 6.6) l'emporte sur celle du `.env`.

## 6. Comptes, rôles et droits

### 6.1 Comptes de démonstration du serveur

Mot de passe commun : la valeur de `DEMO_MOT_DE_PASSE` (fichier `.env`).

| Identifiant | Rôle | Usage principal |
| --- | --- | --- |
| `y.bamba` | ADMINISTRATEUR | comptes, droits, appareils, audit, **administration Django et documentation de l'API** |
| `a.kouassi` | DIRECTION | lectures, audit, rapport hebdomadaire |
| `k.n-guessan` | RESPONSABLE_TECHNIQUE | gammes, corps d'état, paramètres, règles |
| `s.traore` | COMMERCIAL | lectures de référentiels et d'avancement |
| `m.diallo` | ACQUEREUR | son logement (A01) et ses notifications |
| `magasinier` | MAGASINIER | mouvements de stock, comptage d'inventaire |
| `gestionnaire` | GESTIONNAIRE_STOCK | validations de sorties et d'inventaires, seuils, import |
| `technicien` | TECHNICIEN | déclaration et blocage d'étapes |
| `chef` | CHEF_CHANTIER | validation d'étapes, fiches de route ; composition des équipes sur le web (écran Équipes) |
| `responsable` | RESPONSABLE_TECHNIQUE | contrôles et configuration |

Les quatre membres d'équipe `a.kone`, `i.ouattara`, `f.sanogo` et
`b.cisse` (ouvriers) n'ont **aucun accès** à l'application, donc pas de mot
de passe : ils servent à composer les équipes.

**Après une mise à jour** qui ouvre de nouveaux droits de démonstration
(par exemple l'écran Équipes du chef de chantier, F-17), appliquez
`python manage.py migrate` puis relancez `python manage.py charger_demo` :
le chargement est rejouable et remet la matrice de démonstration à jour sans
dupliquer les données.

**Changer le mot de passe commun** : renseignez `DEMO_MOT_DE_PASSE` dans
`.env`, puis relancez `python manage.py charger_demo`.

### 6.2 Créer et gérer les comptes

Sur le poste de pilotage : **Administration › Comptes utilisateurs**, ou
par l'API (`/api/auth/comptes`). Un compte a un identifiant, un nom, une
fonction, **un rôle et un périmètre** (tout le programme, un chantier, un
magasin). Le mot de passe initial doit être robuste (longueur minimale,
pas trop proche de l'identifiant, pas un mot de passe courant, pas
uniquement des chiffres). Désactiver un compte le bloque immédiatement ; il
n'est jamais supprimé, pour garder la traçabilité.

**Rattacher un acquéreur** : un compte de rôle ACQUEREUR se rattache à
l'acquéreur de son logement par le champ `acquereur_id_acquereur` du compte.
L'acquéreur lui-même se crée pour l'instant dans l'administration Django.

### 6.3 Matrice des droits

Les droits sont des **données**, pas du code : chaque rôle reçoit des
permissions (module, ressource, action), sur un périmètre. Ils se règlent
dans **Administration › Matrice des droits**. Le serveur vérifie la matrice
à **chaque requête**. Deux règles ne se désactivent pas : la **séparation des
tâches** (on ne valide jamais sa propre saisie) et l'**immuabilité** des
journaux.

### 6.4 Verrouillage et tentatives de connexion

Après 10 tentatives par minute sur un même identifiant (nombre réglable,
§ 6.6), ou 20 par minute
depuis une même adresse, le serveur répond **429** (« trop de
tentatives ») : il suffit d'attendre une minute. Ces compteurs sont
partagés entre les copies du serveur (cache en base).

La **déconnexion** web est tracée mais n'invalide pas le jeton, qui reste
valable jusqu'à la fin de sa durée, 8 heures par défaut (arbitrage Q2).

### 6.5 Téléphones

**Administration › Appareils** : chaque téléphone est enrôlé à sa première
connexion. **Révoquer** un téléphone perdu le bloque aussitôt (API :
`/api/appareils/{id}/revocation`). Chaque saisie faite depuis un téléphone
garde la trace de l'appareil et de la version de l'application.

### 6.6 Réglages de l'application

**Administration › Réglages** rassemble les valeurs communes à tout le
monde. Seul le rôle ADMINISTRATEUR peut les modifier ; chaque changement est
inscrit au journal d'audit. Sous chaque champ, l'écran rappelle les bornes
permises et la valeur par défaut. **Rétablir** revient à la valeur du serveur.

| Réglage | Par défaut | Bornes | Effet aujourd'hui |
| --- | --- | --- | --- |
| Durée d'affichage des messages brefs | 5 s | 2 à 20 | immédiat sur le web |
| Lignes par page dans les listes | 12 | 5 à 100 | immédiat sur le web |
| Durée d'une session web | 8 h | 1 à 24 | immédiat, sessions ouvertes comprises |
| Durée d'utilisation du mobile sans connexion | 14 j | 2 à 30 | côté serveur ; le téléphone garde 14 jours jusqu'à son branchement |
| Tentatives de connexion par compte | 10 par minute | 3 à 30 | immédiat |
| Conservation des notifications lues | 90 j | 7 à 365 | à la prochaine purge de nuit |
| Actualisation des notifications | 60 s | 15 à 900 | à la prochaine ouverture du web (cloche) |
| Synchronisation automatique du mobile | 15 min | 5 à 240 | à la prochaine ouverture de l'application mobile |
| Rappel d'une alerte à surveiller | 24 h | 1 à 168 | au prochain passage horaire |
| Rappel d'une alerte urgente | 6 h | 1 à 72 | au prochain passage horaire |
| Rappel d'une alerte immédiate | 2 h | 1 à 24 | au prochain passage horaire |
| Prévenir la direction sans réponse | non | oui / non | au prochain passage horaire |
| Rappels avant de prévenir la direction | 3 | 1 à 10 | au prochain passage horaire |

Si un réglage s'enregistre avant que sa fonction ne soit branchée, l'écran
le signale par l'étiquette « pas encore en service ». Aucun réglage n'est
dans ce cas aujourd'hui.

**Rappels et escalade des alertes de stock.** Tant qu'une alerte de stock
reste ouverte (stock sous le seuil minimal, sous le seuil critique ou
négatif), ses destinataires habituels reçoivent un rappel à l'intervalle de
son urgence. L'urgence suit le niveau **actuel** du stock :

| Niveau du stock | Urgence | Intervalle utilisé |
| --- | --- | --- |
| sous le seuil minimal | à surveiller | Rappel d'une alerte à surveiller |
| sous le seuil critique | urgente | Rappel d'une alerte urgente |
| vide ou négatif | immédiate | Rappel d'une alerte immédiate |

Le compte se fait depuis l'ouverture de l'alerte : avec 6 h, un rappel part
vers 6 h, 12 h, 18 h… Les rappels s'arrêtent dès que l'alerte se ferme, donc
dès que le stock remonte au-dessus de ses seuils ; lire la notification ne
suffit pas. Si **Prévenir la direction sans réponse** est sur « oui », la
direction reçoit un avis unique, « Alerte de stock sans réponse », une fois
le nombre de rappels réglé dépassé. Les destinataires de chaque type d'avis
se changent dans l'administration Django (abonnements aux notifications).
Le retard de validation d'une sortie garde sa propre relance horaire.

**Attention** : raccourcir la durée d'une session déconnecte les personnes
dont la session est déjà plus ancienne que la nouvelle durée.

Les paramètres propres à **un chantier** restent dans **Paramétrage**.

## 7. Administration Django et documentation de l'API

| Adresse | Contenu | Accès |
| --- | --- | --- |
| `/admin/` | administration technique (lecture des tables, création d'un acquéreur) | droit « technique / admin » : `y.bamba` |
| `/api/docs/swagger/` | documentation interactive de l'API | droit « technique / documentation » : `y.bamba` |
| `/api/docs/redoc/` | documentation de l'API, en lecture | idem |
| `/api/schema/` | contrat OpenAPI (fichier YAML) | idem |
| `/api/metriques` | métriques d'exploitation | droit « technique / metriques » |
| `/api/sante/vivacite`, `/api/sante/aptitude` | le serveur répond / est prêt (base joignable) | libre |

**Ouvrir la documentation de l'API** :

1. Ouvrez `http://127.0.0.1:8000/admin/` et connectez-vous avec `y.bamba` et le
   mot de passe de démonstration.
2. Dans le **même navigateur**, ouvrez `http://127.0.0.1:8000/api/docs/redoc/`
   ou `…/api/docs/swagger/`.

> Plus simple : ouvrez directement `http://127.0.0.1:8000/` (ou `/api/`,
> `/api/docs/`). Ces adresses mènent à Swagger ; sans connexion, la page de
> connexion de l'administration s'affiche, puis Swagger dès que vous êtes
> connecté. Un compte connecté **sans** le droit « technique /
> documentation » reçoit un refus (403).

## 8. Traitements planifiés

Tous se lancent par `python manage.py lancer_traitement <nom>` ; chaque
passage est tracé dans la table `execution_traitement` et visible dans
`/api/metriques`. Un échec envoie une alerte par courriel.

| Traitement | Fréquence | Rôle |
| --- | --- | --- |
| `creer_partitions` | chaque jour | prépare les partitions mensuelles des journaux |
| `cycler_fiches_route` | chaque jour | clôt les fiches de route et reporte les étapes non faites |
| `signaler_retards` | chaque jour | signale les étapes en retard |
| `consolider_avancement` | chaque nuit | recalcule l'avancement agrégé |
| `purger_synchronisation` | chaque nuit | supprime les lots et anomalies traitées anciens |
| `purger_notifications` | chaque nuit | supprime les notifications anciennes |
| `relancer_validations` | chaque heure | relance les validations en attente |
| `rappeler_alertes` | chaque heure | rappelle les alertes de stock ouvertes ; prévient la direction si l'escalade est activée |
| `preparer_rapport_hebdomadaire` | chaque lundi | prépare le rapport des associés |
| sauvegarde (`python manage.py sauvegarder`) | au moins chaque jour | voir § 9 |

Sous Windows, ces commandes se programment avec le **Planificateur de
tâches** ; chez un hébergeur, avec son outil de tâches planifiées (cron).

## 9. Sauvegarde et restauration

1. **Créer la clé** (une seule fois) et la ranger dans un coffre, hors du
   dépôt — sans elle, **aucune sauvegarde ne se relit** :

   ```powershell
   python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"
   ```

2. Renseigner `SAUVEGARDE_CLE`, `SAUVEGARDE_DOSSIER` (hors du dépôt),
   `SAUVEGARDE_CONSERVATION` et, si `pg_dump` n'est pas dans le PATH,
   `SAUVEGARDE_OUTILS_PG` (par exemple `C:/Program Files/PostgreSQL/16/bin`).
3. **Sauvegarder** : `python manage.py sauvegarder` (copie chiffrée).
4. **Exercice de restauration**, à faire régulièrement : créer une base
   vide, puis

   ```powershell
   python manage.py restaurer --fichier <sauvegarde>.dump.chiffre --base chantiersync_restauration
   ```

   La commande compare chaque table à la base principale et s'arrête en
   erreur au moindre écart.
5. **Reprise après sinistre seulement** : `--ecraser-la-base-principale`.

La copie hors site et la sauvegarde continue (perte maximale d'une heure)
dépendent de l'hébergeur.

## 10. Mise en ligne

Étapes de publication, dans cet ordre :

```
python manage.py collectstatic --noinput
python manage.py migrate --database migration
python manage.py creer_partitions
```

Serveur d'application : `gunicorn configuration.wsgi`, avec
`DJANGO_SETTINGS_MODULE=configuration.reglages.production`. En production :
HTTPS imposé, cookies sécurisés, HSTS, fichiers statiques compressés servis
par l'application (whitenoise).

**Choisir l'hébergeur** (à faire) :

| Critère | Pourquoi |
| --- | --- |
| **PostgreSQL 16 géré avec le droit de créer des rôles** (éliminatoire) | les trois rôles portent l'immuabilité des journaux |
| Sauvegarde continue | perte maximale d'une heure |
| Localisation des données | contrainte à préciser avec Italia |
| Tâches planifiées | dix traitements |
| Étape de publication avant démarrage | `collectstatic`, `migrate`, `creer_partitions` |
| HTTPS géré, en-tête `X-Forwarded-Proto` | redirection HTTPS |
| Stockage hors site | copie des sauvegardes |
| Disponibilité et prix | cible 99 % par mois ; budget du pilote |

Restent à décider par le porteur : localisation des données, budget
mensuel, nom de domaine.

## 11. Suivi du projet dans Notion

Le script `cadrage/guide/notion/mettre_a_jour_notion.py` reporte
l'avancement dans la base Notion « Backlog ChantierSync » et dans l'export
CSV du backlog. Le contenu à reporter est décrit dans
`cadrage/guide/notion/suivi.json` : pour chaque exigence (EF-…), un statut
cible et une note datée, plus un paragraphe d'avancement.

Règles appliquées :

- un statut n'est **jamais rétrogradé** (À arbitrer / À faire < En cours <
  En revue < Terminé) ;
- la note datée est ajoutée en fin de « Arbitrage / notes », **une seule
  fois** : relancer le script ne duplique rien ;
- rien n'est écrit sans `--appliquer` (essai à blanc par défaut).

**Préparer Notion** (une fois) :

1. Créer une intégration interne sur `https://www.notion.so/my-integrations`
   et copier son jeton.
2. Partager la base « Backlog ChantierSync » (et les pages de suivi visées)
   avec cette intégration : menu « … » › **Connexions**.

**Lancer** (PowerShell) :

```powershell
cd cadrage\guide\notion
$env:NOTION_JETON = "<jeton de l'intégration>"   # jamais dans un fichier
python mettre_a_jour_notion.py                    # essai à blanc : affiche les changements
python mettre_a_jour_notion.py --appliquer        # écrit dans Notion
python mettre_a_jour_notion.py --appliquer --page-suivi <id de la page de suivi>
```

Si Notion répond 404 ou 400 à la lecture de la base, passez l'identifiant de
la base (les 32 caractères de son lien) avec `--base <id>`.

**Backlog CSV** (sans Notion) :

```powershell
git show backlog:cadrage/backlog/Backlog_ChantierSync_v1.csv > Backlog.csv
python mettre_a_jour_notion.py --csv Backlog.csv --csv-sortie Backlog_maj.csv
```

Pour une étape suivante, mettez à jour `suivi.json` (date, statuts, notes,
journal) puis relancez le script.

## 12. Dépannage

| Symptôme | Cause | Solution |
| --- | --- | --- |
| `/api/docs/…` renvoie vers la page de connexion | pas de session ouverte | se connecter avec `y.bamba` (§ 7) : la documentation s'ouvre ensuite |
| `/admin/login/` répond **500** | ancienne version : stockage des fichiers statiques réservé à la production | corrigé le 2 décembre 2026 ; mettre à jour `develop` et redémarrer le serveur |
| page d'erreur jaune « Page not found » | adresse inexistante, serveur en mode développement (DEBUG) | vérifier l'adresse ; `/`, `/api/` et `/api/docs/` mènent à la documentation |
| `migrate` échoue (droits refusés) | lancé sans `--database migration` | `python manage.py migrate --database migration` |
| connexion refusée en **429** | trop de tentatives | attendre une minute |
| mot de passe de démonstration refusé | base chargée avec un autre mot de passe | `python manage.py charger_demo` (remet la valeur de `DEMO_MOT_DE_PASSE`) |
| `runserver` : port déjà utilisé | un serveur tourne déjà | arrêter l'autre serveur ou `runserver 8001` |
| le web n'appelle pas le serveur | `VITE_USE_MOCKS=true`, serveur arrêté, ou adresse complète sans CORS | `VITE_USE_MOCKS=false` puis relancer `npm run dev` ; lancer Django ; garder `VITE_API_BASE_URL=/api` |
| « Ce compte s'utilise sur l'application mobile… » | compte de terrain sur le web | normal : se connecter sur le mobile |
| « Votre session a pris fin » | durée de session écoulée ou déconnexion côté serveur | se reconnecter |
| mobile : `IconData … final class` | paquet `phosphor_flutter` avec Flutter 3.50 | corrigé (icônes locales) ; `flutter pub get` sur `develop` |
| mobile : « Gradle version … lower than … 9.3.1 » | outils Android trop anciens pour Flutter 3.50 | corrigé (Gradle 9.5.0) ; mettre à jour `develop` |
| téléphone : reconnexion exigée | 14 jours sans synchronisation réussie | se reconnecter avec du réseau |
| sauvegarde illisible | `SAUVEGARDE_CLE` perdue ou changée | aucune solution : garder la clé dans un coffre |

## 13. Contrôles avant chaque livraison

| Partie | Commandes |
| --- | --- |
| Serveur | `ruff check .` · `black --check .` · `mypy .` · `bandit -c pyproject.toml -r .` · `pip_audit` · `pytest --cov` |
| Web | `npx tsc -b` · `npm run lint` · `npm run format:check` · `npm run build` |
| Mobile | `flutter analyze` · `dart format --set-exit-if-changed lib test` · `flutter test` · `flutter build apk` |

Le détail des tests et la recette de l'API sont dans le **guide de test**.
