import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../components/surfaces.dart';
import '../../../core/config/fonctions_terrain.dart';
import '../../../l10n/traductions.dart';
import '../../../theme/jetons.dart';
import '../../../theme/palette.dart';
import '../../../theme/animations.dart';
import '../domain/modeles.dart';
import '../../../theme/icones.dart';

// Éléments d'interface partagés par les écrans d'avancement.

String libelleStatutEtape(Traductions t, StatutEtape statut) =>
    switch (statut) {
      StatutEtape.aFaire => t.etapeAFaire,
      StatutEtape.enCours => t.etapeEnCours,
      StatutEtape.termineeDeclaree => t.etapeADeclaree,
      StatutEtape.validee => t.etapeValidee,
      StatutEtape.bloquee => t.etapeBloquee,
    };

Ton tonStatutEtape(StatutEtape statut) => switch (statut) {
  StatutEtape.aFaire => Ton.neutre,
  StatutEtape.enCours => Ton.info,
  StatutEtape.termineeDeclaree => Ton.alerte,
  StatutEtape.validee => Ton.succes,
  StatutEtape.bloquee => Ton.danger,
};

IconData iconeStatutEtape(StatutEtape statut) => switch (statut) {
  StatutEtape.aFaire => PhosphorIconsRegular.circleDashed,
  StatutEtape.enCours => PhosphorIconsRegular.playCircle,
  StatutEtape.termineeDeclaree => PhosphorIconsRegular.hourglassMedium,
  StatutEtape.validee => PhosphorIconsRegular.sealCheck,
  StatutEtape.bloquee => PhosphorIconsRegular.warningOctagon,
};

String libelleEvenement(Traductions t, TypeEvenement type) => switch (type) {
  TypeEvenement.demarrage => t.evDemarrage,
  TypeEvenement.pointage => t.evPointage,
  TypeEvenement.pause => t.evPause,
  TypeEvenement.reprise => t.evReprise,
  TypeEvenement.blocage => t.evBlocage,
  TypeEvenement.leveeBlocage => t.evLeveeBlocage,
  TypeEvenement.fin => t.evFin,
  TypeEvenement.validation => t.evValidation,
  TypeEvenement.rejet => t.evRejet,
  TypeEvenement.reaffectation => t.evReaffectation,
};

Ton tonEvenement(TypeEvenement type) => switch (type) {
  TypeEvenement.blocage || TypeEvenement.rejet => Ton.danger,
  TypeEvenement.validation || TypeEvenement.leveeBlocage => Ton.succes,
  TypeEvenement.pause => Ton.neutre,
  TypeEvenement.fin || TypeEvenement.reaffectation => Ton.alerte,
  _ => Ton.info,
};

/// Libellé d'un motif de blocage : traduit pour les motifs connus, sinon
/// celui du référentiel du serveur.
String libelleMotif(Traductions t, String code, String libelle) =>
    switch (code) {
      CodesMotif.manqueMateriel => t.blocageRupture,
      CodesMotif.attenteClient => t.blocageAttenteClient,
      CodesMotif.intemperies => t.blocageIntemperies,
      CodesMotif.defautTechnique => t.blocageNonConformite,
      CodesMotif.accesImpossible => t.blocageAcces,
      _ => libelle.isEmpty ? code : libelle,
    };

String libelleBlocage(Traductions t, Blocage blocage) =>
    libelleMotif(t, blocage.codeMotif, blocage.libelleMotif);

IconData iconeMotif(String code) => switch (code) {
  CodesMotif.manqueMateriel => PhosphorIconsRegular.package,
  CodesMotif.attenteClient => PhosphorIconsRegular.userCircle,
  CodesMotif.intemperies => PhosphorIconsRegular.cloudRain,
  CodesMotif.defautTechnique => PhosphorIconsRegular.sealWarning,
  CodesMotif.accesImpossible => PhosphorIconsRegular.barricade,
  _ => PhosphorIconsRegular.warningOctagon,
};

String libelleGravite(Traductions t, GraviteBlocage gravite) =>
    switch (gravite) {
      GraviteBlocage.arretTotal => t.graviteArret,
      GraviteBlocage.ralenti => t.graviteRalenti,
      GraviteBlocage.alerte => t.graviteAlerte,
    };

String libelleRetard(Traductions t, RetardEstime retard) => switch (retard) {
  RetardEstime.deuxHeures => t.retardDeuxHeures,
  RetardEstime.demiJournee => t.retardDemiJournee,
  RetardEstime.unJourEtPlus => t.retardUnJour,
};

/// Durée au format 01:24:18.
String formaterDuree(Duration duree) {
  String deux(int n) => n.toString().padLeft(2, '0');
  return '${deux(duree.inHours)}:${deux(duree.inMinutes % 60)}:${deux(duree.inSeconds % 60)}';
}

class PastilleEtape extends StatelessWidget {
  const PastilleEtape(this.statut, {super.key});

  final StatutEtape statut;

