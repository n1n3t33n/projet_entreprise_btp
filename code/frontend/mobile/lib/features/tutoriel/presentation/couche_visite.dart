import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/navigation/onglet_role.dart';
import '../../../core/navigation/transitions.dart';
import '../../../core/roles/role_terrain.dart';
import '../../../theme/jetons.dart';
import '../../../theme/palette.dart';
import '../application/etat_tutoriel.dart';
import '../config/parcours.dart';
import '../domain/modeles.dart';
import '../domain/placement.dart';
import 'bulle_visite.dart';
import 'ecran_aide.dart';
import 'reperes.dart';

/// Pose la visite guidée par-dessus les vrais écrans.
///
/// Elle s'ouvre seule à la première utilisation d'un compte, puis seulement
/// depuis la page d'aide. Elle change d'onglet, fait défiler jusqu'à la zone
/// dont elle parle et l'éclaire ; l'écran dessous reste affiché, sans
/// répondre au toucher, pour qu'aucune saisie ne parte par erreur.
class CoucheVisite extends ConsumerStatefulWidget {
  const CoucheVisite({
    required this.idUtilisateur,
    required this.role,
    required this.allerVers,
    required this.child,
    super.key,
  });

  final String idUtilisateur;
  final RoleTerrain role;
  final void Function(OngletRole onglet) allerVers;
  final Widget child;

  @override
  ConsumerState<CoucheVisite> createState() => _CoucheVisiteState();
}

class _CoucheVisiteState extends ConsumerState<CoucheVisite> {
  /// Place laissée au-dessus de la zone éclairée quand l'écran défile.
  static const double _alignement = 0.06;

  final RegistreReperes _registre = RegistreReperes();
  late final List<EtapeVisite> _etapes = parcoursPour(widget.role).etapes;

  /// Étape affichée ; `null` quand la visite est fermée.
  int? _rang;
  Rect? _zone;

  /// Numéro de la dernière demande : une plus récente annule les autres.
  int _demande = 0;
  bool _proposee = false;

  @override
  void initState() {
    super.initState();
    _registre.addListener(_retrouverZone);
    ref.listenManual(
      progressionTutorielProvider(widget.idUtilisateur),
      fireImmediately: true,
      (_, lecture) {
        final progression = lecture.valueOrNull;
        if (_proposee || progression == null) return;
        _proposee = true;
        if (!progression.visiteVue) unawaited(_allerA(0));
      },
    );
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    // Rotation, clavier ou taille du texte : la zone a pu bouger.
    MediaQuery.of(context);
    final rang = _rang;
    if (rang != null) unawaited(_allerA(rang));
  }

  @override
  void dispose() {
    _registre.dispose();
    super.dispose();
  }

  /// Une zone attendue vient d'apparaître (données enfin chargées).
  void _retrouverZone() {
    final rang = _rang;
    if (rang == null || _etapes[rang].repere == null) return;
    if (_zone == null) unawaited(_allerA(rang));
  }

  /// Prépare l'écran de l'étape, puis affiche d'un coup la bulle et sa zone.
  Future<void> _allerA(int rang) async {
    final demande = ++_demande;
    final EtapeVisite(:onglet, :repere) = _etapes[rang];
    if (repere == null) {
      setState(() {
        _rang = rang;
        _zone = null;
      });
      return;
    }

    if (onglet != null) widget.allerVers(onglet);
    await WidgetsBinding.instance.endOfFrame;
    if (!mounted || demande != _demande) return;

    final cible = _registre.zone(repere);
    if (cible != null && cible.mounted) {
      await Scrollable.ensureVisible(cible, alignment: _alignement);
      await WidgetsBinding.instance.endOfFrame;
      if (!mounted || demande != _demande) return;
    }
    setState(() {
      _rang = rang;
      _zone = _mesurer(repere);
    });
  }

  /// Position de la zone dans cette couche, ou `null` si elle est absente.
  Rect? _mesurer(String repere) {
    final zone = _registre.zone(repere)?.findRenderObject();
    final couche = context.findRenderObject();
    if (zone is! RenderBox || !zone.hasSize || couche is! RenderBox) {
      return null;
    }
    return MatrixUtils.transformRect(
      zone.getTransformTo(couche),
      Offset.zero & zone.size,
    );
  }

  void _fermer() {
    _demande++;
    setState(() {
      _rang = null;
      _zone = null;
    });
    unawaited(
      ref
          .read(progressionTutorielProvider(widget.idUtilisateur).notifier)
          .marquerVisiteVue(),
    );
  }

