// Icônes Phosphor (licence MIT, assets/fonts/phosphor/LICENSE), servies par
// les polices embarquées dans l'application (pubspec.yaml).
//
// Le paquet phosphor_flutter (2.1.0, dernière version publiée) étend
// IconData, devenue une classe « final » avec Flutter 3.50 : il ne compile
// plus. On garde ses polices et ses points de code, mais les icônes sont de
// simples IconData déclarées ici. Les noms de classes sont ceux du paquet,
// pour que les écrans ne changent que par leur import.
//
// Seules les icônes utilisées sont déclarées : pour en ajouter une, reprendre
// son point de code dans le dépôt Phosphor, dans le même style. Comme dans le
// paquet, chaque icône suit le sens de lecture (matchTextDirection) et reste
// une constante, pour que Flutter ne garde que les glyphes utilisés.
import 'package:flutter/widgets.dart';

const String _familleRegular = 'PhosphorRegular';
const String _familleBold = 'PhosphorBold';
const String _familleFill = 'PhosphorFill';

/// Style « Regular ».
abstract final class PhosphorIconsRegular {
  static const IconData arrowCounterClockwise = IconData(
    0xe038,
    fontFamily: _familleRegular,
    matchTextDirection: true,
  );
  static const IconData arrowDownLeft = IconData(
    0xe040,
    fontFamily: _familleRegular,
    matchTextDirection: true,
  );
  static const IconData arrowLeft = IconData(
    0xe058,
    fontFamily: _familleRegular,
    matchTextDirection: true,
  );
  static const IconData arrowRight = IconData(
    0xe06c,
    fontFamily: _familleRegular,
    matchTextDirection: true,
  );
  static const IconData arrowUUpLeft = IconData(
    0xe08a,
    fontFamily: _familleRegular,
    matchTextDirection: true,
  );
  static const IconData arrowUpRight = IconData(
    0xe092,
    fontFamily: _familleRegular,
    matchTextDirection: true,
  );
  static const IconData arrowsClockwise = IconData(
    0xe094,
    fontFamily: _familleRegular,
    matchTextDirection: true,
  );
  static const IconData backspace = IconData(
    0xe0ae,
    fontFamily: _familleRegular,
    matchTextDirection: true,
  );
  static const IconData barcode = IconData(
    0xe0b8,
    fontFamily: _familleRegular,
    matchTextDirection: true,
  );
  static const IconData barricade = IconData(
    0xe948,
    fontFamily: _familleRegular,
    matchTextDirection: true,
  );
  static const IconData buildings = IconData(
    0xe102,
    fontFamily: _familleRegular,
    matchTextDirection: true,
  );
  static const IconData camera = IconData(
    0xe10e,
    fontFamily: _familleRegular,
    matchTextDirection: true,
  );
  static const IconData caretRight = IconData(
    0xe13a,
    fontFamily: _familleRegular,
    matchTextDirection: true,
  );
  static const IconData chartBar = IconData(
    0xe150,
    fontFamily: _familleRegular,
    matchTextDirection: true,
  );
  static const IconData check = IconData(
    0xe182,
    fontFamily: _familleRegular,
    matchTextDirection: true,
  );
  static const IconData checkCircle = IconData(
    0xe184,
    fontFamily: _familleRegular,
    matchTextDirection: true,
  );
  static const IconData checkSquare = IconData(
    0xe186,
    fontFamily: _familleRegular,
    matchTextDirection: true,
  );
  static const IconData circle = IconData(
    0xe18a,
    fontFamily: _familleRegular,
    matchTextDirection: true,
  );
  static const IconData circleDashed = IconData(
    0xe602,
    fontFamily: _familleRegular,
    matchTextDirection: true,
  );
  static const IconData circleHalf = IconData(
    0xe18c,
    fontFamily: _familleRegular,
    matchTextDirection: true,
  );
  static const IconData clipboardText = IconData(
    0xe198,
    fontFamily: _familleRegular,
    matchTextDirection: true,
  );
  static const IconData clock = IconData(
    0xe19a,
    fontFamily: _familleRegular,
    matchTextDirection: true,
  );
  static const IconData clockCounterClockwise = IconData(
    0xe1a0,
    fontFamily: _familleRegular,
    matchTextDirection: true,
  );
  static const IconData cloudArrowUp = IconData(
    0xe1ae,
    fontFamily: _familleRegular,
    matchTextDirection: true,
  );
  static const IconData cloudRain = IconData(
    0xe1b4,
    fontFamily: _familleRegular,
    matchTextDirection: true,
  );
  static const IconData cloudSlash = IconData(
    0xe1b6,
    fontFamily: _familleRegular,
    matchTextDirection: true,
  );
  static const IconData desktop = IconData(
    0xe560,
    fontFamily: _familleRegular,
    matchTextDirection: true,
  );
  static const IconData deviceMobile = IconData(
    0xe1e0,
    fontFamily: _familleRegular,
    matchTextDirection: true,
  );
  static const IconData export = IconData(
    0xeaf0,
    fontFamily: _familleRegular,
    matchTextDirection: true,
  );
  static const IconData eye = IconData(
    0xe220,
    fontFamily: _familleRegular,
    matchTextDirection: true,
  );
  static const IconData eyeSlash = IconData(
    0xe224,
    fontFamily: _familleRegular,
    matchTextDirection: true,
  );
  static const IconData hammer = IconData(
    0xe80e,
    fontFamily: _familleRegular,
    matchTextDirection: true,
  );
  static const IconData hourglassMedium = IconData(
    0xe2b8,
    fontFamily: _familleRegular,
    matchTextDirection: true,
  );
  static const IconData houseLine = IconData(
    0xe2c4,
    fontFamily: _familleRegular,
    matchTextDirection: true,
  );
  static const IconData info = IconData(
    0xe2ce,
    fontFamily: _familleRegular,
    matchTextDirection: true,
  );
  static const IconData listChecks = IconData(
    0xeadc,
    fontFamily: _familleRegular,
    matchTextDirection: true,
  );
  static const IconData lock = IconData(
    0xe2fa,
    fontFamily: _familleRegular,
    matchTextDirection: true,
  );
  static const IconData lockKey = IconData(
    0xe2fe,
    fontFamily: _familleRegular,
    matchTextDirection: true,
  );
  static const IconData lockSimple = IconData(
    0xe308,
    fontFamily: _familleRegular,
    matchTextDirection: true,
  );
  static const IconData magnifyingGlass = IconData(
    0xe30c,
    fontFamily: _familleRegular,
    matchTextDirection: true,
  );
  static const IconData magnifyingGlassMinus = IconData(
    0xe30e,
    fontFamily: _familleRegular,
    matchTextDirection: true,
  );
  static const IconData mapPin = IconData(
    0xe316,
    fontFamily: _familleRegular,
    matchTextDirection: true,
  );
  static const IconData moon = IconData(
    0xe330,
    fontFamily: _familleRegular,
    matchTextDirection: true,
  );
  static const IconData package = IconData(
    0xe390,
    fontFamily: _familleRegular,
    matchTextDirection: true,
  );
  static const IconData password = IconData(
    0xe752,
    fontFamily: _familleRegular,
    matchTextDirection: true,
  );
  static const IconData play = IconData(
    0xe3d0,
    fontFamily: _familleRegular,
    matchTextDirection: true,
  );
  static const IconData playCircle = IconData(
    0xe3d2,
    fontFamily: _familleRegular,
    matchTextDirection: true,
  );
  static const IconData prohibit = IconData(
    0xe3de,
    fontFamily: _familleRegular,
    matchTextDirection: true,
  );
  static const IconData question = IconData(
    0xe3e8,
    fontFamily: _familleRegular,
    matchTextDirection: true,
  );
  static const IconData receipt = IconData(
    0xe3ec,
    fontFamily: _familleRegular,
    matchTextDirection: true,
  );
  static const IconData ruler = IconData(
    0xe6b8,
    fontFamily: _familleRegular,
    matchTextDirection: true,
  );
  static const IconData scales = IconData(
    0xe750,
    fontFamily: _familleRegular,
    matchTextDirection: true,
  );
  static const IconData sealCheck = IconData(
    0xe606,
    fontFamily: _familleRegular,
    matchTextDirection: true,
  );
  static const IconData sealWarning = IconData(
    0xe60c,
    fontFamily: _familleRegular,
    matchTextDirection: true,
  );
  static const IconData shieldCheck = IconData(
    0xe40c,
    fontFamily: _familleRegular,
    matchTextDirection: true,
  );
  static const IconData signOut = IconData(
    0xe42a,
    fontFamily: _familleRegular,
    matchTextDirection: true,
  );
  static const IconData stack = IconData(
    0xe466,
    fontFamily: _familleRegular,
    matchTextDirection: true,
  );
  static const IconData sun = IconData(
    0xe472,
    fontFamily: _familleRegular,
    matchTextDirection: true,
  );
  static const IconData swap = IconData(
    0xe83c,
    fontFamily: _familleRegular,
    matchTextDirection: true,
  );
  static const IconData timer = IconData(
    0xe492,
    fontFamily: _familleRegular,
    matchTextDirection: true,
  );
  static const IconData translate = IconData(
    0xe4a2,
    fontFamily: _familleRegular,
    matchTextDirection: true,
  );
  static const IconData trashSimple = IconData(
    0xe4a8,
    fontFamily: _familleRegular,
    matchTextDirection: true,
  );
  static const IconData tray = IconData(
    0xe4aa,
    fontFamily: _familleRegular,
    matchTextDirection: true,
  );
  static const IconData trendUp = IconData(
    0xe4ae,
    fontFamily: _familleRegular,
    matchTextDirection: true,
  );
  static const IconData truck = IconData(
    0xe4b4,
    fontFamily: _familleRegular,
    matchTextDirection: true,
  );
  static const IconData user = IconData(
    0xe4c2,
    fontFamily: _familleRegular,
    matchTextDirection: true,
  );
  static const IconData userCircle = IconData(
    0xe4c4,
    fontFamily: _familleRegular,
    matchTextDirection: true,
  );
  static const IconData usersThree = IconData(
    0xe68e,
    fontFamily: _familleRegular,
    matchTextDirection: true,
  );
  static const IconData warning = IconData(
    0xe4e0,
    fontFamily: _familleRegular,
    matchTextDirection: true,
  );
  static const IconData warningCircle = IconData(
    0xe4e2,
    fontFamily: _familleRegular,
    matchTextDirection: true,
  );
  static const IconData warningOctagon = IconData(
    0xe4e4,
    fontFamily: _familleRegular,
    matchTextDirection: true,
  );
  static const IconData wrench = IconData(
    0xe5d4,
    fontFamily: _familleRegular,
    matchTextDirection: true,
  );
  // Illustrations des familles d'articles (vignettes du stock).
  static const IconData cube = IconData(
    0xe1da,
    fontFamily: _familleRegular,
    matchTextDirection: true,
  );
  static const IconData gridFour = IconData(
    0xe296,
    fontFamily: _familleRegular,
    matchTextDirection: true,
  );
  static const IconData hardHat = IconData(
    0xed46,
    fontFamily: _familleRegular,
    matchTextDirection: true,
  );
  static const IconData mountains = IconData(
    0xe7ae,
    fontFamily: _familleRegular,
    matchTextDirection: true,
  );
  static const IconData paintRoller = IconData(
    0xe6f4,
    fontFamily: _familleRegular,
    matchTextDirection: true,
  );
  static const IconData pipe = IconData(
    0xed86,
    fontFamily: _familleRegular,
    matchTextDirection: true,
  );
  static const IconData plug = IconData(
    0xe946,
    fontFamily: _familleRegular,
    matchTextDirection: true,
  );
  static const IconData tree = IconData(
    0xe6da,
    fontFamily: _familleRegular,
    matchTextDirection: true,
  );
  static const IconData wall = IconData(
    0xe688,
    fontFamily: _familleRegular,
    matchTextDirection: true,
  );
  static const IconData x = IconData(
    0xe4f6,
    fontFamily: _familleRegular,
    matchTextDirection: true,
  );
}

