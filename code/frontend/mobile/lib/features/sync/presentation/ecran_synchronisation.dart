import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:intl/intl.dart';

import '../../../components/boutons.dart';
import '../../../components/en_tetes.dart';
import '../../../components/surfaces.dart';
import '../../../core/providers.dart';
import '../../../l10n/traductions.dart';
import '../../../theme/animations.dart';
import '../../../theme/jetons.dart';
import '../../../theme/palette.dart';
import '../../shell/presentation/barre_navigation.dart';
import '../application/synchro_automatique.dart';
import '../data/depot_file_envoi.dart';
import '../data/lot_envoi.dart';
import '../data/moteur_synchronisation.dart';
import '../data/service_synchronisation.dart';
import '../../../theme/icones.dart';

/// Centre de synchronisation (écran 17) : état simple et sans jargon (charte
/// § 6, § 8). Envoi de la file d'attente, saisies refusées par le serveur
/// (motif, renvoi ou abandon — EF-SYN-06), détail de ce qui attend.
class EcranSynchronisation extends ConsumerStatefulWidget {
  const EcranSynchronisation({this.autonome = false, super.key});

  /// Vrai quand l'écran est ouvert par-dessus un autre (avec bouton retour).
  final bool autonome;

  @override
  ConsumerState<EcranSynchronisation> createState() =>
      _EcranSynchronisationState();
}

class _EcranSynchronisationState extends ConsumerState<EcranSynchronisation> {
  bool _enCours = false;

  Future<void> _synchroniser() async {
    setState(() => _enCours = true);
    final bilan = await synchroniserEtRafraichir(ref);
    if (bilan.echec == null) HapticFeedback.mediumImpact();
    if (!mounted) return;
    setState(() => _enCours = false);
    if (bilan.dejaEnCours) return;
    final t = context.t;
    final message = switch (bilan.echec) {
      null when bilan.rejetes > 0 => t.synchroRefusees(bilan.rejetes),
      null => t.synchroTerminee(bilan.acceptes),
      final cause => messageEchec(t, cause),
    };
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(SnackBar(content: Text(message)));
  }

  Future<void> _renvoyer(String uuid) async {
    await ref.read(moteurSynchronisationProvider).renvoyer(uuid);
    ref
      ..invalidate(fileEnvoiProvider)
      ..invalidate(etatSynchronisationProvider);
  }

