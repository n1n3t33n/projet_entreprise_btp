import { ecranParId } from '@/config/navigation'
import { cheminSousSection } from '@/config/sous-sections'
import type { Emplacement } from '@/features/tutoriel/types/domaine'

/** Adresse d'un emplacement du tutoriel. */
export function cheminEmplacement({ ecran, section }: Emplacement): string {
  return section ? cheminSousSection(ecran, section) : (ecranParId(ecran)?.chemin ?? '/')
}