  void _avancer(int rang) {
    if (rang < _etapes.length - 1) {
      unawaited(_allerA(rang + 1));
      return;
    }
    _fermer();
    _ouvrirAide();
  }

  void _ouvrirAide() {
    ouvrirEcran<void>(
      context,
      EcranAide(
        idUtilisateur: widget.idUtilisateur,
        role: widget.role,
        onRevoir: () => unawaited(_allerA(0)),
        onAller: widget.allerVers,
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final rang = _rang;
    final ouverte = rang != null;
    return VisiteGuidee(
      registre: _registre,
      ouvrirAide: _ouvrirAide,
      child: PopScope(
        canPop: !ouverte,
        onPopInvokedWithResult: (quitte, _) {
          // Le bouton « retour » du téléphone ferme d'abord la visite.
          if (!quitte && _rang != null) _fermer();
        },
        child: Stack(
          fit: StackFit.expand,
          children: [
            ExcludeFocus(excluding: ouverte, child: widget.child),
            if (rang != null)
              BlockSemantics(
                child: _Voile(
                  zone: _zone,
                  repere: _zone == null ? null : _etapes[rang].repere,
                  child: BulleVisite(
                    etape: _etapes[rang],
                    rang: rang,
                    total: _etapes.length,
                    onSuivant: () => _avancer(rang),
                    onPrecedent: () => unawaited(_allerA(rang - 1)),
                    onQuitter: _fermer,
                  ),
                ),
              ),
          ],
        ),
      ),
    );
  }
}

/// Assombrit l'écran sauf la zone expliquée, et place la bulle à côté.
class _Voile extends StatelessWidget {
  const _Voile({required this.zone, required this.repere, required this.child});

  static const double _marge = 12;

  final Rect? zone;
  final String? repere;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final cible = zone;
    return Stack(
      fit: StackFit.expand,
      children: [
        AbsorbPointer(
          // Le halo se resserre sur la zone à chaque nouvelle étape.
          child: TweenAnimationBuilder<double>(
            key: ValueKey('eclairage-$repere'),
            tween: Tween(begin: _marge, end: 0),
            duration: context.animationsReduites
                ? Duration.zero
                : Jetons.dureeNormale,
            curve: Jetons.courbe,
            builder: (_, debord, _) => CustomPaint(
              painter: _Eclairage(cible?.inflate(debord)),
              child: const SizedBox(),
            ),
          ),
        ),
        CustomSingleChildLayout(
          delegate: _PlacementBulle(
            zone: cible,
            marges:
                MediaQuery.paddingOf(context) + const EdgeInsets.all(_marge),
          ),
          child: child,
        ),
      ],
    );
  }
}

class _PlacementBulle extends SingleChildLayoutDelegate {
  const _PlacementBulle({required this.zone, required this.marges});

  static const double _largeurMax = 420;

  final Rect? zone;
  final EdgeInsets marges;

  @override
  BoxConstraints getConstraintsForChild(BoxConstraints ecran) {
    final libre = marges.deflateSize(ecran.biggest);
    final largeur = libre.width.clamp(0.0, _largeurMax);
    return BoxConstraints(
      minWidth: largeur,
      maxWidth: largeur,
      maxHeight: libre.height,
    );
  }

  @override
  Offset getPositionForChild(Size ecran, Size bulle) =>
      placerBulle(ecran: ecran, bulle: bulle, marges: marges, zone: zone);

  @override
  bool shouldRelayout(_PlacementBulle ancien) =>
      ancien.zone != zone || ancien.marges != marges;
}

class _Eclairage extends CustomPainter {
  const _Eclairage(this.zone);

  static const double _debord = 8;

  final Rect? zone;

  @override
  void paint(Canvas canvas, Size size) {
    final voile = Paint()..color = Jetons.marineProfond.withValues(alpha: 0.72);
    final fond = Path()..addRect(Offset.zero & size);
    final cible = zone;
    if (cible == null) {
      canvas.drawPath(fond, voile);
      return;
    }
    final fenetre = RRect.fromRectAndRadius(
      cible.inflate(_debord),
      const Radius.circular(Jetons.rayonCarte),
    );
    canvas
      ..drawPath(
        Path.combine(PathOperation.difference, fond, Path()..addRRect(fenetre)),
        voile,
      )
      ..drawRRect(
        fenetre,
        Paint()
          ..style = PaintingStyle.stroke
          ..strokeWidth = 2
          ..color = Jetons.ciel,
      );
  }

  @override
  bool shouldRepaint(_Eclairage ancien) => ancien.zone != zone;
}
