// Traduit les valeurs stockées dans la base en mots lisibles.

export const libellesType: Record<string, string> = {
  procedure: "Procédure",
  compte_rendu: "Compte rendu",
  faq: "FAQ",
  fiche_client: "Fiche client",
  fiche_projet: "Fiche projet",
  modele: "Modèle",
};

export const libellesStatut: Record<string, string> = {
  verifie: "Vérifié",
  non_verifie: "Non vérifié",
  archive: "Archivé",
};

// Couleur de la pastille de statut (classes Tailwind).
export const couleursStatut: Record<string, string> = {
  verifie: "bg-green-50 text-green-700 ring-green-200",
  non_verifie: "bg-amber-50 text-amber-700 ring-amber-200",
  archive: "bg-zinc-100 text-zinc-500 ring-zinc-200",
};

export function formaterDate(date: string) {
  return new Date(date).toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}