  Future<void> _abandonner(String uuid) async {
    final t = context.t;
    final confirme = await showDialog<bool>(
      context: context,
      builder: (contexte) => AlertDialog(
        title: Text(t.abandonnerTitre),
        content: Text(t.abandonnerTexte),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(contexte).pop(false),
            child: Text(t.annuler),
          ),
          TextButton(
            onPressed: () => Navigator.of(contexte).pop(true),
            child: Text(t.abandonner),
          ),
        ],
      ),
    );
    if (confirme != true) return;
    await ref.read(moteurSynchronisationProvider).abandonner(uuid);
    ref
      ..invalidate(fileEnvoiProvider)
      ..invalidate(etatSynchronisationProvider);
  }

  @override
  Widget build(BuildContext context) {
    final p = context.palette;
    final t = context.t;
    final langue = Localizations.localeOf(context).toLanguageTag();
    final toute =
        ref.watch(fileEnvoiProvider).valueOrNull ?? const <EvenementEnFile>[];
    final file = [
      for (final e in toute)
        if (!e.rejete) e,
    ];
    final refusees = [
      for (final e in toute)
        if (e.rejete) e,
    ];
    final enAttente = ref.watch(nombreEnAttenteProvider);
    final etat = ref.watch(etatSynchronisationProvider).valueOrNull;
    final derniere = etat?.derniere;
    final echec = etat?.echec;

    return Scaffold(
      appBar: BarreEcran(
        titre: t.synchroTitre,
        sousTitre: t.donneesSurAppareil,
      ),
      body: ListView(
        padding: EdgeInsets.fromLTRB(
          Jetons.margeMobile,
          Jetons.margeMobile,
          Jetons.margeMobile,
          widget.autonome ? 24 : espaceBarreBasse,
        ),
        children: [
          Apparition(
            child: Carte(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Row(
                    children: [
                      const TuileIcone(
                        icone: PhosphorIconsRegular.shieldCheck,
                        ton: Ton.marine,
                        taille: 48,
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              t.donneesSurAppareil,
                              style: TextStyle(
                                fontWeight: FontWeight.w800,
                                fontSize: 17,
                                color: p.sombre ? p.texte : Jetons.marine,
                              ),
                            ),
                            Text(
                              t.synchroExplication,
                              style: TextStyle(
                                color: p.texteSecondaire,
                                fontSize: 13,
                                height: 1.35,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 14),
                  Row(
                    children: [
                      Expanded(
                        child: Bloc(
                          padding: const EdgeInsets.all(12),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                t.derniereSynchro,
                                style: TextStyle(
                                  color: p.texteSecondaire,
                                  fontSize: 12.5,
                                ),
                              ),
                              const SizedBox(height: 2),
                              Text(
                                derniere == null
                                    ? t.jamais
                                    : DateFormat.MMMd(
                                        langue,
                                      ).add_Hm().format(derniere),
                                style: TextStyle(
                                  fontWeight: FontWeight.w800,
                                  color: p.texte,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: Bloc(
                          couleur: enAttente > 0 ? p.orFond : p.succesFond,
                          padding: const EdgeInsets.all(12),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                t.etatEnAttenteEnvoi,
                                style: TextStyle(
                                  color: p.texteSecondaire,
                                  fontSize: 12.5,
                                ),
                              ),
                              const SizedBox(height: 2),
                              NombreAnime(
                                valeur: enAttente,
                                style: TextStyle(
                                  fontWeight: FontWeight.w800,
                                  fontSize: 18,
                                  color: enAttente > 0 ? p.or : p.succes,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 14),
                  BoutonPrincipal(
                    libelle: enAttente > 0
                        ? t.synchroniserMaintenant
                        : t.synchroAJour,
                    icone: PhosphorIconsBold.arrowsClockwise,
                    enChargement: _enCours,
                    onPressed: enAttente > 0 ? _synchroniser : null,
                  ),
                ],
              ),
            ),
          ),
          if (echec != null && enAttente > 0) ...[
            const SizedBox(height: Jetons.espace3),
            Bloc(
              couleur: p.orFond,
              padding: const EdgeInsets.all(12),
              child: Row(
                children: [
                  Icon(PhosphorIconsRegular.cloudSlash, color: p.or),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Text(
                      messageEchec(t, echec),
                      style: TextStyle(color: p.texte, height: 1.35),
                    ),
                  ),
                ],
              ),
            ),
          ],
          if (refusees.isNotEmpty) ...[
            const SizedBox(height: Jetons.espace4),
            TitreSection(
              t.rejetsTitre,
              icone: PhosphorIconsRegular.warningOctagon,
              complement: Pastille(
                libelle: '${refusees.length}',
                ton: Ton.danger,
              ),
            ),
            const SizedBox(height: 4),
            Text(
              t.rejetsExplication,
              style: TextStyle(
                color: p.texteSecondaire,
                fontSize: 13,
                height: 1.35,
              ),
            ),
            const SizedBox(height: 10),
            for (final evenement in refusees) ...[
              Apparition(
                key: ValueKey('refus-${evenement.uuid}'),
                rang: 1,
                child: _CarteRefus(
                  evenement: evenement,
                  rejet: etat?.rejets[evenement.uuid],
                  langue: langue,
                  onRenvoyer: () => _renvoyer(evenement.uuid),
                  onAbandonner: () => _abandonner(evenement.uuid),
                ),
              ),
              const SizedBox(height: 8),
            ],
          ],
          const SizedBox(height: Jetons.espace4),
          TitreSection(
            t.fileAttenteTitre,
            icone: PhosphorIconsRegular.tray,
            complement: file.isEmpty
                ? null
                : Pastille(libelle: '${file.length}'),
          ),
          const SizedBox(height: 10),
          if (file.isEmpty)
            EtatVide(
              icone: PhosphorIconsRegular.tray,
              titre: t.fileVideTitre,
              texte: t.fileVideTexte,
            ),
          for (final (rang, evenement) in file.take(30).indexed) ...[
            Apparition(
              key: ValueKey(evenement.uuid),
              rang: rang + 2,
              child: Carte(
                padding: const EdgeInsets.all(12),
                rayon: Jetons.rayonBloc,
                avecOmbre: false,
                child: Row(
                  children: [
                    TuileIcone(
                      icone: evenement.enAttente
                          ? PhosphorIconsRegular.hourglassMedium
                          : PhosphorIconsRegular.check,
                      ton: evenement.enAttente ? Ton.alerte : Ton.succes,
                      taille: 40,
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            evenement.resume,
                            style: TextStyle(
                              fontWeight: FontWeight.w700,
                              fontSize: 13.5,
                              color: p.texte,
                            ),
                          ),
                          Text(
                            DateFormat.MMMd(
                              langue,
                            ).add_Hm().format(evenement.creeLe),
                            style: TextStyle(
                              color: p.texteSecondaire,
                              fontSize: 12.5,
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(width: 8),
                    Pastille(
                      libelle: evenement.enAttente
                          ? t.etatEnAttenteEnvoi
                          : t.etatEnvoye,
                      ton: evenement.enAttente ? Ton.alerte : Ton.succes,
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 8),
          ],
        ],
      ),
    );
  }
}

/// Message à montrer après un envoi qui n'a pas abouti.
String messageEchec(Traductions t, CauseEchec cause) => switch (cause) {
  CauseEchec.reseau => t.echecReseau,
  CauseEchec.sessionExpiree => t.echecSession,
  CauseEchec.limite => t.echecLimite,
  CauseEchec.serveur || CauseEchec.revoque => t.echecServeur,
};

/// Saisie refusée par le serveur : ce qu'elle était, pourquoi, et les deux
/// issues possibles.
class _CarteRefus extends StatelessWidget {
  const _CarteRefus({
    required this.evenement,
    required this.rejet,
    required this.langue,
    required this.onRenvoyer,
    required this.onAbandonner,
  });

  final EvenementEnFile evenement;
  final RejetEvenement? rejet;
  final String langue;
  final VoidCallback onRenvoyer;
  final VoidCallback onAbandonner;

  @override
  Widget build(BuildContext context) {
    final p = context.palette;
    final t = context.t;
    final motif = rejet?.motif;
    return Carte(
      bordure: p.danger.withValues(alpha: 0.4),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              Expanded(
                child: Text(
                  evenement.resume,
                  style: TextStyle(
                    fontWeight: FontWeight.w800,
                    fontSize: 15,
                    color: p.texte,
                  ),
                ),
              ),
              const SizedBox(width: 8),
              Pastille(libelle: t.etatRefuse, ton: Ton.danger),
            ],
          ),
          Text(
            DateFormat.MMMd(langue).add_Hm().format(evenement.creeLe),
            style: TextStyle(color: p.texteSecondaire, fontSize: 12.5),
          ),
          const SizedBox(height: 8),
          Text(
            motif == null || motif.isEmpty ? t.motifAbsent : motif,
            style: TextStyle(color: p.danger, fontSize: 13.5, height: 1.35),
          ),
          const SizedBox(height: 12),
          Row(
            children: [
              Expanded(
                child: BoutonSecondaire(
                  libelle: t.abandonner,
                  icone: PhosphorIconsRegular.trashSimple,
                  ton: Ton.danger,
                  contour: true,
                  onPressed: onAbandonner,
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: BoutonSecondaire(
                  libelle: t.renvoyer,
                  icone: PhosphorIconsBold.arrowsClockwise,
                  onPressed: onRenvoyer,
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}
