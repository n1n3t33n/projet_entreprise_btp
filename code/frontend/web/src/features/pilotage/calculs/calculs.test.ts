/*
  Tests des calculs du tableau de bord : partitions sans doublon, cumul dans
  le temps et rangement des logements dans le diagramme de Venn.
*/

import { describe, expect, it } from 'vitest'
import type { AvancementAgrege, EvenementJournal } from '@/features/pilotage/types'
import {
  repartitionEtapes,
  repartitionStatuts,
  repartitionStock,
  sommeComptesEtapes,
  totalParts,
} from './repartitions'
import { cumulParJour, mesuresAvancement } from './series'
import { aDuDeclareNonValide, calculerVenn } from './venn'
import { logementsASuivre, rangEtapeCourante } from './priorites'

describe('logementsASuivre', () => {
  it('classe blocages, puis retards, puis écart à contrôler, et écarte les logements sains', () => {
    const suivis = logementsASuivre([
      agregat({ libelleCible: 'SAIN' }),
      agregat({ libelleCible: 'ECART', pourcentageDeclare: 40, pourcentageValide: 20 }),
      agregat({ libelleCible: 'RETARD', nombreEnRetard: 3 }),
      agregat({ libelleCible: 'BLOQUE', nombreBloquees: 1 }),
      agregat({ libelleCible: 'BLOQUE_RETARD', nombreBloquees: 1, nombreEnRetard: 2 }),
    ])
    expect(suivis.map((logement) => logement.libelleCible)).toEqual([
      'BLOQUE_RETARD',
      'BLOQUE',
      'RETARD',
      'ECART',
    ])
  })

  it('respecte le nombre demandé', () => {
    const logements = [1, 2, 3].map((rang) =>
      agregat({ libelleCible: `L${rang}`, nombreEnRetard: rang }),
    )
    expect(logementsASuivre(logements, 2)).toHaveLength(2)
  })
})

describe('rangEtapeCourante', () => {
  it('désigne la première étape non validée', () => {
    expect(rangEtapeCourante(['validee', 'validee', 'en_cours', 'a_faire'])).toBe(2)
  })

  it('renvoie -1 quand tout est validé', () => {
    expect(rangEtapeCourante(['validee', 'validee'])).toBe(-1)
  })
})

function agregat(partiel: Partial<AvancementAgrege>): AvancementAgrege {
  return {
    portee: 'logement',
    idCible: 'id',
    libelleCible: 'A01',
    libelleSecondaire: null,
    couleur: null,
    pourcentageDeclare: 0,
    pourcentageValide: 0,
    nombreEtapes: 0,
    nombreValidees: 0,
    nombreBloquees: 0,
    nombreEnRetard: 0,
    dateCalcul: '2026-12-01T08:00:00Z',
    ...partiel,
  }
}

let compteur = 0
function evenement(statutApres: EvenementJournal['statutApres'], jour: string): EvenementJournal {
  compteur += 1
  return {
    uuid: `evt-${compteur}`,
    idEtape: 'e',
    libelleEtape: 'Étape',
    idLogement: 'l',
    numeroLogement: 'A01',
    libelleZone: 'Zone A',
    codeCorpsEtat: 'GO',
    libelleCorpsEtat: 'Gros œuvre',
    statutAvant: null,
    statutApres,
    horodatageAppareil: `${jour}T10:00:00`,
    horodatageServeur: `${jour}T10:00:00`,
    idAuteur: 'u',
    nomAuteur: 'Auteur',
    estDelegation: false,
    codeMotifBlocage: null,
    libelleMotifBlocage: null,
    commentaire: null,
  }
}

describe('repartitionEtapes', () => {
  const chantier = agregat({ nombreEtapes: 120, nombreValidees: 55, nombreBloquees: 4 })

  it('découpe les étapes sans doublon et retrouve le total', () => {
    const parts = repartitionEtapes(chantier, 11)
    expect(parts).toEqual([
      { cle: 'validees', valeur: 55 },
      { cle: 'aControler', valeur: 11 },
      { cle: 'bloquees', valeur: 4 },
      { cle: 'restantes', valeur: 50 },
    ])
    expect(totalParts(parts)).toBe(120)
  })

  it("omet « à contrôler » quand le rôle n'y a pas accès", () => {
    const parts = repartitionEtapes(chantier, null)
    expect(parts.map((part) => part.cle)).toEqual(['validees', 'bloquees', 'restantes'])
    expect(totalParts(parts)).toBe(120)
  })

  it('ne produit jamais de part négative', () => {
    const parts = repartitionEtapes(agregat({ nombreEtapes: 3, nombreValidees: 3 }), 2)
    expect(parts.every((part) => part.valeur >= 0)).toBe(true)
  })
})

