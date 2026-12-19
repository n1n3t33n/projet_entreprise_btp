# ChantierSync — Poste de pilotage web

Interface web de supervision de ChantierSync, la solution de gestion de chantier
d'Italia Construction (groupe Schiavone). Application monopage découplée, consommant
l'API Django REST du projet.

## Pile technique

- React 18 + TypeScript
- Vite (serveur de développement et build)
- Tailwind CSS (thème dérivé de la charte graphique)
- React Router (navigation)
- Axios (couche d'accès aux données)

## Démarrage

```bash
npm install
cp .env.example .env   # ajuster l'URL de l'API si nécessaire
npm run dev
```

Le serveur de développement démarre sur http://localhost:5173.

## Scripts

| Script             | Rôle                                            |
| ------------------ | ----------------------------------------------- |
| `npm run dev`      | Serveur de développement avec rechargement à chaud |
| `npm run build`    | Vérification des types puis build de production |
| `npm run preview`  | Prévisualisation du build de production         |
| `npm run lint`     | Analyse statique (ESLint)                       |
| `npm run format`   | Formatage du code (Prettier)                    |
| `npm test`         | Tests unitaires (Vitest, fichiers `*.test.ts`)  |
| `npm run test:e2e` | Parcours critiques de bout en bout (Playwright) |
| `npm run test:e2e:api` | Parcours des écrans branchés, contre le vrai serveur |

Les tests de bout en bout (`e2e/*.e2e.ts`) démarrent eux-mêmes l'application
en mode simulation (latence 0) et utilisent le Chrome installé sur le poste :
connexion (refus, compte de terrain, session refusée, redirection, accès),
sous-sections pilotées par l'adresse, chiffres clés qui ouvrent leur liste
filtrée, tutoriel.

`npm run test:e2e:api` rejoue les écrans branchés (authentification,
référentiels, paramétrage, gammes, import CSV) contre le serveur Django
local (données de démonstration), sans en modifier les données ; le mot de
passe de démonstration est lu dans `E2E_MOT_DE_PASSE`, jamais écrit dans le
dépôt.

## Structure

```
src/
  app/                  Composition de l'application
  routes/               Définition de la navigation
  config/               Navigation et paramètres réglables de l'application
  components/ui/        Bibliothèque de composants d'interface réutilisables
  components/templates/ Gabarits de page partagés entre les modules
  features/             Modules métier (auth, dashboard, avancement, stock,
                        referentiels, admin, synchronisation, acquereur,
                        tutoriel)
  lib/                  Règles de gestion et utilitaires transverses
  lib/api/              Client HTTP et couche d'accès aux données
  lib/mocks/            Adaptateur de simulation
  types/                Modèles de données partagés
  theme/                Jetons de style dérivés de la charte
```

## Pages de référence

Deux écrans servent de référence pendant le développement. Ils ne font pas partie
du parcours utilisateur et ne figurent pas dans la navigation.

| Chemin           | Contenu                                                       |
| ---------------- | ------------------------------------------------------------- |
| `/design-system` | Couleurs, typographie, rayons, élévations et iconographie      |
| `/ui-kit`        | Tous les composants d'interface et le gabarit de page partagé  |

## Conventions d'interface

Les composants de `components/ui` ne contiennent aucune donnée métier : tout leur
contenu arrive par leurs propriétés, ce qui leur permet de servir indifféremment le
module stock, le module avancement ou l'espace acquéreur. Les écrans destinés à un
rôle consultant réutilisent les mêmes composants et le même gabarit, avec la
propriété `lectureSeule`, plutôt qu'une seconde version de l'écran.

Les valeurs de style vivent toutes dans `src/index.css` : couleurs, rayons, ombres,
durées et courbes d'animation. Les composants s'y réfèrent par des classes
utilitaires et n'écrivent jamais une valeur en dur. Seules les propriétés
`transform` et `opacity` sont animées, et la préférence système de mouvement
réduit ramène l'affichage à son état final immédiatement.

## Paramètres réglables

Tout ce qui relève d'un choix d'exploitation plutôt que d'un choix de style est
déclaré dans `src/config/parametres.ts` : fréquence des rappels d'alerte par
degré d'urgence, rôles destinataires par degré d'urgence, escalade, canaux de
diffusion, durée d'affichage des notifications, et facteur de pré-remplissage du
seuil de confort. Aucun composant ne lit ce fichier. Un écran ou un fournisseur
le consulte et transmet la valeur par propriété, de sorte qu'un composant reste
réutilisable dans un contexte où le paramètre serait différent.

Le seuil de confort d'un article est une donnée du référentiel, portée par
l'article lui-même. Le facteur déclaré dans les paramètres ne s'y substitue pas :
il pré-remplit le champ à la création d'une fiche, et sert de repli d'affichage
pour une fiche antérieure au champ. Les destinataires des alertes sont choisis
par rôle depuis l'écran d'administration ; les adresses viennent du compte de
chaque utilisateur et ne sont jamais recopiées dans la configuration.

L'escalade est une option, inactive par défaut et activable depuis
l'administration. Quand elle est active, une alerte restée sans suite après un
nombre configurable de rappels part aussi vers les rôles d'escalade, qui
s'ajoutent aux destinataires habituels sans les remplacer.

Ces valeurs s'appliquent tant que l'API ne sert pas la configuration de
l'entreprise. Elles sont destinées à être remplacées par la réponse de l'endpoint
de paramétrage, puis à devenir modifiables depuis l'écran d'administration.

## Règles de gestion partagées

`src/lib/seuils.ts` porte le classement d'un stock par rapport à ses seuils :
vide à l'épuisement, critique sous le seuil d'alerte, mini dès que le seuil
d'alerte est atteint, plein au-delà du seuil de confort. Un stock n'est jamais
négatif ; une quantité inférieure ou égale à zéro est un stock vide. Le fichier
expose aussi le degré d'urgence associé à chaque niveau, qui sert de clé aux
paramètres d'alerte. Ces fonctions sont séparées des composants pour servir aussi
bien à l'affichage qu'au tri, au filtrage et au déclenchement des rappels.

## Configuration

Les données métier ne sont jamais écrites dans les composants : elles transitent
par la couche d'accès (`lib/api`). En l'absence d'API disponible, l'adaptateur de
simulation (`lib/mocks`) répond aux mêmes appels. Le basculement entre simulation
et API réelle se fait via `VITE_USE_MOCKS`, sans modifier les composants.

### Brancher le web sur le serveur

1. Lancer Django (`python manage.py runserver`, port 8000).
2. Dans `.env` : `VITE_USE_MOCKS=false` et `VITE_API_BASE_URL=/api`.
3. `npm run dev` : Vite relaie `/api` vers `VITE_PROXY_API`
   (`http://127.0.0.1:8000` par défaut), sans CORS.

Authentification (`lib/api/jeton.ts`, `app/SessionProvider.tsx`) :

- le jeton renvoyé par `POST /auth/connexion` part dans l'en-tête
  `Authorization: Bearer` de chaque requête ; il est gardé dans le stockage
  de session de l'onglet (le serveur n'utilise pas de cookie) ;
- un 401 sur un appel ordinaire ferme la session et l'écran de connexion
  l'explique ;
- le menu et la garde de route lisent les écrans de la session (droits
  effectifs servis à la connexion) ; la matrice complète n'est chargée que
  pour un compte qui a `api.droits.lire` ;
- les codes de rôle sont en majuscules côté serveur, en minuscules dans le
  web : la conversion se fait dans la couche d'accès ;
- la simulation applique le même contrat (jeton exigé partout sauf à la
  connexion, droits servis à la connexion, mot de passe initial exigé).

Actions d'écriture (référentiels, paramétrage, gammes, administration) :

- un bouton n'apparaît que si la session porte les permissions d'API que le
  serveur exige pour l'action (`config/capacites.ts` de chaque module, lues
  par `usePeut`) ; la simulation sert les mêmes permissions par rôle
  (`lib/mocks/permissions-api-grand-bassam.ts`, copie de la démonstration) ;
- un refus du serveur affiche sa raison (`messageErreurApi` : raison d'un
  champ, sinon message, par exemple un 409 sur une gamme).
