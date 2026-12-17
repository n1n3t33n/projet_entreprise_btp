import '../../../core/securite/coffre.dart';
import '../domain/progression.dart';

/// Lecture et écriture de la progression du tutoriel, par compte.
abstract interface class DepotProgression {
  Future<ProgressionTutoriel> lire(String idUtilisateur);

  Future<void> enregistrer(
    String idUtilisateur,
    ProgressionTutoriel progression,
  );
}

/// Progression gardée parmi les réglages de l'appareil : elle survit au
/// verrouillage et à l'effacement des données métier.
class DepotProgressionCoffre implements DepotProgression {
  const DepotProgressionCoffre(this._coffre);

  final Coffre _coffre;

  static String _nom(String idUtilisateur) => 'tutoriel_$idUtilisateur';

  @override
  Future<ProgressionTutoriel> lire(String idUtilisateur) async {
    return ProgressionTutoriel.depuisTexte(
      await _coffre.lireReglage(_nom(idUtilisateur)),
    );
  }

  @override
  Future<void> enregistrer(
    String idUtilisateur,
    ProgressionTutoriel progression,
  ) => _coffre.ecrireReglage(_nom(idUtilisateur), progression.versTexte());
}

/// Doublure en mémoire, pour les tests.
class DepotProgressionMemoire implements DepotProgression {
  DepotProgressionMemoire([this._initiale = const ProgressionTutoriel()]);

  final ProgressionTutoriel _initiale;
  final Map<String, ProgressionTutoriel> _valeurs = {};

  @override
  Future<ProgressionTutoriel> lire(String idUtilisateur) async =>
      _valeurs[idUtilisateur] ?? _initiale;

  @override
  Future<void> enregistrer(
    String idUtilisateur,
    ProgressionTutoriel progression,
  ) async => _valeurs[idUtilisateur] = progression;
}
