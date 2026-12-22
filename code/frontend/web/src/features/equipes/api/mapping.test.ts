import { describe, expect, it } from 'vitest'
import { mapperEquipe, mapperFiche, mapperMembre } from '@/features/equipes/api/equipes'

describe('conversion des données Équipes', () => {
  it('lit une équipe et une appartenance du serveur', () => {
    expect(
      mapperEquipe({ id_equipe: 'E', code: 'GO-A', libelle: 'GO', actif: true, nombre_membres: 3 }),
    ).toEqual({ id: 'E', code: 'GO-A', libelle: 'GO', actif: true, nombreMembres: 3 })
    const membre = mapperMembre({
      utilisateur_id_utilisateur: 'U',
      equipe_id_equipe: 'E',
      nom_utilisateur: 'Adama Koné',
      fonction: null,
      est_chef_equipe: true,
      date_debut: '2026-09-10',
      date_fin: null,
      en_cours: true,
    })
    expect(membre.fonction).toBe('')
    expect(membre.enCours).toBe(true)
    expect(membre.estChefEquipe).toBe(true)
  })

  it('lit une fiche de route par logement avec ses étapes', () => {
    const fiche = mapperFiche({
      id_fiche: 'F',
      type_cycle: 'LOGEMENT',
      date_debut: '2026-12-22',
      date_fin: null,
      statut: 'OUVERTE',
      date_cloture: null,
      utilisateur_id_utilisateur: 'U',
      nom_technicien: 'Adama Koné',
      lignes: [
        {
          id_ligne: 'L',
          ordre: 1,
          reportee: false,
          motif_report: null,
          etape: {
            id_etape: 'ET',
            id_logement: 'LG',
            numero_logement: 'A01',
            libelle_etape: 'Fondations',
            code_corps_etat: 'GO',
            libelle_corps_etat: 'Gros œuvre',
            couleur_corps_etat: '#000',
            ordre: 1,
            statut: 'A_FAIRE',
            date_prevue: null,
            date_fin_declaree: null,
            date_validation: null,
            poids_effectif: '10.00',
            controle_requis: false,
            en_retard: false,
            id_auteur_declaration: null,
            nom_auteur_declaration: null,
          },
        },
      ],
    })
    expect(fiche.typeCycle).toBe('logement')
    expect(fiche.statut).toBe('ouverte')
    expect(fiche.lignes[0]?.etape.statut).toBe('a_faire')
  })
})