/// Style « Bold ».
abstract final class PhosphorIconsBold {
  static const IconData arrowRight = IconData(
    0xe06c,
    fontFamily: _familleBold,
    matchTextDirection: true,
  );
  static const IconData arrowsClockwise = IconData(
    0xe094,
    fontFamily: _familleBold,
    matchTextDirection: true,
  );
  static const IconData check = IconData(
    0xe182,
    fontFamily: _familleBold,
    matchTextDirection: true,
  );
  static const IconData checkCircle = IconData(
    0xe184,
    fontFamily: _familleBold,
    matchTextDirection: true,
  );
  static const IconData flagCheckered = IconData(
    0xea38,
    fontFamily: _familleBold,
    matchTextDirection: true,
  );
  static const IconData lockOpen = IconData(
    0xe306,
    fontFamily: _familleBold,
    matchTextDirection: true,
  );
  static const IconData minus = IconData(
    0xe32a,
    fontFamily: _familleBold,
    matchTextDirection: true,
  );
  static const IconData paperPlaneTilt = IconData(
    0xe398,
    fontFamily: _familleBold,
    matchTextDirection: true,
  );
  static const IconData pause = IconData(
    0xe39e,
    fontFamily: _familleBold,
    matchTextDirection: true,
  );
  static const IconData play = IconData(
    0xe3d0,
    fontFamily: _familleBold,
    matchTextDirection: true,
  );
  static const IconData plus = IconData(
    0xe3d4,
    fontFamily: _familleBold,
    matchTextDirection: true,
  );
  static const IconData sealCheck = IconData(
    0xe606,
    fontFamily: _familleBold,
    matchTextDirection: true,
  );
  static const IconData warningOctagon = IconData(
    0xe4e4,
    fontFamily: _familleBold,
    matchTextDirection: true,
  );
}

/// Style « Fill ».
abstract final class PhosphorIconsFill {
  static const IconData arrowsClockwise = IconData(
    0xe094,
    fontFamily: _familleFill,
    matchTextDirection: true,
  );
  static const IconData checkCircle = IconData(
    0xe184,
    fontFamily: _familleFill,
    matchTextDirection: true,
  );
  static const IconData clipboardText = IconData(
    0xe198,
    fontFamily: _familleFill,
    matchTextDirection: true,
  );
  static const IconData clockCounterClockwise = IconData(
    0xe1a0,
    fontFamily: _familleFill,
    matchTextDirection: true,
  );
  static const IconData package = IconData(
    0xe390,
    fontFamily: _familleFill,
    matchTextDirection: true,
  );
  static const IconData sealCheck = IconData(
    0xe606,
    fontFamily: _familleFill,
    matchTextDirection: true,
  );
  static const IconData userCircle = IconData(
    0xe4c4,
    fontFamily: _familleFill,
    matchTextDirection: true,
  );
}
