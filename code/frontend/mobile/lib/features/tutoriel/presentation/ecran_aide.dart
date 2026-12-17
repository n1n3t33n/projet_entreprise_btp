import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../components/boutons.dart';
import '../../../components/en_tetes.dart';
import '../../../components/surfaces.dart';
import '../../../core/navigation/onglet_role.dart';
import '../../../core/roles/role_terrain.dart';
import '../../../theme/animations.dart';
import '../../../theme/icones.dart';
import '../../../theme/jetons.dart';
import '../../../theme/palette.dart';
import '../application/etat_tutoriel.dart';
import '../config/parcours.dart';
import '../domain/modeles.dart';
import '../domain/progression.dart';

/// Page d'aide : revoir la visite et cocher ses premières missions.
class EcranAide extends ConsumerWidget {
  const EcranAide({
    required this.idUtilisateur,
    required this.role,
    required this.onRevoir,
    required this.onAller,
    super.key,
  });

  final String idUtilisateur;
  final RoleTerrain role;
  final VoidCallback onRevoir;
  final void Function(OngletRole onglet) onAller;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final p = context.palette;
    final t = context.t;
    final fournisseur = progressionTutorielProvider(idUtilisateur);
    final progression =
        ref.watch(fournisseur).valueOrNull ?? const ProgressionTutoriel();
    final missions = parcoursPour(role).missions;
    final faites = progression.faitesParmi(missions);
    final tout = faites == missions.length;

    return Scaffold(
      appBar: BarreEcran(titre: t.aideTitre),
      body: ListView(
        padding: const EdgeInsets.all(Jetons.margeMobile),
        children: [
          BoutonSecondaire(
            libelle: t.aideRevoirVisite,
            icone: PhosphorIconsRegular.playCircle,
            onPressed: () {
              Navigator.of(context).pop();
              onRevoir();
            },
          ),
          const SizedBox(height: Jetons.espace4),
          TitreSection(
            t.aideMissions,
            icone: PhosphorIconsRegular.listChecks,
            complement: Pastille(
              libelle: t.aideMissionsFaites(faites, missions.length),
              ton: tout ? Ton.succes : Ton.info,
            ),
          ),
          const SizedBox(height: 6),
          Text(
            tout ? t.aideMissionsTerminees : t.aideMissionsAide,
            style: TextStyle(color: p.texteSecondaire, height: 1.35),
          ),
          for (final mission in missions) ...[
            const SizedBox(height: 12),
            _CarteMission(
              mission: mission,
              faite: progression.missions.contains(mission.code),
              onBasculer: () => unawaited(
                ref.read(fournisseur.notifier).basculerMission(mission.code),
              ),
              onAller: () {
                Navigator.of(context).pop();
                onAller(mission.onglet);
              },
            ),
          ],
        ],
      ),
    );
  }
}

class _CarteMission extends StatelessWidget {
  const _CarteMission({
    required this.mission,
    required this.faite,
    required this.onBasculer,
    required this.onAller,
  });

  final MissionTutoriel mission;
  final bool faite;
  final VoidCallback onBasculer;
  final VoidCallback onAller;

  @override
  Widget build(BuildContext context) {
    final p = context.palette;
    final t = context.t;
    final titre = mission.titre(t);
    return Carte(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Semantics(
            checked: faite,
            label: '$titre. ${mission.aide(t)}',
            onTap: onBasculer,
            excludeSemantics: true,
            child: Appui(
              onTap: onBasculer,
              echelle: 0.985,
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Icon(
                    faite
                        ? PhosphorIconsFill.checkCircle
                        : PhosphorIconsRegular.circle,
                    size: 28,
                    color: faite ? p.succes : p.texteAttenue,
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          titre,
                          style: TextStyle(
                            fontWeight: FontWeight.w700,
                            fontSize: 15.5,
                            color: p.texte,
                          ),
                        ),
                        const SizedBox(height: 2),
                        Text(
                          mission.aide(t),
                          style: TextStyle(
                            color: p.texteSecondaire,
                            fontSize: 13.5,
                            height: 1.35,
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 12),
          Semantics(
            button: true,
            label: t.aideYAllerMission(titre),
            onTap: onAller,
            excludeSemantics: true,
            child: BoutonSecondaire(
              libelle: t.aideYAller,
              icone: PhosphorIconsRegular.arrowRight,
              compact: true,
              onPressed: onAller,
            ),
          ),
        ],
      ),
    );
  }
}
