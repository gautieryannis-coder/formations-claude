/* Réglages du portail des formations Créa Digital. C'est le SEUL fichier à toucher pour les adresses.
   Le contenu (formations, blocs, phrases, vidéos) est dans donnees/formations.json.

   medias      : où sont rangés les médias de TOUTES les formations (vidéos, affiches, sous-titres).
                 Par défaut le dossier medias/ du portail lui-même. Si les médias sont dans un autre dépôt
                 GitHub Pages du même compte, mettre son adresse complète avec la barre finale, par exemple
                 "https://<compte>.github.io/<depot-des-medias>/" (même origine : les sous-titres se chargent).
   mediasLocal : la même chose quand le portail est ouvert sur l'ordinateur (localhost), pour tester. */
window.CREA_CONFIG = {
  version: "20261217d",
  medias: "medias/",
  mediasLocal: "medias/"
};
