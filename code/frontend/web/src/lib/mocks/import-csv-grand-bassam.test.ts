/*
  La simulation de l'import CSV suit les règles du serveur
  (`socle/importation.py`) : colonnes reconnues par leur nom, fichier refusé
  en bloc sur le champ `contenu`, lignes en erreur listées une à une.
*/

import { describe, expect, it } from 'vitest'
import { DESCRIPTION_CIBLE } from '@/features/admin/config/import-csv'
import { analyserImportMock } from '@/lib/mocks/import-csv-grand-bassam'

function rapport(cible: Parameters<typeof analyserImportMock>[0], contenu: string) {
  const analyse = analyserImportMock(cible, contenu)
  if (!analyse.ok) throw new Error('analyse refusée')
  return analyse.rapport
}

describe('analyserImportMock', () => {
  it("accepte l'exemple affiché pour chaque cible", () => {
    for (const cible of ['chantiers', 'magasins', 'articles', 'stock'] as const) {
      const resultat = rapport(cible, DESCRIPTION_CIBLE[cible].exemple)
      expect(resultat.nombre_valides).toBe(1)
      expect(resultat.nombre_erreurs).toBe(0)
    }
  })

  it('reconnaît les colonnes par leur nom, dans n’importe quel ordre, séparées par des virgules', () => {
    const resultat = rapport('magasins', 'chantier,nom,code\nCH-GB,Magasin annexe,MAG-ANNEXE')
    expect(resultat.colonnes).toEqual(['code', 'nom', 'chantier'])
    expect(resultat.lignes[0]?.valeurs).toEqual(['MAG-ANNEXE', 'Magasin annexe', 'CH-GB'])
  })

  it('refuse le fichier entier pour une colonne inconnue ou une colonne obligatoire absente', () => {
    const inconnue = analyserImportMock('magasins', 'code;nom;chantier;ville\nA;B;C;D')
    const absente = analyserImportMock('articles', 'code;designation\nA;B')
    expect(inconnue.ok).toBe(false)
    expect(!inconnue.ok && inconnue.erreur.details?.contenu?.[0]).toContain('ville')
    expect(!absente.ok && absente.erreur.details?.contenu?.[0]).toContain('unite')
  })

  it('refuse un fichier vide', () => {
    const vide = analyserImportMock('articles', '  \n')
    expect(!vide.ok && vide.erreur.details?.contenu).toEqual(['Le fichier est vide.'])
  })

  it('signale une valeur obligatoire vide, un doublon et une forme incorrecte', () => {
    const resultat = rapport(
      'stock',
      [
        'magasin;article;quantite;seuil_minimal;seuil_critique',
        'GB-CENTRAL;A0001;10;;',
        'GB-CENTRAL;A0001;5;;',
        'GB-CENTRAL;A0002;-1;;',
        'GB-CENTRAL;;3;;',
        'GB-CENTRAL;A0003;3;5;',
      ].join('\n'),
    )
    expect(resultat.lignes.map((ligne) => ligne.erreur)).toEqual([
      null,
      '« GB-CENTRAL / A0001 » apparaît deux fois dans le fichier',
      '« quantite » doit être un nombre positif ou nul',
      '« article » est obligatoire',
      '« seuil_minimal » et « seuil_critique » se renseignent ensemble',
    ])
    expect(resultat.nombre_valides).toBe(1)
  })
})
