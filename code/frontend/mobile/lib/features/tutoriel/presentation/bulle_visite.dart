import 'package:flutter/material.dart';

import '../../../components/boutons.dart';
import '../../../theme/icones.dart';
import '../../../theme/jetons.dart';
import '../../../theme/palette.dart';
import '../domain/modeles.dart';

/// Bulle de la visite : où l'on en est, une explication courte, et de quoi
/// avancer, revenir ou arrêter.
class BulleVisite extends StatelessWidget {
  const BulleVisite({
    required this.etape,
    required this.rang,
    required this.total,
    required this.onSuivant,
    required this.onPrecedent,
    required this.onQuitter,
    super.key,
  });

  final EtapeVisite etape;

  /// Position dans la visite, à partir de 0.
  final int rang;
  final int total;
  final VoidCallback onSuivant;
  final VoidCallback onPrecedent;
  final VoidCallback onQuitter;

  @override
  Widget build(BuildContext context) {
    final p = context.palette;
    final t = context.t;
    final premiere = rang == 0;
    final derniere = rang == total - 1;

    return Semantics(
      container: true,
      scopesRoute: true,
      namesRoute: true,
      explicitChildNodes: true,
      label: t.aideTitre,
      child: Material(
        type: MaterialType.transparency,
        child: Container(
          padding: const EdgeInsets.fromLTRB(18, 14, 14, 14),
          decoration: BoxDecoration(
            color: p.surfaceHaute,
            borderRadius: BorderRadius.circular(Jetons.rayonCarte),
            border: Border.all(color: p.bordure),
            boxShadow: p.ombreLevee,
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Row(
                children: [
                  Expanded(
                    child: Text(
                      t.visiteProgression(rang + 1, total),
                      style: TextStyle(
                        color: p.accent,
                        fontSize: 12.5,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ),
                  // À la première étape, « Passer la visite » dit déjà tout.
                  if (!premiere)
                    BoutonIcone(
                      icone: PhosphorIconsRegular.x,
                      libelle: t.visiteQuitter,
                      onPressed: onQuitter,
                    ),
                ],
              ),
              const SizedBox(height: 6),
              // Défile si un texte très agrandi dépasse la hauteur disponible.
              Flexible(
                child: SingleChildScrollView(
                  child: Semantics(
                    liveRegion: true,
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        Text(
                          etape.titre(t),
                          style: TextStyle(
                            fontSize: 18,
                            fontWeight: FontWeight.w800,
                            color: p.sombre ? p.texte : Jetons.marine,
                          ),
                        ),
                        const SizedBox(height: 6),
                        Text(
                          etape.texte(t),
                          style: TextStyle(
                            color: p.texteSecondaire,
                            fontSize: 14.5,
                            height: 1.4,
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
              const SizedBox(height: 14),
              Row(
                children: [
                  Expanded(
                    child: BoutonSecondaire(
                      libelle: premiere ? t.visitePasser : t.visitePrecedent,
                      contour: true,
                      onPressed: premiere ? onQuitter : onPrecedent,
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: BoutonPrincipal(
                      libelle: premiere
                          ? t.visiteCommencer
                          : derniere
                          ? t.visiteVoirMissions
                          : t.visiteSuivant,
                      onPressed: onSuivant,
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}
