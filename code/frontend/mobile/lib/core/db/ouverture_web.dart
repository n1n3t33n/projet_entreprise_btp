import 'package:drift/drift.dart';
import 'package:drift/wasm.dart';
import 'package:sqlite3/wasm.dart';

// Ouverture de la base locale dans un navigateur (Chrome, Edge), pour tester
// l'application sans téléphone. SQLCipher repose sur des bibliothèques natives
// (dart:ffi) absentes du web : la base est ici une SQLite compilée en
// WebAssembly (`web/sqlite3.wasm`, même version que le paquet sqlite3),
// conservée dans l'IndexedDB du navigateur.
//
// Elle n'est PAS chiffrée : le navigateur sert à la recette et à la
// démonstration, jamais à l'usage réel sur chantier, qui passe par l'APK
// Android (ouverture_chiffree.dart).

/// Nom de la base dans l'IndexedDB du navigateur.
const _nomStockage = 'chantiersync';

/// Rien à préparer sur le web : pas de bibliothèque native à enregistrer.
Future<void> preparerSqlCipher() async {}

/// Ouvre la base locale du navigateur. [cle] est ignorée : le chiffrement
/// SQLCipher n'existe pas en WebAssembly (voir l'en-tête du fichier).
QueryExecutor ouvrirBaseChiffree(String cle) {
  return LazyDatabase(() async {
    final sqlite3 = await WasmSqlite3.loadFromUrl(Uri.parse('sqlite3.wasm'));
    final stockage = await IndexedDbFileSystem.open(dbName: _nomStockage);
    sqlite3.registerVirtualFileSystem(stockage, makeDefault: true);
    return WasmDatabase(sqlite3: sqlite3, path: '/$_nomStockage.db');
  });
}
