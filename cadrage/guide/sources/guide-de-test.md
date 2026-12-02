# Guide de test — ChantierSync

<p class="garde">Italia Construction · Schiavone Group — chantier de Grand-Bassam<br>
Contrôles automatiques, recette des écrans et recette complète de l'API · version du 2 décembre 2026</p>

Ce guide explique, étape par étape, comment vérifier que ChantierSync
fonctionne : d'abord les contrôles automatiques de chaque partie, puis une
recette des écrans web et mobile, enfin la recette complète des 95 routes
de l'API, à rejouer dans une console PowerShell.

> **Règles.** Les tests automatiques du serveur créent et détruisent leur
> propre base : ils ne touchent jamais la base de développement. Pour la
> recette de l'API, préférez une base jetable (§ 3, « Sur quelle base
> tester »). Mot de passe de tous les comptes de démonstration :
> **`ChantierSync2026!`**.

**Sommaire**

[TOC]

## 1. Contrôles automatiques

### 1.1 Serveur (Django)

Depuis `code\backend`, l'environnement virtuel activé
(`..\venv\Scripts\Activate.ps1`) :

| Contrôle | Commande | Attendu |
| --- | --- | --- |
| Style et erreurs courantes | `python -m ruff check .` | `All checks passed!` |
| Mise en forme | `python -m black --check .` | aucun fichier à reformater |
| Types | `python -m mypy .` | `Success: no issues found` |
| Sécurité du code | `python -m bandit -c pyproject.toml -r .` | aucun problème |
| Failles connues des dépendances | `python -m pip_audit -r requirements\dev.txt -r requirements\production.txt` | aucune vulnérabilité |
| Migrations à jour | `python manage.py makemigrations --check --dry-run` | `No changes detected` |
| Tests et couverture | `python -m pytest --cov` | tous réussis (306 au 2 décembre 2026) |
| Réglages de production | `$env:DJANGO_SETTINGS_MODULE="configuration.reglages.production"; python manage.py check --deploy` | seul le préchargement HSTS est signalé (volontaire tant que le domaine n'est pas choisi) |

La suite de tests couvre notamment : connexion et verrouillage, matrice des
droits, séparation des tâches, immuabilité des journaux (y compris en base),
stock et inventaire, avancement, synchronisation (lots rejoués, versions de
référence), notifications, pilotage, espace acquéreur, sauvegarde et
restauration, et l'affichage de l'administration avec les réglages de
développement.

### 1.2 Poste de pilotage web

Depuis `code\frontend\web` :

| Contrôle | Commande | Attendu |
| --- | --- | --- |
| Types | `npx tsc -b` | aucune erreur |
| Analyse statique | `npm run lint` | 0 erreur (un avertissement connu dans `SupervisionAppareils.tsx`) |
| Mise en forme | `npm run format:check` | `All matched files use Prettier code style!` |
| Construction | `npm run build` | `built in …` |

Le projet web n'embarque pas encore de tests de bout en bout (Playwright) :
ils sont à installer avec le branchement au serveur.

### 1.3 Application mobile

Depuis `code\frontend\mobile` :

| Contrôle | Commande | Attendu |
| --- | --- | --- |
| Analyse | `flutter analyze` | 0 erreur, 0 avertissement (seulement des informations de dépréciation liées à Flutter 3.50) |
| Mise en forme | `dart format --set-exit-if-changed lib test` | `0 changed` |
| Tests | `flutter test` | `All tests passed!` (60 réussis, 23 captures sautées par défaut) |
| Captures d'écran | `flutter test test/apercus --dart-define=APERCUS=true` | 23 réussis ; images dans `build/apercus/` |
| Construction Android | `flutter build apk --debug` | `Built build\app\outputs\flutter-apk\app-debug.apk` |

Les captures permettent de contrôler le rendu des écrans sans téléphone :
ouvrez les images de `build/apercus/` et vérifiez que textes et icônes
s'affichent.

## 2. Recette des écrans

Les écrans fonctionnent aujourd'hui avec des données simulées : cette
recette vérifie les parcours et l'affichage, pas encore les échanges avec
le serveur.

### 2.1 Poste de pilotage web

Lancez `npm run dev` dans `code\frontend\web`, ouvrez
`http://localhost:5173`, puis pour chaque ligne : connectez-vous, faites
l'action, comparez au résultat attendu, déconnectez-vous.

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

### 2.2 Application mobile

Lancez `flutter run` (téléphone ou émulateur). Pour chaque compte, le mot
de passe est `ChantierSync2026!` ; à la première connexion, définissez un
PIN à 6 chiffres.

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

> M11 et la révocation d'un téléphone ne prennent tout leur sens qu'avec le
> serveur réel : à refaire après le branchement.

## 3. Recette complète de l'API

Cette partie reprend le guide de test de l'API
(`cadrage/api/guide-de-test-api.md`). Il a été joué en entier sur une base
de démonstration fraîche : **329 vérifications, 0 écart**.

<!-- inclure: ../../api/guide-de-test-api.md -->
