import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../theme/icones.dart';
import '../theme/jetons.dart';
import '../theme/palette.dart';
import 'boutons.dart';
import 'surfaces.dart';

/// État combiné de plusieurs lectures de données.
enum EtatDonnees { pret, chargement, erreur }

/// Une erreur l'emporte sur tout ; sinon, une seule lecture en cours suffit
/// à dire « chargement ». Les relectures (données déjà là) restent « prêt » :
/// l'écran ne clignote pas quand une saisie rafraîchit la liste.
EtatDonnees etatCombine(Iterable<AsyncValue<Object?>> valeurs) {
  if (valeurs.any((v) => v.hasError)) return EtatDonnees.erreur;
  if (valeurs.any((v) => !v.hasValue)) return EtatDonnees.chargement;
  return EtatDonnees.pret;
}

/// Ce qu'on montre pendant une attente (règle commune au web et au mobile).
enum PhaseAttente {
  /// Moins de 2 s : rien, pour éviter l'effet de clignotement.
  aucune,

  /// De 2 à 5 s : un indicateur simple.
  indicateur,

  /// Au-delà de 5 s : l'indicateur et un texte qui rassure.
  message,
}

const Duration seuilIndicateur = Duration(seconds: 2);
const Duration seuilMessage = Duration(seconds: 5);

PhaseAttente phaseAttente(Duration ecoule) {
  if (ecoule >= seuilMessage) return PhaseAttente.message;
  if (ecoule >= seuilIndicateur) return PhaseAttente.indicateur;
  return PhaseAttente.aucune;
}

/// Montre [child] quand les données de [sources] sont lues, une erreur
/// explicite (avec « Réessayer ») si une lecture échoue, et pendant
/// l'attente la phase prévue par [phaseAttente]. Aucune attente n'est
/// ajoutée : une lecture instantanée affiche le contenu tout de suite.
class ContenuDonnees extends ConsumerStatefulWidget {
  const ContenuDonnees({required this.sources, required this.child, super.key});

  final List<ProviderBase<AsyncValue<Object?>>> sources;
  final Widget child;

  @override
  ConsumerState<ContenuDonnees> createState() => _ContenuDonneesState();
}

class _ContenuDonneesState extends ConsumerState<ContenuDonnees> {
  /// Pas du minuteur : assez fin pour franchir les seuils sans retard
  /// visible. L'attente est mesurée en tics (et non par l'horloge système),
  /// ce qui la rend testable avec le temps simulé.
  static const Duration _pas = Duration(milliseconds: 250);

  Timer? _minuteur;
  Duration _ecoule = Duration.zero;

  @override
  void dispose() {
    _minuteur?.cancel();
    super.dispose();
  }

  void _suivreAttente(bool enAttente) {
    if (!enAttente) {
      _minuteur?.cancel();
      _minuteur = null;
      _ecoule = Duration.zero;
      return;
    }
    if (_minuteur != null) return;
    _minuteur = Timer.periodic(_pas, (_) {
      if (!mounted) return;
      final avant = phaseAttente(_ecoule);
      _ecoule += _pas;
      // On ne reconstruit qu'au franchissement d'un seuil.
      if (phaseAttente(_ecoule) != avant) setState(() {});
    });
  }

  void _reessayer() {
    for (final source in widget.sources) {
      ref.invalidate(source);
    }
  }

  @override
  Widget build(BuildContext context) {
    final etat = etatCombine([
      for (final source in widget.sources) ref.watch(source),
    ]);
    _suivreAttente(etat == EtatDonnees.chargement);

    final (cle, vue) = switch (etat) {
      EtatDonnees.pret => ('pret', widget.child),
      EtatDonnees.erreur => ('erreur', _Erreur(onReessayer: _reessayer)),
      EtatDonnees.chargement => (
        'attente-${phaseAttente(_ecoule).name}',
        _Attente(phase: phaseAttente(_ecoule)),
      ),
    };
    // Fondu entre les états. Au premier affichage, aucune transition : des
    // données lues tout de suite apparaissent tout de suite.
    return AnimatedSwitcher(
      duration: context.animationsReduites
          ? Duration.zero
          : Jetons.dureeNormale,
      switchInCurve: Jetons.courbe,
      switchOutCurve: Jetons.courbe.flipped,
      layoutBuilder: (actuel, precedents) => Stack(
        alignment: Alignment.topCenter,
        children: [...precedents, ?actuel],
      ),
      child: KeyedSubtree(key: ValueKey(cle), child: vue),
    );
  }
}

class _Erreur extends StatelessWidget {
  const _Erreur({required this.onReessayer});

  final VoidCallback onReessayer;

  @override
  Widget build(BuildContext context) {
    final t = context.t;
    return Padding(
      padding: const EdgeInsets.all(24),
      child: Semantics(
        liveRegion: true,
        child: EtatVide(
          icone: PhosphorIconsRegular.warningCircle,
          titre: t.erreurDonneesInaccessibles,
          texte: t.erreurDonneesAide,
          action: BoutonSecondaire(
            libelle: t.reessayer,
            onPressed: onReessayer,
          ),
        ),
      ),
    );
  }
}

class _Attente extends StatelessWidget {
  const _Attente({required this.phase});

  final PhaseAttente phase;

  @override
  Widget build(BuildContext context) {
    if (phase == PhaseAttente.aucune) return const SizedBox.shrink();
    final p = context.palette;
    final t = context.t;
    return Padding(
      padding: const EdgeInsets.all(32),
      child: Semantics(
        liveRegion: true,
        label: t.chargementDonnees,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            SizedBox.square(
              dimension: 28,
              child: CircularProgressIndicator(strokeWidth: 3, color: p.accent),
            ),
            if (phase == PhaseAttente.message) ...[
              const SizedBox(height: 14),
              Text(
                t.chargementLong,
                textAlign: TextAlign.center,
                style: TextStyle(color: p.texteSecondaire),
              ),
            ],
          ],
        ),
      ),
    );
  }
}
