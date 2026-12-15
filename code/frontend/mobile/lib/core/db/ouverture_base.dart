// Point d'entrée unique de l'ouverture de la base locale.
//
// Sur appareil (Android, iOS) : base SQLCipher chiffrée
// (ouverture_chiffree.dart). Dans un navigateur : SQLite WebAssembly non
// chiffrée, pour la recette seulement (ouverture_web.dart). Le choix se fait
// à la compilation, selon la plateforme visée.
export 'ouverture_chiffree.dart'
    if (dart.library.js_interop) 'ouverture_web.dart';
