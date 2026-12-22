/*
  Comptes de démonstration proposés sur l'écran de connexion, en simulation
  seulement. Ce module n'est chargé que par un import différé, quand la
  simulation est active : il n'entre pas dans la version de production.
*/

import type { CompteDemonstration } from '@/features/auth/presentation/demonstration'
import { MOT_DE_PASSE_DEMONSTRATION } from '@/lib/mocks/auth-grand-bassam'
import { tr } from '@/i18n/tr'

export const COMPTES_DEMONSTRATION: CompteDemonstration[] = [
  { identifiant: 'a.kouassi', motDePasse: MOT_DE_PASSE_DEMONSTRATION, libelle: tr('Direction') },
  { identifiant: 'y.bamba', motDePasse: MOT_DE_PASSE_DEMONSTRATION, libelle: tr('Administrateur') },
  {
    identifiant: 'k.n-guessan',
    motDePasse: MOT_DE_PASSE_DEMONSTRATION,
    libelle: tr('Responsable technique'),
  },
  { identifiant: 's.traore', motDePasse: MOT_DE_PASSE_DEMONSTRATION, libelle: tr('Commercial') },
  { identifiant: 'chef', motDePasse: MOT_DE_PASSE_DEMONSTRATION, libelle: tr('Chef de chantier') },
  { identifiant: 'm.diallo', motDePasse: MOT_DE_PASSE_DEMONSTRATION, libelle: tr('Acquéreur') },
]
