import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/providers.dart';
import '../data/depot_progression.dart';
import '../domain/progression.dart';

final depotProgressionProvider = Provider<DepotProgression>(
  (ref) => DepotProgressionCoffre(ref.read(coffreProvider)),
);

/// Progression du tutoriel d'un compte (la clé est son identifiant) : deux
/// personnes qui partagent un téléphone ont chacune la leur.
class ControleurProgression
    extends FamilyAsyncNotifier<ProgressionTutoriel, String> {
  @override
  Future<ProgressionTutoriel> build(String arg) =>
      ref.read(depotProgressionProvider).lire(arg);

  /// La visite a été terminée ou passée : elle ne s'ouvrira plus seule.
  Future<void> marquerVisiteVue() =>
      _appliquer((progression) => progression.avecVisiteVue());

  Future<void> basculerMission(String code) =>
      _appliquer((progression) => progression.avecMissionBasculee(code));

  Future<void> _appliquer(
    ProgressionTutoriel Function(ProgressionTutoriel) changement,
  ) async {
    final suivante = changement(
      state.valueOrNull ?? const ProgressionTutoriel(),
    );
    state = AsyncData(suivante);
    await ref.read(depotProgressionProvider).enregistrer(arg, suivante);
  }
}

final progressionTutorielProvider =
    AsyncNotifierProvider.family<
      ControleurProgression,
      ProgressionTutoriel,
      String
    >(ControleurProgression.new);