describe('repartitionStock', () => {
  it('compte les négatifs une seule fois, hors du critique', () => {
    const parts = repartitionStock({
      nombreArticles: 20,
      nombreCritique: 5,
      nombreVigilance: 3,
      nombreNegatif: 2,
    })
    expect(parts).toEqual([
      { cle: 'negatif', valeur: 2 },
      { cle: 'critique', valeur: 3 },
      { cle: 'vigilance', valeur: 3 },
      { cle: 'confortable', valeur: 12 },
    ])
    expect(totalParts(parts)).toBe(20)
  })
})

describe('cumulParJour', () => {
  it('cumule déclarations et validations par jour, dans l’ordre', () => {
    const points = cumulParJour([
      evenement('validee', '2026-11-03'),
      evenement('terminee_declaree', '2026-11-01'),
      evenement('en_cours', '2026-11-01'),
      evenement('terminee_declaree', '2026-11-03'),
      evenement('validee', '2026-11-03'),
    ])
    expect(points).toEqual([
      { jour: '2026-11-01', declarees: 1, validees: 0 },
      { jour: '2026-11-03', declarees: 2, validees: 2 },
    ])
  })

  it('renvoie une série vide sans événement utile', () => {
    expect(cumulParJour([evenement('bloquee', '2026-11-01')])).toEqual([])
  })
})

describe('mesuresAvancement', () => {
  it('arrondit les pourcentages et garde l’ordre du serveur', () => {
    const mesures = mesuresAvancement([
      agregat({
        idCible: 'b',
        libelleCible: 'Plomberie',
        pourcentageValide: 40.4,
        pourcentageDeclare: 51.6,
      }),
      agregat({
        idCible: 'a',
        libelleCible: 'Gros œuvre',
        pourcentageValide: 90,
        pourcentageDeclare: 95,
      }),
    ])
    expect(mesures).toEqual([
      { id: 'b', libelle: 'Plomberie', valide: 40, declare: 52 },
      { id: 'a', libelle: 'Gros œuvre', valide: 90, declare: 95 },
    ])
  })
})

describe('calculerVenn', () => {
  it('range chaque logement dans une seule région', () => {
    const venn = calculerVenn([
      agregat({ libelleCible: 'A01', nombreEnRetard: 1 }),
      agregat({ libelleCible: 'A02', nombreEnRetard: 2, nombreBloquees: 1 }),
      agregat({
        libelleCible: 'A03',
        nombreEnRetard: 1,
        nombreBloquees: 1,
        pourcentageDeclare: 60,
        pourcentageValide: 50,
      }),
      agregat({ libelleCible: 'A04' }),
    ])

    expect(venn.tailles).toEqual({ enRetard: 3, bloques: 2, aControler: 1 })
    expect(venn.sansProbleme).toBe(1)
    expect(venn.regions).toHaveLength(7)

    const region = (cles: string[]) =>
      venn.regions.find(
        (candidate) =>
          candidate.ensembles.length === cles.length &&
          cles.every((cle) => (candidate.ensembles as string[]).includes(cle)),
      )?.logements
    expect(region(['enRetard'])).toEqual(['A01'])
    expect(region(['enRetard', 'bloques'])).toEqual(['A02'])
    expect(region(['enRetard', 'bloques', 'aControler'])).toEqual(['A03'])
    expect(region(['bloques'])).toEqual([])
  })
})

describe('repartitionStatuts', () => {
  it('compte chaque étape une fois, à faire et en cours groupées', () => {
    const parts = repartitionStatuts([
      'validee',
      'validee',
      'terminee_declaree',
      'bloquee',
      'en_cours',
      'a_faire',
    ])
    expect(parts).toEqual([
      { cle: 'validees', valeur: 2 },
      { cle: 'aControler', valeur: 1 },
      { cle: 'bloquees', valeur: 1 },
      { cle: 'restantes', valeur: 2 },
    ])
  })
})

describe('sommeComptesEtapes', () => {
  it('additionne les étapes des logements', () => {
    expect(
      sommeComptesEtapes([
        { nombreEtapes: 10, nombreValidees: 4, nombreBloquees: 1 },
        { nombreEtapes: 10, nombreValidees: 2, nombreBloquees: 0 },
      ]),
    ).toEqual({ nombreEtapes: 20, nombreValidees: 6, nombreBloquees: 1 })
  })

  it('renvoie des zéros pour une liste vide', () => {
    expect(sommeComptesEtapes([])).toEqual({
      nombreEtapes: 0,
      nombreValidees: 0,
      nombreBloquees: 0,
    })
  })
})

describe('aDuDeclareNonValide', () => {
  it('ignore un écart de bruit flottant', () => {
    expect(
      aDuDeclareNonValide(agregat({ pourcentageDeclare: 40.000000000001, pourcentageValide: 40 })),
    ).toBe(false)
  })

  it('retient un écart réel', () => {
    expect(aDuDeclareNonValide(agregat({ pourcentageDeclare: 41, pourcentageValide: 40 }))).toBe(
      true,
    )
  })
})
