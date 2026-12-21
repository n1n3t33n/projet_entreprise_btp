# Guide de test — ChantierSync

<p class="garde">Italia Construction · Schiavone Group — chantier de Grand-Bassam<br>
Contrôles automatiques et rapports, recette des écrans et recette complète de l'API · version du 14 décembre 2026</p>

Ce guide explique, étape par étape, comment vérifier que ChantierSync
fonctionne : d'abord les contrôles automatiques de chaque partie, puis une
recette des écrans web et mobile, enfin la recette complète des 95 routes
de l'API, à rejouer dans une console PowerShell.

> **Règles.** Les tests automatiques du serveur créent et détruisent leur
> propre base : ils ne touchent jamais la base de développement. Pour la
> recette de l'API, préférez une base jetable (§ 3, « Sur quelle base
> tester »). Mot de passe de tous les comptes de démonstration : celui que
> l'équipe vous a communiqué (valeur de `DEMO_MOT_DE_PASSE` du serveur). Il
> n'est écrit dans aucun guide.

**Sommaire**

[TOC]

## 0. Tout lancer en une commande

Depuis `code\`, dans PowerShell :

```powershell
.\outils\tester_tout.ps1                          # serveur, web et mobile
.\outils\tester_tout.ps1 -Parties backend         # une seule partie
.\outils\tester_tout.ps1 -Parties web -SansE2E    # sans les parcours Playwright
```

Le script enchaîne tous les contrôles du § 1 ; un échec n'arrête pas les
suivants. Il se termine par un tableau récapitulatif et rend le code 0 si
tout a réussi, 1 sinon. Si PowerShell refuse d'exécuter le script, lancez
une fois `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`.

### 0.1 Rapports générés automatiquement

Chaque exécution de tests met le rapport à jour, que l'on passe par le
script ou que l'on lance une suite seule (`python -m pytest`, `npm test`,
`npm run test:e2e`) :

| Fichier (dans `code\rapports\`) | Contenu |
| --- | --- |
| `index.html` | **rapport complet** : verdict, une ligne par suite (total, réussis, échecs, ignorés, durée, date), couverture, contrôles, détail des échecs, historique |
| `RAPPORT.md` | le même rapport, lisible dans VS Code |
| `historique.csv` | une ligne par exécution de chaque suite (à ouvrir dans un tableur) |
| `backend\couverture\index.html` | couverture du serveur, fichier par fichier, lignes non testées surlignées |
| `web\e2e\index.html` | rapport Playwright : chaque parcours, ses étapes et, en cas d'échec, la trace |
| `backend\tests.xml`, `web\*.xml`, `mobile\tests.json` | résultats bruts (JUnit / JSON), relus par le rapport |

Ces fichiers ne sont pas versionnés (ils changent à chaque exécution). Pour
régénérer la page sans relancer de test : `python outils\rapport_tests.py`.
Les tests mobiles n'alimentent le rapport que lancés par le script (ou avec
`flutter test --file-reporter json:..\..\rapports\mobile\tests.json`).

**Lire le rapport.** Le verdict en tête n'est « réussi » que si aucune
suite ni aucun contrôle n'a échoué. Une suite « jamais lancé » n'a pas
encore été exécutée sur ce poste. En cas d'échec, la section « Échecs »
donne le nom exact du test et le message : corriger, puis relancer ce test
seul (par exemple `python -m pytest -k nom_du_test`) : le rapport se met à
jour.

## 1. Contrôles automatiques

### 1.1 Serveur (Django)

Depuis `code\backend`, l'environnement virtuel activé
(`..\venv\Scripts\Activate.ps1`) :

| Contrôle | Commande | Attendu |
| --- | --- | --- |
| Style et erreurs courantes | `python -m ruff check .` | `All checks passed!` |
| Mise en forme | `python -m black --check .` | aucun fichier à reformater |
| Conventions | `python -m flake8` | aucune sortie |
| Types | `python -m mypy .` | `Success: no issues found` |
| Sécurité du code | `python -m bandit -c pyproject.toml -r .` | aucun problème |
| Failles connues des dépendances | `python -m pip_audit -r requirements\dev.txt -r requirements\production.txt --no-deps --disable-pip` | aucune vulnérabilité |
| Migrations à jour | `python manage.py makemigrations --check --dry-run` | `No changes detected` |
| Tests et couverture | `python -m pytest --cov` | tous réussis (330 au 14 décembre 2026) ; couverture ≥ 80 %, sinon échec (95,3 % mesurés) |
| Réglages de production | `$env:DJANGO_SETTINGS_MODULE="configuration.reglages.production"; python manage.py check --deploy` | seul le préchargement HSTS est signalé (volontaire tant que le domaine n'est pas choisi) |

La suite de tests couvre notamment : connexion et verrouillage, matrice des
droits, séparation des tâches, immuabilité des journaux (y compris en base),
stock et inventaire, avancement, synchronisation (lots rejoués, versions de
référence), notifications, pilotage, espace acquéreur, sauvegarde et
restauration, et l'affichage de l'administration avec les réglages de
développement.

L'essai de charge (Locust) et la documentation interactive de l'API sont
décrits dans `code\backend\README.md` (« Essai de charge », « Documentation
et essai de l'API ») ; voir aussi le § 3.0 ci-dessous.

### 1.2 Poste de pilotage web

Depuis `code\frontend\web` :

| Contrôle | Commande | Attendu |
| --- | --- | --- |
| Types | `npx tsc -b` | aucune erreur |
| Analyse statique | `npm run lint` | 0 erreur, 0 avertissement |
| Mise en forme | `npm run format:check` | `All matched files use Prettier code style!` |
| Tests unitaires | `npm test` | tous réussis (156 au 19 décembre 2026) |
| Construction | `npm run build` | `built in …` |
| Parcours de bout en bout | `npm run test:e2e` | 22 réussis (connexion, session refusée, compte de terrain, sous-sections, sorties de stock à valider, chiffres clés, tutoriel, petit écran) |
| Parcours contre le vrai serveur | `npm run test:e2e:api` (voir ci-dessous) | 10 réussis |
| Failles des dépendances | `npm audit` | `found 0 vulnerabilities` |

Les parcours de bout en bout démarrent eux-mêmes l'application en mode
simulation et utilisent le Chrome installé : aucun serveur à lancer.

Les parcours contre le vrai serveur vérifient les écrans branchés :
l'authentification (droits de l'administrateur, menu réduit du commercial,
refus d'un compte de terrain, session refusée, déconnexion), puis les
référentiels, le paramétrage, les gammes et l'import CSV (boutons accordés
selon les permissions du serveur, statut d'un logement, paramètre du
chantier, analyse d'un fichier), enfin le stock (alertes, sortie à valider
ouverte sans décision, file de validation absente pour la direction). Ils ne
réenregistrent que des valeurs inchangées, ne décident d'aucune sortie et
n'importent rien : les rejouer ne modifie pas les données. Lancez d'abord le serveur Django
(`python manage.py runserver`, données de démonstration chargées), puis,
dans `code\frontend\web`, en donnant le mot de passe de démonstration par
l'environnement (il n'est écrit dans aucun fichier du web) :

```powershell
$env:E2E_MOT_DE_PASSE = "<mot de passe de démonstration>"
npm run test:e2e:api
```

### 1.3 Application mobile

Depuis `code\frontend\mobile` :

| Contrôle | Commande | Attendu |
| --- | --- | --- |
| Analyse | `flutter analyze` | 0 erreur, 0 avertissement (seulement des informations de dépréciation liées à Flutter 3.50) |
| Mise en forme | `dart format --set-exit-if-changed lib test` | `0 changed` |
| Tests | `flutter test` | `All tests passed!` (135 réussis au 14 décembre 2026, 23 captures sautées par défaut) |
| Captures d'écran | `flutter test test/apercus --dart-define=APERCUS=true` | 23 réussis ; images dans `build/apercus/` |
| Construction Android | `flutter build apk --debug` | `Built build\app\outputs\flutter-apk\app-debug.apk` |

Les captures permettent de contrôler le rendu des écrans sans téléphone :
ouvrez les images de `build/apercus/` et vérifiez que textes et icônes
s'affichent.

## 2. Recette des écrans

Les écrans fonctionnent aujourd'hui avec des données simulées : cette
recette vérifie les parcours et l'affichage. L'authentification
(connexion, session, droits, comptes), les référentiels, le paramétrage,
les gammes et l'import CSV sont déjà branchés au serveur : les lignes W24 à
W31 les vérifient contre lui.

### 2.1 Poste de pilotage web

Lancez `npm run dev` dans `code\frontend\web`, ouvrez
`http://localhost:5173`, puis pour chaque ligne : connectez-vous, faites
l'action, comparez au résultat attendu, déconnectez-vous.

