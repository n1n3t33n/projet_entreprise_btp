/*
  Identifiant unique d'une saisie, généré par le poste.

  Le serveur reconnaît un mouvement à son `uuid` : renvoyer la même saisie
  après une coupure rend le mouvement déjà enregistré au lieu d'en créer un
  second (idempotence). Le formulaire garde donc le même identifiant jusqu'à
  l'accusé du serveur, et n'en tire un nouveau qu'après un succès.

  `crypto.randomUUID` n'existe que dans un contexte sûr (https, localhost) ;
  ailleurs (poste ouvert par une adresse http du réseau local), on compose un
  UUID v4 à partir de `crypto.getRandomValues`, disponible partout.
*/

const OCTETS_UUID = 16

export function nouvelUuid(): string {
  if (typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  const octets = crypto.getRandomValues(new Uint8Array(OCTETS_UUID))
  // Version 4 (aléatoire) et variante RFC 4122, imposées par la norme.
  octets[6] = ((octets[6] ?? 0) & 0x0f) | 0x40
  octets[8] = ((octets[8] ?? 0) & 0x3f) | 0x80
  const hexa = Array.from(octets, (octet) => octet.toString(16).padStart(2, '0')).join('')
  return `${hexa.slice(0, 8)}-${hexa.slice(8, 12)}-${hexa.slice(12, 16)}-${hexa.slice(16, 20)}-${hexa.slice(20)}`
}
