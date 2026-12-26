# Hébergement provisoire de démonstration (gratuit)

Objectif : montrer ChantierSync à l'entreprise sur Internet, sans frais, en
attendant le choix de l'hébergement définitif. **Données de démonstration
seulement** : aucune donnée réelle de chantier sur ces services gratuits.

| Partie | Service | Ce qui est dans le dépôt |
| --- | --- | --- |
| API Django | Render, offre gratuite (Francfort) | `render.yaml` (à la racine) |
| Base PostgreSQL | Supabase, offre gratuite (région UE) | `code/backend/sql/10_roles_supabase.sql` |
| Poste de pilotage web | Vercel, offre gratuite | `code/frontend/web/vercel.json` |
| Traitements planifiés, migrations, démonstration | GitHub Actions | `.github/workflows/demo-hebergee.yml` |
| Application de terrain | APK Android construit en local | (adresse de l'API passée à la construction) |

## Ce qu'il faut savoir avant de choisir cette formule

- **L'API s'endort** après 15 minutes sans visite ; la visite suivante attend
  environ une minute qu'elle se réveille. Le poste de pilotage s'en charge :
  l'écran de connexion réveille l'API dès son ouverture, la connexion attend
  jusqu'à 90 s (avec un message au-delà de 5 s), et une lecture restée sans
  réponse est rejouée une fois l'API réveillée. Une **écriture** n'est jamais
  rejouée (le serveur a pu la recevoir) : si un enregistrement échoue juste
  après une pause, vérifier puis recommencer. Pour une présentation, ouvrir le
  web une minute avant reste le plus confortable.
- **Petite machine** : 0,1 processeur et 512 Mo de mémoire. Correct pour une
  démonstration à quelques personnes, pas pour un chantier réel.
- **Pas de tâche de fond chez Render en gratuit** : les neuf traitements
  planifiés tournent sur GitHub Actions, à l'heure près (GitHub peut décaler
  un lancement de quelques minutes). GitHub arrête les lancements programmés
  après 60 jours sans activité sur le dépôt : un envoi de code les relance.
