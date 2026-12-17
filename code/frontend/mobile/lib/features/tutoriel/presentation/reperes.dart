import 'package:flutter/widgets.dart';

/// Zones de l'écran que la visite sait retrouver, par leur code.
class RegistreReperes extends ChangeNotifier {
  final Map<String, BuildContext> _zones = {};
  bool _ferme = false;

  BuildContext? zone(String code) => _zones[code];

  void inscrire(String code, BuildContext contexte) {
    _zones[code] = contexte;
    _prevenir();
  }

  /// Retire la zone, sauf si une autre a déjà pris sa place.
  void retirer(String code, BuildContext contexte) {
    if (!identical(_zones[code], contexte)) return;
    _zones.remove(code);
    _prevenir();
  }

  /// Les zones s'inscrivent pendant la construction de l'écran : l'annonce
  /// attend la fin de l'image en cours.
  void _prevenir() {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!_ferme) notifyListeners();
    });
  }

  @override
  void dispose() {
    _ferme = true;
    super.dispose();
  }
}

/// Accès au tutoriel depuis les écrans des onglets.
class VisiteGuidee extends InheritedWidget {
  const VisiteGuidee({
    required this.registre,
    required this.ouvrirAide,
    required super.child,
    super.key,
  });

  final RegistreReperes registre;

  /// Ouvre la page d'aide : revoir la visite et suivre ses missions.
  final VoidCallback ouvrirAide;

  /// `null` hors des onglets (écran ouvert par-dessus, test d'un écran seul).
  static VisiteGuidee? maybeOf(BuildContext context) =>
      context.dependOnInheritedWidgetOfExactType<VisiteGuidee>();

  @override
  bool updateShouldNotify(VisiteGuidee ancien) => ancien.registre != registre;
}

/// Signale une zone que la visite peut éclairer. Sans effet sur l'affichage.
class Repere extends StatefulWidget {
  const Repere(this.code, {required this.child, super.key});

  final String code;
  final Widget child;

  @override
  State<Repere> createState() => _RepereState();
}

class _RepereState extends State<Repere> {
  RegistreReperes? _registre;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final registre = VisiteGuidee.maybeOf(context)?.registre;
    if (identical(registre, _registre)) return;
    _registre?.retirer(widget.code, context);
    _registre = registre?..inscrire(widget.code, context);
  }

  @override
  void didUpdateWidget(Repere ancien) {
    super.didUpdateWidget(ancien);
    if (ancien.code == widget.code) return;
    _registre
      ?..retirer(ancien.code, context)
      ..inscrire(widget.code, context);
  }

  @override
  void dispose() {
    _registre?.retirer(widget.code, context);
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => widget.child;
}
