import 'dart:math' as math;

import 'package:flutter/widgets.dart';

/// Libellé court (bouton, puce, tuile) qui ne coupe jamais un mot en son
/// milieu. Par défaut, Flutter casse un mot trop long pour sa ligne
/// (« Rifiut / a ») ; ici, on mesure le mot le plus long et, s'il ne tient
/// pas, on réduit juste assez la taille du texte. Les libellés de plusieurs
/// mots passent normalement à la ligne entre les mots.
class LibelleSansCoupure extends StatelessWidget {
  const LibelleSansCoupure(
    this.texte, {
    this.style,
    this.textAlign,
    this.maxLines,
    super.key,
  });

  final String texte;
  final TextStyle? style;
  final TextAlign? textAlign;
  final int? maxLines;

  /// Marge de sécurité pour les arrondis de mesure.
  static const double _marge = 0.98;

  @override
  Widget build(BuildContext context) {
    return LayoutBuilder(
      builder: (context, contraintes) {
        final effectif = DefaultTextStyle.of(context).style.merge(style);
        final reduction = _reduction(context, effectif, contraintes.maxWidth);
        final taille = effectif.fontSize;
        return Text(
          texte,
          textAlign: textAlign,
          maxLines: maxLines,
          overflow: maxLines == null ? null : TextOverflow.ellipsis,
          style: reduction < 1 && taille != null
              ? effectif.copyWith(fontSize: taille * reduction)
              : effectif,
        );
      },
    );
  }

  /// Rapport (≤ 1) à appliquer pour que le mot le plus long tienne.
  double _reduction(BuildContext context, TextStyle style, double largeur) {
    if (!largeur.isFinite || largeur <= 0) return 1;
    var plusLong = 0.0;
    for (final mot in texte.split(RegExp(r'\s+'))) {
      if (mot.isEmpty) continue;
      final mesure = TextPainter(
        text: TextSpan(text: mot, style: style),
        textDirection: Directionality.of(context),
        textScaler: MediaQuery.textScalerOf(context),
        maxLines: 1,
      )..layout();
      plusLong = math.max(plusLong, mesure.width);
      mesure.dispose();
    }
    if (plusLong <= largeur) return 1;
    return largeur / plusLong * _marge;
  }
}
