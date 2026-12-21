/*
  Inventaire de démonstration du magasin pilote (EF-STK-08), mutable le temps
  de la session : un comptage terminé sur le terrain, dont les écarts
  attendent la validation du responsable technique ou du gestionnaire de
  stock (matrice 5.2). Les quantités théoriques viennent du stock simulé.

  Simplifications assumées : la seconde validation au-delà de la règle
  ECART_INVENTAIRE (RG-S9) et le contrôle « compteur ≠ valideur » (RG-D11)
  restent au serveur ; ici, accepter valide la ligne, refuser la renvoie au
  comptage.
*/

import type { InventaireDto, LigneInventaireDto } from '@/features/stock/api/dto'
import { construireLignesStock, MAGASIN_PILOTE } from '@/lib/mocks/donnees-grand-bassam'

const ID_INVENTAIRE = 'INV-GB-2026-12'
/** Écarts comptés, en unités de l'article, pour les premières lignes du stock. */
const ECARTS_COMPTES = [-4, 0, 3, -1, 0, -12]

function construireLignes(): LigneInventaireDto[] {
  return construireLignesStock()
    .slice(0, ECARTS_COMPTES.length)
    .map((ligne, index) => {
      const theorique = Number(ligne.stock.quantite)
      const compte = Math.max(0, theorique + (ECARTS_COMPTES[index] ?? 0))
      return {
        id_ligne: `${ID_INVENTAIRE}-L${index + 1}`,
        article_id_article: ligne.article.id_article,
        code_article: ligne.article.code,
        designation: ligne.article.designation,
        code_unite: ligne.article.unite_base.code_unite,
        quantite_theorique: theorique.toFixed(3),
        quantite_comptee: compte.toFixed(3),
        ecart: (compte - theorique).toFixed(3),
        statut: 'COMPTEE',
        uuid_ajustement: null,
      }
    })
}

let inventaire: InventaireDto | null = null

/** L'inventaire de la session, construit au premier appel. */
function inventaireCourant(): InventaireDto {
  if (inventaire === null) {
    const lignes = construireLignes()
    inventaire = {
      id_inventaire: ID_INVENTAIRE,
      date_debut: '2026-12-19T07:30:00.000Z',
      date_fin: null,
      statut: 'A_VALIDER',
      magasin_id_magasin: MAGASIN_PILOTE.id_magasin,
      libelle_magasin: MAGASIN_PILOTE.libelle,
      nombre_lignes: lignes.length,
      nombre_comptees: lignes.length,
      lignes,
    }
  }
  return inventaire
}

/** Liste sans les lignes, comme `GET /inventaires`. */
export function listerInventairesMock(): InventaireDto[] {
  return [{ ...inventaireCourant(), lignes: undefined }]
}

export function lireInventaireMock(idInventaire: string): InventaireDto | null {
  const courant = inventaireCourant()
  return courant.id_inventaire === idInventaire ? courant : null
}

/** Décision sur une ligne comptée : renvoie l'inventaire mis à jour, ou `null` si introuvable. */
export function deciderLigneMock(
  idInventaire: string,
  idLigne: string,
  decision: string,
): InventaireDto | null {
  const courant = lireInventaireMock(idInventaire)
  const ligne = courant?.lignes?.find((candidate) => candidate.id_ligne === idLigne)
  if (!courant || !ligne || ligne.statut !== 'COMPTEE') {
    return null
  }
  const accepte = decision === 'ACCEPTE'
  const lignes = (courant.lignes ?? []).map((candidate) =>
    candidate.id_ligne !== idLigne
      ? candidate
      : accepte
        ? { ...candidate, statut: 'VALIDEE' as const, uuid_ajustement: `AJU-${idLigne}` }
        : { ...candidate, statut: 'A_COMPTER' as const, quantite_comptee: null, ecart: null },
  )
  const toutesValidees = lignes.every((candidate) => candidate.statut === 'VALIDEE')
  inventaire = {
    ...courant,
    lignes,
    nombre_comptees: lignes.filter((candidate) => candidate.statut !== 'A_COMPTER').length,
    statut: toutesValidees ? 'VALIDE' : accepte ? courant.statut : 'EN_COURS',
    date_fin: toutesValidees ? new Date().toISOString() : null,
  }
  return inventaire
}
