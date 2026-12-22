import 'dart:async';

import 'package:flutter/widgets.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/config/env.dart';
import '../../../core/providers.dart';
import '../data/moteur_synchronisation.dart';

/// Vrai quand la synchronisation se déclenche seule. Désactivée en
/// simulation : la démonstration montre les saisies « en attente » et
/// l'envoi à la main, comme l'enseigne la visite guidée.
final synchroAutomatiqueActiveProvider = Provider<bool>(
  (ref) => !Env.apiSimulee,
);

/// Lance une synchronisation, puis rafraîchit la file et l'état affichés.
Future<BilanSynchronisation> synchroniserEtRafraichir(WidgetRef ref) async {
  final bilan = await ref.read(moteurSynchronisationProvider).synchroniser();
  // L'écran a pu être fermé pendant l'envoi (déconnexion, révocation).
  if (!ref.context.mounted) return bilan;
  ref
    ..invalidate(fileEnvoiProvider)
    ..invalidate(etatSynchronisationProvider);
  return bilan;
}

/// Synchronisation automatique pendant que l'application est ouverte
/// (EF-SYN-01) : une fois à l'ouverture, au retour au premier plan, puis à
/// l'intervalle réglé par l'administrateur (`synchro_auto_mobile_min`).
///
/// Sans réseau, l'essai échoue sans bruit : les saisies restent sur
/// l'appareil et le bandeau l'indique. Le moteur refuse deux envois
/// simultanés : un clic sur « Synchroniser » pendant un envoi automatique ne
/// crée pas de doublon.
class SynchroAutomatique extends ConsumerStatefulWidget {
  const SynchroAutomatique({required this.child, super.key});

  final Widget child;

  @override
  ConsumerState<SynchroAutomatique> createState() => _SynchroAutomatiqueState();
}

class _SynchroAutomatiqueState extends ConsumerState<SynchroAutomatique>
    with WidgetsBindingObserver {
  Timer? _minuteur;
  late final bool _active = ref.read(synchroAutomatiqueActiveProvider);

  @override
  void initState() {
    super.initState();
    if (!_active) return;
    WidgetsBinding.instance.addObserver(this);
    unawaited(_demarrer());
  }

  Future<void> _demarrer() async {
    await _essayer();
    final minutes = await ref
        .read(moteurSynchronisationProvider)
        .intervalleAutomatique();
    if (!mounted) return;
    _minuteur?.cancel();
    _minuteur = Timer.periodic(
      Duration(minutes: minutes),
      (_) => unawaited(_essayer()),
    );
  }

  Future<void> _essayer() async {
    if (!mounted) return;
    await synchroniserEtRafraichir(ref);
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState etat) {
    if (etat == AppLifecycleState.resumed) unawaited(_essayer());
  }

  @override
  void dispose() {
    _minuteur?.cancel();
    if (_active) WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => widget.child;
}
