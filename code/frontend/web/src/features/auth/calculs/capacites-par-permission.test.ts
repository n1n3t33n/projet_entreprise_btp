/*
  Capacités des écrans branchés en F-11, déduites des permissions d'API que le
  serveur de démonstration accorde à chaque rôle (copie dans la simulation).
  Vérifie la répartition du cahier des charges : structure ADM et RTC,
  magasins et catalogue ADM (le gestionnaire de stock n'ouvre pas le web),
  gammes et paramétrage RTC ; l'administrateur administre le référentiel mais
  n'a aucune donnée métier (cahier § 5.1, matrice 5.2, identité 0008).
*/

import { describe, expect, it } from 'vitest'
import { capacitesAdmin } from '@/features/admin/config/capacites'
import { verificateurPermissions } from '@/features/auth/calculs/droits-session'
import { capacitesGammes } from '@/features/gammes/config/capacites'
import { capacitesParametrage } from '@/features/parametrage/config/capacites'
import { capacitesReferentiels } from '@/features/referentiels/config/capacites'
import { capacitesStock, estLectureSeule } from '@/features/stock/config/capacites'
import {
  capacitesAvancement,
  estLectureSeuleAvancement,
} from '@/features/avancement/config/capacites'
import { PERMISSIONS_API_PAR_ROLE } from '@/lib/mocks/permissions-api-grand-bassam'

const peut = (role: string) => verificateurPermissions(PERMISSIONS_API_PAR_ROLE[role] ?? [])

describe('capacités des référentiels', () => {
  it('le responsable technique édite la structure, pas le catalogue ni les magasins', () => {
    expect(capacitesReferentiels(peut('RESPONSABLE_TECHNIQUE'))).toEqual({
      peutConsulter: true,
      peutEditerCatalogue: false,
      peutEditerMagasins: false,
      peutEditerStructure: true,
    })
  })

  it("l'administrateur édite tout", () => {
    expect(capacitesReferentiels(peut('ADMINISTRATEUR'))).toEqual({
      peutConsulter: true,
      peutEditerCatalogue: true,
      peutEditerMagasins: true,
      peutEditerStructure: true,
    })
  })

  it('la direction consulte sans éditer', () => {
    const capacites = capacitesReferentiels(peut('DIRECTION'))
    expect(capacites.peutConsulter).toBe(true)
    expect(capacites.peutEditerCatalogue || capacites.peutEditerStructure).toBe(false)
  })

  it("l'acquéreur ne consulte pas les référentiels", () => {
    expect(capacitesReferentiels(peut('ACQUEREUR')).peutConsulter).toBe(false)
  })

  it('une action exige toutes ses permissions', () => {
    const sansModifier = verificateurPermissions(['api.articles.creer'])
    expect(capacitesReferentiels(sansModifier).peutEditerCatalogue).toBe(false)
  })
})

describe('capacités du paramétrage et des gammes', () => {
  it('le responsable technique édite paramètres, règles, gammes et corps d’état', () => {
    expect(capacitesParametrage(peut('RESPONSABLE_TECHNIQUE'))).toEqual({
      peutConsulter: true,
      peutEditer: true,
      peutEditerRegles: true,
    })
    expect(capacitesGammes(peut('RESPONSABLE_TECHNIQUE'))).toEqual({
      peutConsulter: true,
      peutEditer: true,
      peutEditerCorpsEtat: true,
    })
  })

  it('le commercial consulte sans éditer', () => {
    expect(capacitesParametrage(peut('COMMERCIAL')).peutEditer).toBe(false)
    expect(capacitesGammes(peut('COMMERCIAL'))).toEqual({
      peutConsulter: true,
      peutEditer: false,
      peutEditerCorpsEtat: false,
    })
  })
})

describe("capacités de l'administration", () => {
  it("seul l'administrateur modifie droits, appareils, réglages et importe", () => {
    expect(capacitesAdmin(peut('ADMINISTRATEUR'))).toEqual({
      peutModifierDroits: true,
      peutRevoquerAppareil: true,
      peutRegler: true,
      peutImporter: true,
    })
    expect(Object.values(capacitesAdmin(peut('DIRECTION')))).not.toContain(true)
  })

  it('sans session, aucune action', () => {
    expect(Object.values(capacitesAdmin(verificateurPermissions([])))).not.toContain(true)
  })
})

describe('capacités du stock (F-12)', () => {
  it('le responsable technique valide sorties et écarts sans saisir (EF-STK-09, matrice 5.2)', () => {
    expect(capacitesStock(peut('RESPONSABLE_TECHNIQUE'))).toEqual({
      peutConsulter: true,
      peutSaisir: false,
      peutValider: true,
      peutDefinirSeuils: false,
      peutAnnuler: false,
      peutValiderEcarts: true,
    })
  })

  it('la direction consulte seulement', () => {
    const capacites = capacitesStock(peut('DIRECTION'))
    expect(capacites.peutConsulter).toBe(true)
    expect(estLectureSeule(capacites)).toBe(true)
  })

  it('le gestionnaire de stock a toutes les actions du stock', () => {
    expect(capacitesStock(peut('GESTIONNAIRE_STOCK'))).toEqual({
      peutConsulter: true,
      peutSaisir: true,
      peutValider: true,
      peutDefinirSeuils: true,
      peutAnnuler: true,
      peutValiderEcarts: true,
    })
  })

  it('le commercial et l’acquéreur ne voient pas le stock', () => {
    expect(capacitesStock(peut('COMMERCIAL')).peutConsulter).toBe(false)
    expect(capacitesStock(peut('ACQUEREUR')).peutConsulter).toBe(false)
  })

  it('l’administrateur gère les accès, pas le stock (matrice 5.2)', () => {
    const stock = capacitesStock(peut('ADMINISTRATEUR'))
    expect(stock.peutConsulter).toBe(false)
    expect(stock.peutSaisir).toBe(false)
    expect(stock.peutValider).toBe(false)
    expect(stock.peutValiderEcarts).toBe(false)
  })

  it('le chef de chantier valide les sorties mais pas les écarts d’inventaire (matrice 5.2)', () => {
    const stock = capacitesStock(peut('CHEF_CHANTIER'))
    expect(stock.peutValider).toBe(true)
    expect(stock.peutValiderEcarts).toBe(false)
  })
})

describe('capacités de l’avancement (F-13)', () => {
  it('le responsable technique valide les étapes et déclare un blocage', () => {
    expect(capacitesAvancement(peut('RESPONSABLE_TECHNIQUE'))).toEqual({
      peutConsulter: true,
      peutValider: true,
      peutDeclarerBlocage: true,
    })
  })

  it('la direction et le commercial consultent sans agir', () => {
    for (const role of ['DIRECTION', 'COMMERCIAL']) {
      const capacites = capacitesAvancement(peut(role))
      expect(capacites.peutConsulter).toBe(true)
      expect(estLectureSeuleAvancement(capacites)).toBe(true)
    }
  })

  it('l’administrateur et l’acquéreur n’ont pas l’avancement (matrice 5.2)', () => {
    expect(capacitesAvancement(peut('ADMINISTRATEUR')).peutConsulter).toBe(false)
    expect(capacitesAvancement(peut('ACQUEREUR')).peutConsulter).toBe(false)
  })
})
