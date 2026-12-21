/*
  Comptes de démonstration proposés sur l'écran de connexion.

  Ils n'existent QUE lorsque l'adaptateur de simulation est branché : la liste
  est alors chargée à la demande (import différé). Avec le vrai serveur, la
  liste est vide, l'encart disparaît, et ni identifiant ni mot de passe de
  démonstration ne figurent dans la version compilée.
*/

import { comptesDemonstration } from '@/lib/mocks'

export type CompteDemonstration = {
  identifiant: string
  motDePasse: string
  libelle: string
}

/** Comptes à proposer : vide hors simulation (chargement dans `lib/mocks`). */
export function chargerComptesDemonstration(): Promise<CompteDemonstration[]> {
  return comptesDemonstration()
}
