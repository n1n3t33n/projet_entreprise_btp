import 'package:flutter/foundation.dart';

import '../config/env.dart';

/// Ce que le téléphone dit de lui-même à la connexion en ligne (bloc
/// « appareil », SQ-5 étape 3). Le serveur enrôle l'appareil à la première
/// connexion, puis le reconnaît à son empreinte : le jeton reçu lui est lié,
/// et l'administrateur peut le révoquer (EF-AUT-06).
///
/// L'empreinte n'est pas un identifiant matériel (numéro de série, IMEI) :
/// c'est un tirage aléatoire fait une fois et gardé au coffre. Elle ne dit
/// donc rien de la personne ni du téléphone, mais reste stable tant que
/// l'application est installée.
@immutable
class IdentiteAppareil {
  const IdentiteAppareil({
    required this.empreinte,
    required this.plateforme,
    this.versionApplication = Env.versionApplication,
  });

  final String empreinte;

  /// Système du téléphone (« android », « ios »…), affiché à l'administrateur.
  final String plateforme;
  final String versionApplication;

  /// Corps attendu par `POST /api/auth/connexion` (champ `appareil`).
  Map<String, dynamic> versJson() => {
    'empreinte_materiel': empreinte,
    'plateforme': plateforme,
    'version_application': versionApplication,
  };
}

/// Plateforme courante, en minuscules (`android`, `ios`, `web`…).
String plateformeCourante() =>
    kIsWeb ? 'web' : defaultTargetPlatform.name.toLowerCase();
