import 'package:flutter/material.dart';

import '../theme/palette.dart';

/// Demande le motif d'un refus (sortie de stock, étape) : le serveur l'exige
/// (ET-2 « rejeté (motif) », RG-A2). Rend le motif saisi, ou `null` si
/// l'opérateur renonce.
Future<String?> demanderMotifRefus(
  BuildContext context, {
  required String objet,
  int longueurMax = 120,
}) => showDialog<String>(
  context: context,
  builder: (_) => _DialogueMotif(objet: objet, longueurMax: longueurMax),
);

class _DialogueMotif extends StatefulWidget {
  const _DialogueMotif({required this.objet, required this.longueurMax});

  final String objet;
  final int longueurMax;

  @override
  State<_DialogueMotif> createState() => _DialogueMotifState();
}

class _DialogueMotifState extends State<_DialogueMotif> {
  final _motif = TextEditingController();

  @override
  void initState() {
    super.initState();
    _motif.addListener(() => setState(() {}));
  }

  @override
  void dispose() {
    _motif.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final t = context.t;
    final saisi = _motif.text.trim();
    return AlertDialog(
      title: Text(t.motifRefusTitre),
      content: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(widget.objet),
          const SizedBox(height: 12),
          TextField(
            controller: _motif,
            autofocus: true,
            maxLines: 3,
            maxLength: widget.longueurMax,
            decoration: InputDecoration(hintText: t.motifRefusIndication),
          ),
        ],
      ),
      actions: [
        TextButton(
          onPressed: () => Navigator.of(context).pop(),
          child: Text(t.annuler),
        ),
        FilledButton(
          onPressed: saisi.isEmpty
              ? null
              : () => Navigator.of(context).pop(saisi),
          child: Text(t.confirmerRefus),
        ),
      ],
    );
  }
}
