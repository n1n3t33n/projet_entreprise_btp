import 'package:chantiersync_mobile/components/boutons.dart';
import 'package:chantiersync_mobile/core/preferences/preferences.dart';
import 'package:chantiersync_mobile/core/roles/role_terrain.dart';
import 'package:chantiersync_mobile/features/shell/presentation/coquille.dart';
import 'package:chantiersync_mobile/features/tutoriel/config/parcours.dart';
import 'package:chantiersync_mobile/features/tutoriel/data/depot_progression.dart';
import 'package:chantiersync_mobile/features/tutoriel/presentation/bulle_visite.dart';
import 'package:chantiersync_mobile/features/tutoriel/presentation/ecran_aide.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';

import '../support/aide_tests.dart';

void main() {
  // Vraies polices : les largeurs de texte sont celles du téléphone.
  setUpAll(() async {
    TestWidgetsFlutterBinding.ensureInitialized();
    await chargerPolices();
  });

  final bulle = find.byType(BulleVisite);

  Future<DepotProgressionMemoire> ouvrir(
    WidgetTester tester,
    RoleTerrain role, {
    DepotProgressionMemoire? depot,
    Locale langue = const Locale('fr'),
    Size taille = const Size(390, 844),
  }) async {
    final progression = depot ?? DepotProgressionMemoire();
    definirEcran(tester, largeur: taille.width, hauteur: taille.height);
    await tester.pumpWidget(
      monter(
        Coquille(profil: profilMagasinier, role: role),
        overrides: doublures(
          etat: etatOuvert(role),
          tutoriel: progression,
          preferences: Preferences(langue: langue),
        ),
      ),
    );
    await tester.pumpAndSettle();
    return progression;
  }

  /// Parcourt toute la visite : chaque étape éclaire bien la zone annoncée,
  /// et la bulle tient toute dans la fenêtre.
  Future<void> parcourir(
    WidgetTester tester,
    RoleTerrain role,
    Size taille,
  ) async {
    final ecran = Offset.zero & taille;
    for (final etape in parcoursPour(role).etapes) {
      expect(bulle, findsOneWidget);
      expect(
        find.byKey(ValueKey('eclairage-${etape.repere}')),
        findsOneWidget,
        reason: '${role.name}, zone ${etape.repere}',
      );
      final cadre = tester.getRect(bulle);
      expect(ecran.intersect(cadre), cadre);
      await tester.tap(
        find.descendant(of: bulle, matching: find.byType(BoutonPrincipal)),
      );
      await tester.pumpAndSettle();
    }
    expect(bulle, findsNothing);
    expect(find.byType(EcranAide), findsOneWidget);
  }

  for (final role in RoleTerrain.values) {
    testWidgets('${role.name} : la visite éclaire chaque zone', (tester) async {
      const taille = Size(390, 844);
      await ouvrir(tester, role, taille: taille);
      await parcourir(tester, role, taille);
    });

    for (final langue in languesDisponibles) {
      testWidgets('${role.name} (${langue.languageCode}) : petit écran, texte '
          'agrandi', (tester) async {
        tester.platformDispatcher.textScaleFactorTestValue = 1.3;
        addTearDown(tester.platformDispatcher.clearTextScaleFactorTestValue);
        const taille = Size(320, 640);
        await ouvrir(tester, role, langue: langue, taille: taille);
        await parcourir(tester, role, taille);
      });
    }
  }

  testWidgets('une visite passée ne revient pas, et se rejoue depuis Profil', (
    tester,
  ) async {
    final depot = await ouvrir(tester, RoleTerrain.magasinier);
    await tester.tap(find.text('Passer la visite'));
    await tester.pumpAndSettle();
    expect(bulle, findsNothing);

    await tester.pumpWidget(const SizedBox());
    await ouvrir(tester, RoleTerrain.magasinier, depot: depot);
    expect(bulle, findsNothing);

    await tester.tap(find.text('Profil'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Aide et prise en main'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Revoir la visite guidée'));
    await tester.pumpAndSettle();
    expect(find.text('Bienvenue sur ChantierSync'), findsOneWidget);
  });

  testWidgets('le bouton retour ferme la visite sans quitter l’application', (
    tester,
  ) async {
    await ouvrir(tester, RoleTerrain.technicien);
    await tester.binding.handlePopRoute();
    await tester.pumpAndSettle();
    expect(bulle, findsNothing);
    expect(find.byType(Coquille), findsOneWidget);
  });

  testWidgets('pendant la visite, l’écran dessous ne répond pas', (
    tester,
  ) async {
    await ouvrir(tester, RoleTerrain.magasinier);
    await tester.tapAt(tester.getCenter(find.text('Profil')));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Passer la visite'));
    await tester.pumpAndSettle();
    // Toujours sur l'accueil : le toucher n'a pas changé d'onglet.
    expect(find.text('Langue').hitTestable(), findsNothing);
  });

  testWidgets('une mission se coche et mène à son onglet', (tester) async {
    final depot = await ouvrir(tester, RoleTerrain.magasinier);
    await tester.tap(find.text('Passer la visite'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Profil'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Aide et prise en main'));
    await tester.pumpAndSettle();

    expect(find.text('0 sur 4'), findsOneWidget);
    await tester.tap(find.text('Repérer les articles sous leur seuil'));
    await tester.pumpAndSettle();
    expect(find.text('1 sur 4'), findsOneWidget);
    final lue = await depot.lire(profilMagasinier.idUtilisateur);
    expect(lue.missions, {'sous-seuil'});

    await tester.tap(find.text('Y aller').first);
    await tester.pumpAndSettle();
    expect(find.byType(EcranAide), findsNothing);
    expect(find.text('Langue').hitTestable(), findsNothing);
    expect(find.text('références').hitTestable(), findsOneWidget);
  });
}
