import 'package:chantiersync_mobile/features/stock/data/donnees_demo.dart';
import 'package:chantiersync_mobile/features/stock/presentation/vignette_article.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  group('illustration des familles d’articles', () {
    test('chaque famille du jeu de démonstration a son illustration', () {
      final familles = articlesDemo(
        DateTime(2026, 12, 12),
      ).map((article) => article.famille).toSet();

      for (final famille in familles) {
        expect(
          identical(illustrationFamille(famille), illustrationParDefaut),
          isFalse,
          reason: 'famille sans illustration : $famille',
        );
      }
    });

    test('une famille inconnue retombe sur l’illustration neutre', () {
      expect(illustrationFamille('Famille inconnue'), illustrationParDefaut);
      expect(illustrationFamille(''), illustrationParDefaut);
    });
  });
}
