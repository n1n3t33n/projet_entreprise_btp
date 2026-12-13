import 'package:flutter/material.dart';

import '../../../components/surfaces.dart';
import '../../../theme/icones.dart';
import '../domain/modeles.dart';

/// Illustration d'une famille d'articles : un pictogramme et une teinte.
///
/// Mêmes pictogrammes que le poste web (config/illustrations-familles). Les
/// teintes restent neutres (marine, accent, gris) : les couleurs d'état
/// (alerte, danger, succès) sont réservées au niveau du stock, pour qu'une
/// vignette ne soit jamais lue comme une alerte.
class IllustrationFamille {
  const IllustrationFamille(this.icone, this.ton);

  final IconData icone;
  final Ton ton;
}

/// Correspondance libellé de famille → illustration (libellés du jeu de
/// démonstration, alignés sur le catalogue du web).
const Map<String, IllustrationFamille> _parFamille = {
  'Ciment & liants': IllustrationFamille(
    PhosphorIconsRegular.package,
    Ton.neutre,
  ),
  'Aciers & treillis': IllustrationFamille(
    PhosphorIconsRegular.gridFour,
    Ton.marine,
  ),
  'Agrégats': IllustrationFamille(PhosphorIconsRegular.mountains, Ton.neutre),
  'Bois & coffrage': IllustrationFamille(PhosphorIconsRegular.tree, Ton.info),
  'Maçonnerie': IllustrationFamille(PhosphorIconsRegular.wall, Ton.info),
  'Électricité': IllustrationFamille(PhosphorIconsRegular.plug, Ton.info),
  'Plomberie': IllustrationFamille(PhosphorIconsRegular.pipe, Ton.info),
  'Finitions': IllustrationFamille(PhosphorIconsRegular.paintRoller, Ton.info),
  'Outillage & EPI': IllustrationFamille(
    PhosphorIconsRegular.hardHat,
    Ton.marine,
  ),
};

/// Illustration neutre pour une famille inconnue.
const IllustrationFamille illustrationParDefaut = IllustrationFamille(
  PhosphorIconsRegular.cube,
  Ton.marine,
);

/// Illustration de la famille, ou l'illustration neutre si elle est inconnue.
IllustrationFamille illustrationFamille(String famille) =>
    _parFamille[famille.trim()] ?? illustrationParDefaut;

/// Vignette d'un article : le pictogramme de sa famille dans une tuile.
///
/// Décorative pour les lecteurs d'écran : la famille est déjà écrite à côté.
class VignetteArticle extends StatelessWidget {
  const VignetteArticle(this.article, {this.taille = 44, this.ton, super.key});

  final ArticleStock article;
  final double taille;

  /// Teinte imposée (par exemple celle du niveau de stock) ; sinon, celle de
  /// la famille.
  final Ton? ton;

  @override
  Widget build(BuildContext context) {
    final illustration = illustrationFamille(article.famille);
    return ExcludeSemantics(
      child: TuileIcone(
        icone: illustration.icone,
        ton: ton ?? illustration.ton,
        taille: taille,
      ),
    );
  }
}
