// Robustesse du rendu : chaque écran est monté dans les conditions les plus
// serrées raisonnables (petit téléphone de 320 × 640 points, texte agrandi
// de 30 %, thème sombre) et dans chaque langue. Le moindre débordement
// (« RenderFlex overflowed ») ou erreur de mise en page est remontée par le
// moteur de test, qui fait alors échouer le cas avec l'emplacement fautif.

import 'package:chantiersync_mobile/theme/animations.dart';
import 'package:chantiersync_mobile/core/navigation/fil_ariane.dart';
import 'package:chantiersync_mobile/core/navigation/onglet_role.dart';
import 'package:chantiersync_mobile/core/preferences/preferences.dart';
import 'package:chantiersync_mobile/core/roles/role_terrain.dart';
import 'package:chantiersync_mobile/features/auth/presentation/ecran_connexion.dart';
import 'package:chantiersync_mobile/features/auth/presentation/ecran_definition_pin.dart';
import 'package:chantiersync_mobile/features/auth/presentation/ecran_deverrouillage.dart';
import 'package:chantiersync_mobile/features/avancement/presentation/ecrans_etapes.dart';
import 'package:chantiersync_mobile/features/avancement/presentation/ecrans_suivi.dart';
import 'package:chantiersync_mobile/features/shell/presentation/barre_navigation.dart';
import 'package:chantiersync_mobile/features/shell/presentation/coquille.dart';
import 'package:chantiersync_mobile/features/stock/presentation/ecran_inventaire.dart';
import 'package:chantiersync_mobile/features/stock/presentation/ecran_mouvement.dart';
import 'package:chantiersync_mobile/features/stock/presentation/ecran_registre.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import '../support/aide_tests.dart';

/// Agrandissement du texte retenu : 130 %, réglage d'accessibilité courant.
const double _texteAgrandi = 1.3;

const Map<String, Widget> _ecrans = {
  'connexion': EcranConnexion(),
  'définition du code': EcranDefinitionPin(),
  'déverrouillage': EcranDeverrouillage(
    profil: profilMagasinier,
    role: RoleTerrain.magasinier,
  ),
  'registre': EcranRegistre(),
  'fiche article': EcranFicheArticle(code: 'CIM-045'),
  'sortie': EcranMouvement(mode: ModeSaisie.sortie),
  'réception': EcranMouvement(mode: ModeSaisie.reception),
  'retour': EcranMouvement(mode: ModeSaisie.retour),
  'inventaire': EcranInventaire(),
  'étape': EcranEtape(id: '104'),
  'blocage': EcranBlocage(idEtape: '104'),
  'contrôles': EcranControles(),
  'réaffectation': EcranReaffectation(idEtape: '105'),
  'journal d\'étape': EcranJournalEtape(idEtape: '104'),
};

void main() {
  setUpAll(() async {
    TestWidgetsFlutterBinding.ensureInitialized();
    await chargerPolices();
  });

  Future<void> monterSerre(
    WidgetTester tester,
    Widget ecran, {
    required Locale langue,
    RoleTerrain role = RoleTerrain.magasinier,
  }) async {
    definirEcran(tester, largeur: 320, hauteur: 640);
    tester.platformDispatcher.textScaleFactorTestValue = _texteAgrandi;
    addTearDown(tester.platformDispatcher.clearTextScaleFactorTestValue);
    await tester.pumpWidget(
      monter(
        ecran,
        overrides: doublures(
          etat: etatOuvert(role),
          preferences: Preferences(langue: langue, theme: ThemeMode.dark),
        ),
      ),
    );
    await tester.pumpAndSettle();
  }

  for (final langue in const [Locale('fr'), Locale('en'), Locale('it')]) {
    group('langue ${langue.languageCode}', () {
      for (final MapEntry(key: nom, value: ecran) in _ecrans.entries) {
        testWidgets('écran $nom sans débordement', (tester) async {
          // Écran ouvert depuis un onglet : son en-tête porte le fil
          // d'Ariane (cas le plus chargé).
          await monterSerre(
            tester,
            FilAriane(
              maillon: MaillonAriane.enfant(MaillonAriane.racine('Magazzino')),
              child: ecran,
            ),
            langue: langue,
          );
        });
      }

      // Chaque rôle : son accueil puis chacun de ses onglets.
      for (final role in RoleTerrain.values) {
        testWidgets('onglets ${role.name} sans débordement', (tester) async {
          await monterSerre(
            tester,
            Coquille(profil: profilMagasinier, role: role),
            langue: langue,
            role: role,
          );
          final onglets = ongletsPour(role);
          for (var rang = 0; rang < onglets.length; rang++) {
            // L'onglet actif change d'icône : on touche l'onglet par son rang.
            await tester.tap(
              find
                  .descendant(
                    of: find.byType(BarreNavigation),
                    matching: find.byType(Appui),
                  )
                  .at(rang),
            );
            await tester.pumpAndSettle();
          }
        });
      }
    });
  }
}
