import 'package:flutter_riverpod/flutter_riverpod.dart';

/// Fonctions de terrain que le mobile sait afficher mais que le serveur
/// n'enregistre pas encore : elles sont absentes du MPD v0.1 (incohérence
/// I-44, décision A7 du 2026-12-15).
///
/// En v1, elles sont **masquées par défaut** : on ne livre pas d'écran qui ne
/// sauvegarde rien. Le code et les données restent en place, pour les
/// réactiver en v1.1 si le pilote montre que les chefs en ont besoin (après
/// modélisation côté serveur).
///
/// Réactivation à la compilation, sans toucher au code :
/// `--dart-define=FONCTIONS_HORS_MPD=pointage,metre,controles,gravite`.
class FonctionsTerrain {
  const FonctionsTerrain({
    this.pointage = false,
    this.metre = false,
    this.controles = false,
    this.graviteRetard = false,
  });

  /// Chronomètre d'une étape, pause et reprise.
  final bool pointage;

  /// Métré réalisé par rapport au métré cible de l'étape.
  final bool metre;

  /// Points de contrôle de la gamme opératoire, cochés un par un.
  final bool controles;

  /// Gravité et retard estimé saisis avec un blocage.
  final bool graviteRetard;

  /// Réglage de la v1 : tout ce qui est hors modèle est masqué.
  static const FonctionsTerrain v1 = FonctionsTerrain();

  /// Toutes les fonctions visibles (démonstrations, tests du comportement
  /// historique).
  static const FonctionsTerrain toutes = FonctionsTerrain(
    pointage: true,
    metre: true,
    controles: true,
    graviteRetard: true,
  );

  /// Lit la liste passée à la compilation (`FONCTIONS_HORS_MPD`).
  factory FonctionsTerrain.depuisListe(String liste) {
    final noms = liste
        .split(',')
        .map((nom) => nom.trim().toLowerCase())
        .where((nom) => nom.isNotEmpty)
        .toSet();
    return FonctionsTerrain(
      pointage: noms.contains('pointage'),
      metre: noms.contains('metre'),
      controles: noms.contains('controles'),
      graviteRetard: noms.contains('gravite'),
    );
  }
}

/// Liste des fonctions hors modèle activées à la compilation.
const String _activees = String.fromEnvironment('FONCTIONS_HORS_MPD');

/// Fonctions de terrain en vigueur pour toute l'application.
final fonctionsTerrainProvider = Provider<FonctionsTerrain>(
  (ref) => FonctionsTerrain.depuisListe(_activees),
);
