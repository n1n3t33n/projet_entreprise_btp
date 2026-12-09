import 'package:chantiersync_mobile/features/stock/presentation/accueils_stock.dart';
import 'package:chantiersync_mobile/theme/icones.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import '../support/aide_tests.dart';

void main() {
  testWidgets('un chiffre clé cliquable ouvre son détail', (tester) async {
    var ouvertures = 0;
    await tester.pumpWidget(
      monter(
        Scaffold(
          body: ChiffreCle(
            valeur: 7,
            libelle: 'Sous seuil',
            onTap: () => ouvertures++,
          ),
        ),
        overrides: doublures(),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.byIcon(PhosphorIconsRegular.arrowUpRight), findsOneWidget);
    expect(
      tester.getSemantics(find.byType(ChiffreCle)),
      matchesSemantics(
        isButton: true,
        hasTapAction: true,
        label: '7 Sous seuil',
        hint: 'Voir le détail',
      ),
    );

    await tester.tap(find.byType(ChiffreCle));
    expect(ouvertures, 1);
  });

  testWidgets('sans action, le chiffre reste informatif', (tester) async {
    await tester.pumpWidget(
      monter(
        const Scaffold(body: ChiffreCle(valeur: 3, libelle: 'Références')),
        overrides: doublures(),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.byIcon(PhosphorIconsRegular.arrowUpRight), findsNothing);
    expect(find.text('Références'), findsOneWidget);
  });
}
