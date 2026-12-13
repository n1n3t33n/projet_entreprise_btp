import 'package:chantiersync_mobile/components/libelle_sans_coupure.dart';
import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter_test/flutter_test.dart';

import '../support/aide_tests.dart';

void main() {
  setUpAll(() async => chargerPolices());

  Future<RenderParagraph> rendre(
    WidgetTester tester,
    String texte,
    double largeur,
  ) async {
    await tester.pumpWidget(
      monter(
        Center(
          child: SizedBox(
            width: largeur,
            child: LibelleSansCoupure(
              texte,
              style: const TextStyle(fontSize: 16),
            ),
          ),
        ),
        overrides: doublures(),
      ),
    );
    return tester.renderObject<RenderParagraph>(find.text(texte));
  }

  /// Nombre de lignes affichées : hauteur rendue / hauteur d'une ligne.
  int lignes(RenderParagraph paragraphe) {
    final uneLigne = TextPainter(
      text: paragraphe.text,
      textDirection: TextDirection.ltr,
      textScaler: paragraphe.textScaler,
      maxLines: 1,
    )..layout();
    final nombre = (paragraphe.size.height / uneLigne.height).round();
    uneLigne.dispose();
    return nombre;
  }

  testWidgets('un mot trop long est réduit, jamais coupé', (tester) async {
    final paragraphe = await rendre(tester, 'Rifiuta', 40);
    expect(lignes(paragraphe), 1);
    expect(paragraphe.size.width, lessThanOrEqualTo(40));
  });

  testWidgets('un mot qui tient garde sa taille', (tester) async {
    final paragraphe = await rendre(tester, 'Valida', 200);
    expect(paragraphe.text.style?.fontSize, 16);
  });

  testWidgets('plusieurs mots passent à la ligne entre les mots', (
    tester,
  ) async {
    final paragraphe = await rendre(tester, 'Da validare', 70);
    expect(lignes(paragraphe), 2);
  });
}
