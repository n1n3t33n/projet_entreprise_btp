/*
  Réglages propres au site de démonstration hébergé, fixés à la construction.

  VITE_DEMO_HEBERGEE=true (site de démonstration seulement) :
  - la visite guidée s'ouvre à chaque connexion, pour que chaque personne qui
    essaie un compte la découvre (sinon : à la première connexion du compte
    sur ce navigateur, puis sur demande depuis le bouton d'aide) ;
  - le site garde le serveur gratuit éveillé tant qu'un onglet est ouvert
    (voir `lib/api/maintien-eveil`), pour qu'aucun écran n'attende son réveil
    pendant une séance.

  Absent ou différent de « true » (usage normal, tests) : rien ne change.
*/

export const DEMO_HEBERGEE = import.meta.env.VITE_DEMO_HEBERGEE === 'true'
