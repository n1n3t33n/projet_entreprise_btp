# ChantierSync — application mobile de chantier

Application Flutter des équipes terrain (magasinier, technicien, chef de
chantier, responsable technique, gestionnaire de stock), pensée « hors-ligne
d'abord » : les saisies sont enregistrées dans une base locale puis
synchronisées avec le serveur dès que le réseau revient.

## Lancer l'application

Prérequis : Flutter 3.50 ou plus (`flutter doctor`), puis une fois :

```bash
flutter pub get --enforce-lockfile
```

| Cible | Commande | Usage |
| --- | --- | --- |
| Téléphone Android ou émulateur | `flutter run` | Usage réel : base locale **chiffrée** (SQLCipher) |
| Chrome | `flutter run -d chrome` | Recette et démonstration sans téléphone |
| Edge | `flutter run -d edge` | Idem |

Par défaut, l'application parle à un **serveur simulé** (aucun serveur à
démarrer). Pour viser le vrai serveur Django :

```bash
flutter run -d chrome --dart-define=API_SIMULEE=false --dart-define=API_BASE_URL=http://127.0.0.1:8000/api
```

Comptes du serveur simulé : `magasinier`, `technicien`, `chef`,
`gestionnaire`, `responsable` (n'importe quel mot de passe non vide), puis un
code PIN de 6 chiffres choisi au premier lancement.

### Particularités du navigateur

- La base locale est une SQLite WebAssembly (`web/sqlite3.wasm`, même version
  que le paquet `sqlite3` de `pubspec.lock`) conservée dans l'IndexedDB du
  navigateur. **Elle n'est pas chiffrée** : le navigateur sert à tester,
  jamais à l'usage réel sur chantier.
- En mettant à jour le paquet `sqlite3`, remplacer `web/sqlite3.wasm` par celui
  de la même version :
  `gh release download sqlite3-<version> -R simolus3/sqlite3.dart -p sqlite3.wasm -D web --clobber`.
- La caméra (code-barres, photo) dépend des autorisations du navigateur.
- Pour repartir de zéro : outils de développement › Application › IndexedDB ›
  supprimer `chantiersync`.

## Contrôles avant chaque commit

```bash
flutter analyze
dart format --set-exit-if-changed lib test
flutter test
```

Le script `../../outils/tester_tout.ps1` les enchaîne avec ceux du serveur et
du web, et régénère le rapport commun `code/rapports/`.
