import 'package:chantiersync_mobile/core/navigation/onglet_role.dart';
import 'package:chantiersync_mobile/core/roles/role_terrain.dart';
import 'package:chantiersync_mobile/core/securite/coffre.dart';
import 'package:chantiersync_mobile/features/tutoriel/application/etat_tutoriel.dart';
import 'package:chantiersync_mobile/features/tutoriel/config/parcours.dart';
import 'package:chantiersync_mobile/features/tutoriel/data/depot_progression.dart';
import 'package:chantiersync_mobile/features/tutoriel/domain/modeles.dart';
import 'package:chantiersync_mobile/features/tutoriel/domain/placement.dart';
import 'package:chantiersync_mobile/features/tutoriel/domain/progression.dart';
import 'package:flutter/painting.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  group('parcours', () {
    for (final role in RoleTerrain.values) {
      test('${role.name} : visite courte et missions réalisables', () {
        final parcours = parcoursPour(role);
        final onglets = ongletsPour(role);

        expect(parcours.etapes.length, inInclusiveRange(5, 8));
        expect(parcours.etapes.first.repere, isNull);
        expect(parcours.etapes.last.repere, Reperes.aide);
        expect(parcours.missions.length, inInclusiveRange(3, 5));
        expect(
          parcours.missions.map((m) => m.code).toSet(),
          hasLength(parcours.missions.length),
        );
        for (final mission in parcours.missions) {
          expect(onglets, contains(mission.onglet));
        }
      });
    }

    test('un onglet fermé retire ses étapes et ses missions', () {
      final parcours = parcoursPour(
        RoleTerrain.magasinier,
      ).pourOnglets([OngletRole.stock, OngletRole.profil]);

      expect(
        parcours.etapes.map((e) => e.onglet),
        isNot(contains(OngletRole.historique)),
      );
      expect(parcours.missions.map((m) => m.onglet).toSet(), {
        OngletRole.stock,
      });
    });
  });

  group('progression', () {
    test('se relit comme elle a été écrite', () {
      final ecrite = const ProgressionTutoriel()
          .avecVisiteVue()
          .avecMissionBasculee('a')
          .avecMissionBasculee('b')
          .avecMissionBasculee('a');

      final relue = ProgressionTutoriel.depuisTexte(ecrite.versTexte());

      expect(relue.visiteVue, isTrue);
      expect(relue.missions, {'b'});
    });

    test('un contenu absent, illisible ou périmé repart de zéro', () {
      const contenus = [
        null,
        '',
        'pas du json',
        '[]',
        '{"version":0,"visiteVue":true}',
      ];
      for (final contenu in contenus) {
        final relue = ProgressionTutoriel.depuisTexte(contenu);
        expect(relue.visiteVue, isFalse, reason: '$contenu');
        expect(relue.missions, isEmpty);
      }
    });

    test('ne compte que les missions proposées au rôle', () {
      final missions = parcoursPour(RoleTerrain.magasinier).missions;
      final progression = ProgressionTutoriel(
        missions: {missions.first.code, 'mission-retiree'},
      );
      expect(progression.faitesParmi(missions), 1);
    });

    test('deux comptes du même téléphone ne se mélangent pas', () async {
      final conteneur = ProviderContainer(
        overrides: [
          depotProgressionProvider.overrideWithValue(DepotProgressionMemoire()),
        ],
      );
      addTearDown(conteneur.dispose);

      await conteneur.read(progressionTutorielProvider('a').future);
      await conteneur
          .read(progressionTutorielProvider('a').notifier)
          .marquerVisiteVue();

      final a = await conteneur.read(progressionTutorielProvider('a').future);
      final b = await conteneur.read(progressionTutorielProvider('b').future);
      expect(a.visiteVue, isTrue);
      expect(b.visiteVue, isFalse);
    });
  });

  test(
    'le coffre de l’appareil garde la progression de chaque compte',
    () async {
      FlutterSecureStorage.setMockInitialValues({});
      const depot = DepotProgressionCoffre(Coffre(FlutterSecureStorage()));

      await depot.enregistrer(
        'a',
        const ProgressionTutoriel(visiteVue: true, missions: {'sous-seuil'}),
      );

      final a = await depot.lire('a');
      expect(a.visiteVue, isTrue);
      expect(a.missions, {'sous-seuil'});
      expect((await depot.lire('b')).visiteVue, isFalse);
    },
  );

  group('placement de la bulle', () {
    const ecran = Size(360, 740);
    const bulle = Size(336, 200);
    const marges = EdgeInsets.all(12);

    Offset placer(Rect? zone) =>
        placerBulle(ecran: ecran, bulle: bulle, marges: marges, zone: zone);

    test('au centre sans zone', () {
      expect(placer(null), const Offset(12, 270));
    });

    test('sous la zone quand il y a la place', () {
      const zone = Rect.fromLTWH(16, 100, 328, 80);
      expect(placer(zone).dy, zone.bottom + ecartBulle);
    });

    test('au-dessus d’une zone basse', () {
      const zone = Rect.fromLTWH(12, 650, 336, 72);
      expect(placer(zone).dy, zone.top - ecartBulle - bulle.height);
    });

    test('toujours entière à l’écran, même pour une zone immense', () {
      final position = placer(const Rect.fromLTWH(0, -200, 360, 1400));
      expect(position, const Offset(12, 740 - 12 - 200));
    });
  });
}
