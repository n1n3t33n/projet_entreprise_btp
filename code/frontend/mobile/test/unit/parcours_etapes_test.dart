import 'package:chantiersync_mobile/features/avancement/data/donnees_demo.dart';
import 'package:chantiersync_mobile/features/avancement/domain/modeles.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  group('parcours des étapes', () {
    test('chaque statut tombe dans son groupe, sans perte', () {
      final etapes = etapesDemo(DateTime(2026, 12, 13));
      int compte(Set<StatutEtape> statuts) =>
          etapes.where((e) => statuts.contains(e.statut)).length;

      final parcours = ParcoursEtapes.depuis(etapes);

      expect(
        parcours.aFaireOuEnCours,
        compte({StatutEtape.aFaire, StatutEtape.enCours}),
      );
      expect(parcours.aControler, compte({StatutEtape.termineeDeclaree}));
      expect(parcours.validees, compte({StatutEtape.validee}));
      expect(parcours.bloquees, compte({StatutEtape.bloquee}));
      expect(parcours.total, etapes.length);
    });

    test('aucune étape : un parcours vide', () {
      final parcours = ParcoursEtapes.depuis(const []);
      expect(parcours.total, 0);
      expect(parcours.aControler, 0);
    });
  });
}
