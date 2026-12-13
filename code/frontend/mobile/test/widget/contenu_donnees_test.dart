import 'dart:async';

import 'package:chantiersync_mobile/components/contenu_donnees.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

import '../support/aide_tests.dart';

void main() {
  group('phase d\'attente', () {
    test('rien avant 2 s, indicateur jusqu\'à 5 s, message au-delà', () {
      expect(
        phaseAttente(const Duration(milliseconds: 1999)),
        PhaseAttente.aucune,
      );
      expect(phaseAttente(const Duration(seconds: 2)), PhaseAttente.indicateur);
      expect(
        phaseAttente(const Duration(milliseconds: 4999)),
        PhaseAttente.indicateur,
      );
      expect(phaseAttente(const Duration(seconds: 5)), PhaseAttente.message);
    });

    test('l\'erreur l\'emporte, puis le chargement', () {
      const pret = AsyncData<int>(1);
      const attente = AsyncLoading<int>();
      final erreur = AsyncError<int>(Exception('x'), StackTrace.empty);
      expect(etatCombine([pret, attente, erreur]), EtatDonnees.erreur);
      expect(etatCombine([pret, attente]), EtatDonnees.chargement);
      expect(etatCombine([pret]), EtatDonnees.pret);
    });
  });

  testWidgets('une lecture lente : rien, puis indicateur, puis message', (
    tester,
  ) async {
    final lecture = Completer<int>();
    final source = FutureProvider<int>((ref) => lecture.future);
    await tester.pumpWidget(
      monter(
        Scaffold(
          body: ContenuDonnees(sources: [source], child: const Text('contenu')),
        ),
        overrides: doublures(),
      ),
    );

    await tester.pump(const Duration(seconds: 1));
    expect(find.byType(CircularProgressIndicator), findsNothing);

    await tester.pump(const Duration(seconds: 2));
    expect(find.byType(CircularProgressIndicator), findsOneWidget);
    expect(find.textContaining('plus long'), findsNothing);

    await tester.pump(const Duration(seconds: 3));
    expect(find.textContaining('plus long'), findsOneWidget);

    lecture.complete(1);
    await tester.pump();
    expect(find.text('contenu'), findsOneWidget);
    // L'indicateur s'efface en fondu (240 ms), puis disparaît.
    await tester.pump(const Duration(milliseconds: 300));
    expect(find.byType(CircularProgressIndicator), findsNothing);
  });

  testWidgets('une lecture en échec propose de réessayer', (tester) async {
    var essais = 0;
    final source = FutureProvider<int>((ref) async {
      essais++;
      if (essais == 1) throw Exception('illisible');
      return 1;
    });
    await tester.pumpWidget(
      monter(
        Scaffold(
          body: ContenuDonnees(sources: [source], child: const Text('contenu')),
        ),
        overrides: doublures(),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text('Réessayer'), findsOneWidget);

    await tester.tap(find.text('Réessayer'));
    await tester.pumpAndSettle();
    expect(find.text('contenu'), findsOneWidget);
    expect(essais, 2);
  });
}