  @override
  Widget build(BuildContext context) => Pastille(
    libelle: libelleStatutEtape(context.t, statut),
    icone: iconeStatutEtape(statut),
    ton: tonStatutEtape(statut),
  );
}

/// Chronomètre du pointage : avance chaque seconde tant que la session est
/// active. Les chiffres sont à chasse fixe pour ne pas faire bouger le texte.
class Chrono extends StatefulWidget {
  const Chrono({required this.etape, required this.style, super.key});

  final EtapeTravaux etape;
  final TextStyle style;

  @override
  State<Chrono> createState() => _ChronoState();
}

class _ChronoState extends State<Chrono> {
  Timer? _minuteur;

  @override
  void initState() {
    super.initState();
    _regler();
  }

  @override
  void didUpdateWidget(Chrono ancien) {
    super.didUpdateWidget(ancien);
    _regler();
  }

  void _regler() {
    _minuteur?.cancel();
    _minuteur = widget.etape.pointageActif
        ? Timer.periodic(const Duration(seconds: 1), (_) => setState(() {}))
        : null;
  }

  @override
  void dispose() {
    _minuteur?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Text(
    formaterDuree(widget.etape.dureePointee(DateTime.now())),
    style: widget.style.copyWith(
      fontFeatures: const [FontFeature.tabularFigures()],
    ),
  );
}

/// Carte d'une étape dans une liste : numéro, titre, zone, statut, avancement.
class CarteEtape extends ConsumerWidget {
  const CarteEtape(this.etape, {this.onTap, this.pied, super.key});

  final EtapeTravaux etape;
  final VoidCallback? onTap;

  /// Zone d'actions facultative sous la carte.
  final Widget? pied;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final p = context.palette;
    final t = context.t;
    // Métré : hors MPD, masqué en v1 (A7) ; la pastille de statut suffit.
    final metre = ref.watch(fonctionsTerrainProvider).metre;
    final ton = tonStatutEtape(etape.statut);
    final active = etape.statut == StatutEtape.enCours;
    final bloquee = etape.statut == StatutEtape.bloquee;
    return Carte(
      onTap: onTap,
      bordure: active
          ? p.accent
          : (bloquee ? p.danger.withValues(alpha: 0.5) : null),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Pastille(
                libelle: '#${etape.repere}',
                ton: bloquee ? Ton.danger : Ton.neutre,
              ),
              const SizedBox(width: 8),
              if (etape.horaire != null)
                Expanded(
                  child: Text(
                    etape.horaire!,
                    style: TextStyle(color: p.texteSecondaire, fontSize: 12.5),
                  ),
                )
              else
                const Spacer(),
              PastilleEtape(etape.statut),
            ],
          ),
          const SizedBox(height: 10),
          Text(
            etape.libelle,
            style: TextStyle(
              fontWeight: FontWeight.w700,
              fontSize: 16,
              height: 1.25,
              color: p.sombre ? p.texte : Jetons.marine,
            ),
          ),
          const SizedBox(height: 4),
          Text(
            '${etape.zone} · ${etape.equipe}',
            style: TextStyle(
              color: p.texteSecondaire,
              fontSize: 13,
              height: 1.3,
            ),
          ),
          if (bloquee && etape.blocage != null) ...[
            const SizedBox(height: 8),
            Row(
              children: [
                Icon(
                  iconeMotif(etape.blocage!.codeMotif),
                  size: 16,
                  color: p.danger,
                ),
                const SizedBox(width: 6),
                Expanded(
                  child: Text(
                    [
                      libelleBlocage(t, etape.blocage!),
                      if (etape.blocage!.designationArticle != null)
                        etape.blocage!.designationArticle!,
                    ].join(' · '),
                    style: TextStyle(
                      color: p.danger,
                      fontWeight: FontWeight.w600,
                      fontSize: 13,
                    ),
                  ),
                ),
              ],
            ),
          ],
          if (metre && etape.statut != StatutEtape.aFaire) ...[
            const SizedBox(height: 12),
            Row(
              children: [
                Expanded(
                  child: BarreProgression(valeur: etape.progression, ton: ton),
                ),
                const SizedBox(width: 10),
                Text(
                  '${etape.metreFait} / ${etape.metreCible} ${etape.uniteMetre}',
                  style: TextStyle(
                    fontWeight: FontWeight.w700,
                    fontSize: 12.5,
                    color: p.texte,
                    fontFeatures: const [FontFeature.tabularFigures()],
                  ),
                ),
              ],
            ),
          ],
          if (pied != null) ...[const SizedBox(height: 12), pied!],
        ],
      ),
    );
  }
}

/// Carte « Parcours des étapes » des accueils de supervision (chef de
/// chantier, responsable technique) : une barre proportionnelle, puis les
/// trois étapes du cycle, chacune ouvrant la liste qui la détaille. Les
/// étapes bloquées sont montrées à part, hors du parcours.
class CarteParcoursEtapes extends StatelessWidget {
  const CarteParcoursEtapes({
    required this.parcours,
    required this.onAFaire,
    required this.onAControler,
    required this.onValidees,
    required this.onBloquees,
    super.key,
  });