À la première connexion de chaque compte, la visite guidée s'ouvre : cliquez
sur **Passer la visite**, sauf pour W21 et W22 qui la vérifient.

| # | Compte | Action | Résultat attendu |
| --- | --- | --- | --- |
| W1 | `y.bamba` + mauvais mot de passe | se connecter | message d'erreur, pas de connexion |
| W2 | `y.bamba` | se connecter | menu : Référentiels, Paramétrage, Administration, Synchronisation |
| W3 | `a.kouassi` | se connecter | menu : Tableau de bord, Avancement, Journal d'exécution, Stock |
| W4 | `s.traore` | se connecter | menu : Avancement seul |
| W5 | `m.diallo` | ouvrir Espace acquéreur | logement A01 seul, étapes et dates, aucun nom d'ouvrier |
| W6 | `k.n-guessan` | Tableau de bord, onglets Par zone / Par corps d'état / Par logement | les trois vues s'affichent |
| W7 | `k.n-guessan` | Stock › filtre « Critique » | seuls les articles critiques restent |
| W8 | `k.n-guessan` | Gammes › Villa 3 pièces v2 (brouillon) | poids total 106 % signalé |
| W9 | `k.n-guessan` | Journal d'exécution › filtre par intervenant | la liste se réduit |
| W10 | `y.bamba` | Administration › Matrice : décocher « Avancement » pour Commercial, Enregistrer ; se reconnecter avec `s.traore` | l'écran Avancement n'est plus proposé (penser à recocher) |
| W11 | `y.bamba` | Administration › Appareils › Révoquer | statut « Révoqué » |
| W12 | `y.bamba` | Administration › Import CSV › Analyser le fichier | contrôle ligne par ligne affiché |
| W13 | tout compte | boutons FR / EN / IT puis Clair / Sombre | textes traduits, thème appliqué |
| W14 | `a.kouassi` puis `k.n-guessan` | Tableau de bord | graphiques adaptés au rôle ; aucun graphique en double sur une même page |
| W15 | `k.n-guessan` | Avancement › cliquer un chiffre clé | la liste s'ouvre déjà filtrée ; le filtre figure dans l'adresse (`?…`) |
| W16 | `k.n-guessan` | ouvrir `/stock/arborescence`, puis l'onglet Articles | la sous-section suit l'adresse ; menu latéral et fil d'Ariane la montrent |
| W17 | tout compte | relancer `npm run dev` avec `VITE_MOCK_LATENCE_MS=3000`, puis `7000` (fichier `.env`) | rien avant 2 s, une roue de 2 à 5 s, une phrase d'attente au-delà ; jamais d'attente quand la réponse est immédiate |
| W18 | `y.bamba` | Référentiels › Catalogue › un article › photo (JPEG ou PNG) | « Photo enregistrée » ; la photo remplace l'illustration de la famille ; « Photo retirée » au retrait |
| W19 | tout compte | réduire la fenêtre à 360 px de large | aucun texte coupé ni débordement horizontal |
| W20 | `y.bamba` | Administration › Réglages : mettre 5 à « Lignes par page dans les listes », Enregistrer ; ouvrir Référentiels ; revenir et Rétablir | 5 lignes par page, changement inscrit au journal d'audit, puis retour à 12 ; la valeur 3 est refusée |
| W21 | chacun des cinq comptes, dans une fenêtre de navigation privée | se connecter, « Commencer », puis « Suivant » jusqu'au bout | 5 à 8 étapes ; chacune éclaire l'écran dont elle parle ; la dernière ouvre « Vos premières missions » ; après rechargement, la visite ne revient pas |
| W22 | `a.kouassi` | Aide (en haut à droite) : cocher une mission, « Y aller », recharger la page, rouvrir l'aide, « Revoir la visite guidée » | la mission reste cochée, le bon écran s'ouvre, la visite recommence ; Échap la ferme |
| W23 | tout compte | fenêtre à 360 px de large : ouvrir le menu (en haut à gauche), choisir un écran | le menu passe par-dessus la page, puis se ferme |
| W24 | `magasinier` | se connecter | message « Ce compte s'utilise sur l'application mobile de chantier… », pas de connexion |
| W25 | `y.bamba` | Administration › Comptes › Nouveau compte, sans mot de passe, puis avec 8 caractères | le mot de passe initial est exigé, puis refusé comme trop court ; avec 12 caractères ou plus, le compte est créé |
| W26 | `a.kouassi` | serveur réel (voir ci-dessous) : se connecter ; F12 › Application › Stockage de session › `chantiersync.session` : changer une lettre du jeton ; recharger la page | le serveur refuse le jeton : retour à la connexion avec « Votre session a pris fin. Connectez-vous à nouveau. » (même effet au bout de la durée de session, 8 h par défaut) |
| W27 | `s.traore` | serveur réel : se connecter, taper `/administration` dans l'adresse | retour sur Avancement : l'adresse ne contourne pas les droits |
| W28 | `k.n-guessan` | serveur réel : Référentiels › Catalogue, puis Chantiers & zones : choisir un logement, Modifier, changer le statut, Enregistrer | pas de « Nouvel article » au catalogue (tenu par l'administrateur) ; le logement affiche À venir, En cours ou Livré, et le nouveau statut est gardé après rechargement |
| W29 | `y.bamba` | serveur réel : Référentiels › Catalogue et Magasins | « Nouvel article » et « Nouveau magasin » présents |
| W30 | `k.n-guessan` | serveur réel : Paramétrage › Paramètres : Modifier un paramètre, Enregistrer | « Paramètre modifié » ; avec plusieurs chantiers, un sélecteur choisit celui dont on lit les paramètres |
| W31 | `y.bamba` | serveur réel : Administration › Import CSV : choisir Magasins, « Partir de l'exemple », Analyser ; puis remplacer l'en-tête par `code;nom;ville` et analyser | colonnes attendues affichées (obligatoires marquées *) ; « 1 ligne(s) valide(s) » ; puis le message « Colonne(s) inconnue(s) : ville… » au lieu d'une erreur technique |

Pour W24 à W31 contre le vrai serveur : lancez Django
(`python manage.py runserver`), puis dans `code\frontend\web` mettez
`VITE_USE_MOCKS=false` dans `.env` et relancez `npm run dev`. Vite relaie
`/api` vers `http://127.0.0.1:8000` ; aucun réglage CORS n'est nécessaire.
Les écrans Stock, Avancement, Journal, Équipes, Synchronisation et Espace
acquéreur ne sont pas encore branchés : en mode serveur, ils peuvent afficher
des erreurs jusqu'aux étapes suivantes.

### 2.2 Application mobile

Lancez `flutter run` (téléphone ou émulateur). Pour chaque compte, le mot
de passe est celui de la démonstration (en mode simulation, le bouton du
compte le remplit) ; à la première connexion, définissez un
PIN à 6 chiffres, puis touchez **Passer la visite** (sauf pour M17).

| # | Compte | Action | Résultat attendu |
| --- | --- | --- | --- |
| M1 | `magasinier` | se connecter, définir un PIN, fermer, rouvrir | déverrouillage par PIN |
| M2 | `magasinier` | onglets | Stock, Historique, Synchro, Profil |
| M3 | `magasinier` | Sortie rapide : article, quantité, logement, corps d'état, valider | « Stock après saisie » juste ; sortie enregistrée sur l'appareil |
| M4 | `magasinier` | Inventaire tournant : saisir un comptage différent du stock attendu | justification obligatoire avant de passer à la suite |
| M5 | `gestionnaire` | À valider › Demandes | Approuver / Refuser ; sa propre saisie est verrouillée |
| M6 | `technicien` | fiche de route › une étape : pointage, métré, contrôles | « Déclarer l'étape terminée » ne s'active qu'une fois le métré atteint et tout coché |
| M7 | `technicien` | Déclarer un blocage sans choisir de nature | bouton inactif, « Complétez les champs obligatoires » |
| M8 | `chef` | À valider › Étapes à contrôler › Valider | l'étape passe en « Validée » |
| M9 | `chef` | Réaffecter une étape | réaffectation tracée |
| M10 | tout compte | Profil › langue italienne, thème sombre | textes et couleurs changent |
| M11 | `technicien` | mode avion, faire une saisie, revenir en ligne | bandeau « en attente », puis « Données à jour » |
| M12 | `chef` | Accueil › carte « Parcours des étapes » › « À contrôler » | l'écran des étapes à contrôler s'ouvre ; les autres étapes mènent aux fiches |
| M13 | `magasinier` | Stock › Registre › un article | en-tête de l'écran : « Stock › Registre du stock » au-dessus du titre |
| M14 | tout compte | changer d'onglet après avoir fait défiler une liste, puis revenir | la liste est restée à la même position |
| M15 | tout compte | réglages du téléphone : texte au plus grand, langue italienne | aucun texte coupé au milieu d'un mot, aucun débordement (bandes jaunes et noires) |
| M16 | `magasinier` | Stock › Registre | chaque article a l'illustration de sa famille (ciment, acier, plomberie…) |
| M17 | chacun des cinq comptes | première ouverture : « Commencer », puis « Suivant » jusqu'au bout | 8 étapes ; chacune éclaire la zone dont elle parle ; la dernière ouvre « Vos premières missions » |
| M18 | `magasinier` | Profil › Aide et prise en main : cocher une mission, « Y aller », verrouiller puis rouvrir l'application | la mission reste cochée, la visite ne se rouvre pas seule |
| M19 | tout compte | relancer la visite, puis bouton retour du téléphone | la visite se ferme, l'application reste ouverte |

> M11 et la révocation d'un téléphone ne prennent tout leur sens qu'avec le
> serveur réel : à refaire après le branchement.

## 3. Recette complète de l'API

### 3.0 Lire et essayer l'API dans le navigateur

Serveur lancé (`python manage.py runserver 8000`), connectez-vous d'abord
sur `http://localhost:8000/admin/` avec `y.bamba` (seul compte ayant le droit
de lire la documentation), puis :

- **ReDoc** — `http://localhost:8000/api/docs/redoc/` : lecture du contrat
  (chaque route, ses paramètres, ses corps, ses réponses, ses droits). ReDoc
  n'envoie pas de requête ;
- **Swagger** — `http://localhost:8000/api/docs/swagger/` : essai réel.
  1. `POST /api/auth/connexion` › « Try it out » › identifiant et mot de
     passe du compte **dont on veut vérifier les droits** › « Execute » ;
  2. copier la valeur `jeton` de la réponse › bouton « Authorize » › coller ;
  3. essayer les routes : 200/201 attendu pour ce que le rôle peut faire,
     403 pour le reste, 400 pour une saisie invalide, 409 pour un conflit ;
  4. changer de rôle : refaire 1 et 2 avec un autre compte.

Les essais écrivent dans la base : faites-les sur une base de démonstration,
rechargée ensuite par `python manage.py charger_demo`.

Cette partie reprend le guide de test de l'API
(`cadrage/api/guide-de-test-api.md`). Il a été joué en entier sur une base
de démonstration fraîche : **329 vérifications, 0 écart**.

<!-- inclure: ../../api/guide-de-test-api.md -->