- **Sauvegarde chiffrée non lancée** (`sauvegarder_base` demande un dossier
  durable, que ces services gratuits n'offrent pas) : sans importance pour des
  données de démonstration.

## Mise en place, dans l'ordre

Aucun mot de passe n'est écrit dans le dépôt : chacun est saisi une fois dans
le tableau de bord du service qui l'utilise. Générer chaque mot de passe au
hasard (par exemple `python -c "import secrets; print(secrets.token_urlsafe(32))"`).

### 1. Supabase (base de données)

1. Créer un projet (région UE, par exemple Francfort). Noter le mot de passe
   de l'utilisateur `postgres` choisi à la création.
2. **Couper le Data API** : *Project Settings → Data API* : désactiver le Data
   API (ou retirer `public` des schémas exposés), et désactiver l'exposition
   automatique des nouvelles tables. ChantierSync ne passe que par sa propre
   API ; rien ne doit être lisible par l'adresse publique de Supabase.
3. Relever, dans *Connect* (bouton en haut) → *Session pooler* : l'hôte du relais
   (`aws-0-<région>.pooler.supabase.com`) et la **référence du projet** (la partie
   après `postgres.` dans le nom d'utilisateur). Le relais en mode session
   (port 5432) sert parce qu'il fonctionne en IPv4 : les machines de GitHub et
   Render n'ont pas toujours l'IPv6 de la connexion directe.

### 2. GitHub (traitements et publication)

**Branche par défaut** : GitHub ne lance les tâches programmées, et n'affiche le
bouton *Run workflow*, que pour les actions présentes sur la branche par défaut
du dépôt (aujourd'hui `main`, qui ne reçoit que les versions livrées). Pendant
la démonstration, mettre `develop` comme branche par défaut (*Settings →
General → Default branch*), puis remettre `main` à la livraison de la v1.0.0.
Les traitements utilisent alors le code de `develop`, comme Render et Vercel.

Dans *Settings → Environments*, créer l'environnement `demo-hebergee` avec :

| Secret | Contenu |
| --- | --- |
| `SUPABASE_MOT_DE_PASSE_POSTGRES` | mot de passe `postgres` de Supabase |
| `DB_MOT_DE_PASSE` | mot de passe choisi pour `chantiersync_application` |
| `DB_MIGRATION_MOT_DE_PASSE` | mot de passe choisi pour `chantiersync_migration` |
| `DJANGO_SECRET_KEY` | la même clé que sur Render |
| `DEMO_MOT_DE_PASSE` | mot de passe des comptes de démonstration (haché en base) |

Dans *Settings → Secrets and variables → Actions → Variables* :

| Variable | Contenu |
| --- | --- |
| `SUPABASE_HOTE_RELAIS` | hôte du relais relevé à l'étape 1 |
| `SUPABASE_REFERENCE` | référence du projet |
| `DEMO_HEBERGEE_ACTIVE` | `true` (tant qu'elle manque, l'action ne fait rien) |

Puis, dans *Actions → Démonstration hébergée → Run workflow*, lancer dans cet
ordre : `preparer_base` (crée les trois rôles, RG-S8), `publier` (migrations
par le rôle de migration, partitions), `charger_demo` (comptes et chantier de
démonstration). Les traitements horaires démarrent ensuite seuls.

Durées constatées : quelques minutes pour `preparer_base` et `publier`,
**environ 30 minutes pour `charger_demo`**. Chaque enregistrement fait un
aller-retour vers la base hébergée, soit environ 0,1 s chacun, et il y en a
plusieurs milliers. Le chargement est d'un seul bloc : interrompu, il
n'écrit rien et peut être relancé.

### 3. Render (API)

1. *New → Blueprint*, choisir ce dépôt : Render lit `render.yaml`.
2. Saisir les valeurs demandées (`sync: false`) :
   - `DJANGO_SECRET_KEY` (la même que sur GitHub) ;
   - `DB_HOTE` (hôte du relais) ;
   - `DB_UTILISATEUR` = `chantiersync_application.<référence du projet>` ;
   - `DB_MOT_DE_PASSE` (celui de `chantiersync_application`) ;
   - `CORS_ORIGINES_AUTORISEES` = l'adresse Vercel de l'étape 4
     (`https://….vercel.app`) ; la compléter après l'étape 4 si besoin.
3. Vérifier : `https://<service>.onrender.com/api/sante/aptitude` répond
   `"statut": "OK"` (base joignable). S'il répond `"INDISPONIBLE"` avec
   `"base_de_donnees": "KO"` alors que `/api/sante/vivacite` répond OK, une
   valeur de connexion est mal saisie (souvent `DB_MOT_DE_PASSE`, ou un espace
   en trop) : la ressaisir dans *Environment*, puis *Save Changes*. Le
   journal (*Logs*) donne la raison sous la ligne `base de données injoignable`.

### 4. Vercel (poste de pilotage)

1. *Add New → Project*, ce dépôt, **Root Directory** : `code/frontend/web`
   (Vercel lit `vercel.json` : construction Vite, retour vers `index.html`
   pour les adresses de l'application).
2. Variables d'environnement :
   - `VITE_USE_MOCKS` = `false` ;
   - `VITE_API_BASE_URL` = `https://<service>.onrender.com/api` ;
   - `VITE_DEMO_HEBERGEE` = `true` : la visite guidée s'ouvre à chaque
     connexion, et le site ouvert visite l'API toutes les 10 min pour qu'elle
     ne s'endorme pas pendant une séance (à retirer en production).
3. *Settings → Git* : branche de production `develop` (comme Render).
4. Reporter l'adresse obtenue dans `CORS_ORIGINES_AUTORISEES` sur Render.

Le web appelle l'API directement ; le jeton passe dans l'en-tête
`Authorization` (aucun cookie), et l'API n'accepte que l'origine déclarée.

### 5. Application de terrain (Android)

```sh
cd code/frontend/mobile
flutter build apk --release \
  --dart-define=API_SIMULEE=false \
  --dart-define=API_BASE_URL=https://<service>.onrender.com/api
```

## Mises à jour

- Code : un envoi sur `develop` reconstruit l'API (Render, seulement si
  `code/backend` change) et le web (Vercel).
- Base : après une fusion qui ajoute une migration, relancer `publier` dans
  GitHub Actions **avant** d'utiliser la nouvelle version.

## Détails techniques

- **Rôles (RG-S8)** : mêmes trois rôles qu'en local. Le script
  `10_roles_supabase.sql` remplace `00_roles_et_bases.sql`, qui demande un
  superutilisateur et crée la base ; ici, on garde la base `postgres` du
  projet. Les tables appartiennent à `chantiersync_proprietaire` : les droits
  automatiques que Supabase donne à `anon` et `authenticated` ne visent que les
  objets créés par `postgres`.
- **Rôle de migration derrière le relais** : l'option de démarrage
  `-c role=…` n'est pas garantie à travers Supavisor ; `DB_ROLE_PAR_SET_ROLE=true`
  la remplace par un `SET ROLE` à l'ouverture de la connexion
  (`socle/base_de_donnees/role_de_session.py`). En mode session, une connexion
  cliente garde sa session PostgreSQL, donc son rôle.
- **Chiffrement** : `DB_SSLMODE=require` sur les deux connexions.
- **Hôte public** : Render fournit `RENDER_EXTERNAL_HOSTNAME`, ajouté seul aux
  hôtes autorisés et aux origines de confiance (`configuration/reglages/production.py`).
- **Port** : Gunicorn écoute sur `PORT` quand la plateforme le fournit
  (Render), sinon 8000 (`docker/entree.sh`).
- **Traitements** : la table des heures est une seule fois dans
  `code/backend/docker/traitements.sh`, lue par le planificateur des
  conteneurs et par l'action GitHub.
- **Mandataires** : `NOMBRE_MANDATAIRES=1` sur Render (adresse du client pour
  la limitation de débit). À contrôler à la recette dans le journal d'audit.