  final ParcoursEtapes parcours;
  final VoidCallback onAFaire;
  final VoidCallback onAControler;
  final VoidCallback onValidees;
  final VoidCallback onBloquees;

  @override
  Widget build(BuildContext context) {
    final p = context.palette;
    final t = context.t;
    final segments = [
      (parcours.aFaireOuEnCours, Ton.info),
      (parcours.aControler, Ton.alerte),
      (parcours.validees, Ton.succes),
      (parcours.bloquees, Ton.danger),
    ];
    return Carte(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          TitreSection(
            t.parcoursEtapes,
            icone: PhosphorIconsRegular.listChecks,
            complement: Pastille(
              libelle: t.nombreEtapes(parcours.total),
              ton: Ton.marine,
            ),
          ),
          const SizedBox(height: 4),
          Text(
            t.parcoursEtapesAide,
            style: TextStyle(color: p.texteSecondaire, fontSize: 12.5),
          ),
          const SizedBox(height: 12),
          // Barre proportionnelle : largeurs fixées par les nombres, sans
          // animation (donnée lue, pas décor).
          ExcludeSemantics(
            child: ClipRRect(
              borderRadius: BorderRadius.circular(Jetons.rayonPilule),
              child: SizedBox(
                height: 10,
                child: parcours.total == 0
                    ? ColoredBox(color: p.bordure)
                    : Row(
                        children: [
                          for (final (rang, (nombre, ton)) in segments.indexed)
                            if (nombre > 0)
                              Expanded(
                                flex: nombre,
                                child: Container(
                                  margin: EdgeInsets.only(
                                    left: rang == 0 ? 0 : 1,
                                  ),
                                  color: ton.texte(p),
                                ),
                              ),
                        ],
                      ),
              ),
            ),
          ),
          const SizedBox(height: 12),
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Expanded(
                child: _EtapeParcours(
                  nombre: parcours.aFaireOuEnCours,
                  libelle: t.parcoursAFaireEnCours,
                  ton: Ton.info,
                  onTap: onAFaire,
                ),
              ),
              const _Fleche(),
              Expanded(
                child: _EtapeParcours(
                  nombre: parcours.aControler,
                  libelle: t.parcoursAControler,
                  ton: Ton.alerte,
                  onTap: onAControler,
                ),
              ),
              const _Fleche(),
              Expanded(
                child: _EtapeParcours(
                  nombre: parcours.validees,
                  libelle: t.parcoursValidees,
                  ton: Ton.succes,
                  onTap: onValidees,
                ),
              ),
            ],
          ),
          if (parcours.bloquees > 0) ...[
            const SizedBox(height: 10),
            _EtapeParcours(
              nombre: parcours.bloquees,
              libelle: t.parcoursBloquees,
              ton: Ton.danger,
              onTap: onBloquees,
              horizontal: true,
            ),
          ],
        ],
      ),
    );
  }
}

class _Fleche extends StatelessWidget {
  const _Fleche();

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(4, 18, 4, 0),
      child: ExcludeSemantics(
        child: Icon(
          PhosphorIconsRegular.caretRight,
          size: 14,
          color: context.palette.texteSecondaire,
        ),
      ),
    );
  }
}

/// Une étape du parcours : nombre et libellé, touchable.
class _EtapeParcours extends StatelessWidget {
  const _EtapeParcours({
    required this.nombre,
    required this.libelle,
    required this.ton,
    required this.onTap,
    this.horizontal = false,
  });

  final int nombre;
  final String libelle;
  final Ton ton;
  final VoidCallback onTap;
  final bool horizontal;

  @override
  Widget build(BuildContext context) {
    final p = context.palette;
    final chiffre = Text(
      '$nombre',
      style: TextStyle(
        fontSize: 22,
        fontWeight: FontWeight.w800,
        height: 1.1,
        color: ton.texte(p),
        fontFeatures: const [FontFeature.tabularFigures()],
      ),
    );
    final texte = Text(
      libelle,
      style: TextStyle(color: p.texteSecondaire, fontSize: 12, height: 1.25),
    );
    return Semantics(
      button: true,
      label: '$nombre $libelle',
      hint: context.t.voirDetail,
      onTap: onTap,
      excludeSemantics: true,
      child: Appui(
        onTap: onTap,
        echelle: 0.96,
        child: Bloc(
          couleur: ton.fond(p),
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 10),
          child: horizontal
              ? Row(
                  children: [
                    chiffre,
                    const SizedBox(width: 10),
                    Expanded(child: texte),
                    Icon(
                      PhosphorIconsRegular.arrowUpRight,
                      size: 14,
                      color: p.texteSecondaire,
                    ),
                  ],
                )
              : Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [chiffre, const SizedBox(height: 2), texte],
                ),
        ),
      ),
    );
  }
}
