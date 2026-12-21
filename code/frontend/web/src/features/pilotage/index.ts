/*
  Point d'entrée public du module pilotage. Les routes importent
  `@/features/pilotage` et n'ont besoin que des deux écrans d'entrée.
*/

export { PageTableauDeBord } from '@/features/pilotage/pages/PageTableauDeBord'
export { PageJournalExecution } from '@/features/pilotage/pages/PageJournalExecution'
export { TableauIndicateurs } from '@/features/pilotage/components/TableauIndicateurs'
export { chargerUsage, PERIODES_USAGE } from '@/features/pilotage/api'
