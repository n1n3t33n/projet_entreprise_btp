import { describe, expect, it } from 'vitest'
import {
  candidatsDisponibles,
  codeEquipeValide,
  dateFinRetrait,
  etapesAffectables,
  jourLocal,
  membresEnCours,
} from '@/features/equipes/calculs/equipes'
import type { LigneEtape } from '@/features/avancement/types/vues'
import type { StatutEtape } from '@/features/avancement/types/enums'
import type { MembreEquipe } from '@/features/equipes/types/domaine'

function membre(id: string, enCours: boolean): MembreEquipe {
  return {
    idUtilisateur: id,
    idEquipe: 'EQ-1',
    nom: id,
    fonction: '',
    estChefEquipe: false,
    dateDebut: '2026-09-01',
    dateFin: enCours ? null : '2026-10-01',
    enCours,
  }
}

function etape(id: string, statut: StatutEtape): LigneEtape {
  return {
    idEtape: id,
    idLogement: 'L1',
    numeroLogement: 'A01',
    libelleEtape: id,
    codeCorpsEtat: 'GO',
    libelleCorpsEtat: 'Gros œuvre',
    couleurCorpsEtat: '#000',
    ordre: 1,
    statut,
    datePrevue: null,
    dateFinDeclaree: null,
    dateValidation: null,
    poidsEffectif: 10,
    controleRequis: false,
    enRetard: false,
    idAuteurDeclaration: null,
    nomAuteurDeclaration: null,
  }
}

describe('règles de l’écran Équipes', () => {
  it('accepte un code de terrain et refuse les espaces ou accents', () => {
    expect(codeEquipeValide('GO-A')).toBe(true)
    expect(codeEquipeValide('so_b2')).toBe(true)
    expect(codeEquipeValide('GO A')).toBe(false)
    expect(codeEquipeValide('équipe')).toBe(false)
    expect(codeEquipeValide('')).toBe(false)
  })

  it('ne propose à l’ajout que les personnes absentes de l’équipe', () => {
    const membres = [membre('A', true), membre('B', false)]
    const candidats = ['A', 'B', 'C'].map((id) => ({ idUtilisateur: id, nom: id, fonction: '' }))
    expect(candidatsDisponibles(candidats, membres).map((c) => c.idUtilisateur)).toEqual(['B', 'C'])
    expect(membresEnCours(membres).map((m) => m.idUtilisateur)).toEqual(['A'])
  })

  it('n’affecte plus une étape déclarée ou validée', () => {
    const etapes = [
      etape('1', 'a_faire'),
      etape('2', 'en_cours'),
      etape('3', 'bloquee'),
      etape('4', 'terminee_declaree'),
      etape('5', 'validee'),
    ]
    expect(etapesAffectables(etapes).map((e) => e.idEtape)).toEqual(['1', '2', '3'])
  })

  it('retire dès aujourd’hui, sauf arrivée du jour même', () => {
    expect(dateFinRetrait('2026-09-01', '2026-12-22')).toBe('2026-12-21')
    expect(dateFinRetrait('2026-12-22', '2026-12-22')).toBe('2026-12-22')
    expect(dateFinRetrait('2026-12-01', '2027-01-01')).toBe('2026-12-31')
  })

  it('donne la date du jour au fuseau du poste', () => {
    expect(jourLocal(new Date(2026, 0, 5, 23, 30))).toBe('2026-01-05')
  })
})
