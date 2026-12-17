import 'dart:math' as math;

import 'package:flutter/painting.dart';

/// Espace laissé entre la zone éclairée et la bulle.
const double ecartBulle = 14;

/// Coin haut gauche de la bulle : sous la zone éclairée si elle y tient,
/// sinon au-dessus, sinon en bas de l'écran. Sans zone, elle est centrée.
/// La bulle reste toujours entière à l'intérieur des [marges].
Offset placerBulle({
  required Size ecran,
  required Size bulle,
  required EdgeInsets marges,
  Rect? zone,
}) {
  final gaucheMax = math.max(
    marges.left,
    ecran.width - marges.right - bulle.width,
  );
  final hautMax = math.max(
    marges.top,
    ecran.height - marges.bottom - bulle.height,
  );
  if (zone == null) {
    return Offset(
      ((ecran.width - bulle.width) / 2).clamp(marges.left, gaucheMax),
      ((ecran.height - bulle.height) / 2).clamp(marges.top, hautMax),
    );
  }

  final gauche = (zone.center.dx - bulle.width / 2).clamp(
    marges.left,
    gaucheMax,
  );
  final dessous = zone.bottom + ecartBulle;
  if (dessous >= marges.top && dessous <= hautMax) {
    return Offset(gauche, dessous);
  }
  final dessus = zone.top - ecartBulle - bulle.height;
  if (dessus >= marges.top && dessus <= hautMax) {
    return Offset(gauche, dessus);
  }
  return Offset(gauche, hautMax);
}
