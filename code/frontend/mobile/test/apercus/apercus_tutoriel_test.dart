// Captures de la visite guidée, pour contrôler le rendu sans émulateur :
//   flutter test test/apercus --dart-define=APERCUS=true

import 'package:chantiersync_mobile/components/boutons.dart';
import 'package:chantiersync_mobile/core/preferences/preferences.dart';
import 'package:chantiersync_mobile/core/roles/role_terrain.dart';
import 'package:chantiersync_mobile/features/shell/presentation/coquille.dart';
import 'package:chantiersync_mobile/features/tutoriel/config/parcours.dart';
import 'package:chantiersync_mobile/features/tutoriel/data/depot_progression.dart';
import 'package:chantiersync_mobile/features/tutoriel/presentation/bulle_visite.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import '../support/aide_tests.dart';

const bool _actif = bool.fromEnvironment('APERCUS');

void main() {
  setUpAll(() async {
    TestWidgetsFlutterBinding.ensureInitialized();
    await chargerPolices();
  });

  Future<void> visite(
    WidgetTester tester,
    String nom,
    RoleTerrain role,
    Preferences preferences,
  ) async {
    debugDisableShadows = false;
    definirEcran(tester);
    await tester.pumpWidget(
      monter(
        Coquille(profil: profilMagasinier, role: role),
        overrides: doublures(
          etat: etatOuvert(role),
          tutoriel: DepotProgressionMemoire(),
          preferences: preferences,
        ),
      ),
    );
    await tester.pumpAndSettle();
    for (final (rang, _) in parcoursPour(role).etapes.indexed) {
      await capturer(tester, 'visite_${nom}_${rang + 1}');
      await tester.tap(
        find.descendant(
          of: find.byType(BulleVisite),
          matching: find.byType(BoutonPrincipal),
        ),
      );
      await tester.pumpAndSettle();
    }
    await capturer(tester, 'visite_${nom}_aide');
    debugDisableShadows = true;
  }

  testWidgets('visite du magasinier', skip: !_actif, (tester) async {
    await visite(
      tester,
      'magasinier',
      RoleTerrain.magasinier,
      const Preferences(theme: ThemeMode.light),
    );
  });

  testWidgets('visite du chef, en italien et sombre', skip: !_actif, (
    tester,
  ) async {
    await visite(
      tester,
      'chef_it_sombre',
      RoleTerrain.chefChantier,
      const Preferences(langue: Locale('it'), theme: ThemeMode.dark),
    );
  });

  testWidgets('visite du responsable, en anglais', skip: !_actif, (
    tester,
  ) async {
    await visite(
      tester,
      'responsable_en',
      RoleTerrain.responsableTechnique,
      const Preferences(langue: Locale('en'), theme: ThemeMode.light),
    );
  });
}
