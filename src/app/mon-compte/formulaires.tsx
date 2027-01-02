"use client";

import { useActionState, useRef, useState } from "react";
import { Avatar } from "@/components/avatar";
import { TAILLE_MAX_PHOTO } from "@/lib/photo";
import { changerMotDePasse, changerPhoto, modifierNom, retirerPhoto, type EtatCompte } from "./actions";
import { ChampMotDePasse } from "@/components/champ-mot-de-passe";

const champ =
  "w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-zinc-900 outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100";
const etiquette = "mb-1 block text-sm font-medium text-zinc-700";
const bouton =
  "rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60";

function Message({ etat }: { etat: EtatCompte }) {
  if (etat.erreur) {
    return <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{etat.erreur}</p>;
  }
  if (etat.info) {
    return <p role="status" className="mt-3 rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700">✓ {etat.info}</p>;
  }
  return null;
}

export function FormulaireNom({ nom }: { nom: string }) {
  const [etat, action, enCours] = useActionState(modifierNom, {} as EtatCompte);
  return (
    <form action={action}>
      <label htmlFor="nom" className={etiquette}>Nom</label>
      <div className="flex gap-2">
        <input id="nom" name="nom" required defaultValue={nom} autoComplete="name" className={champ} />
        <button type="submit" disabled={enCours} className={bouton}>
          {enCours ? "…" : "Enregistrer"}
        </button>
      </div>
      <Message etat={etat} />
    </form>
  );
}

export function FormulaireMotDePasse() {
  const [etat, action, enCours] = useActionState(changerMotDePasse, {} as EtatCompte);
  return (
    <form action={action} className="space-y-3">
      <div>
        <label htmlFor="ancien" className={etiquette}>Mot de passe actuel</label>
        <ChampMotDePasse id="ancien" name="ancien" required autoComplete="current-password" className={champ} />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="nouveau" className={etiquette}>Nouveau mot de passe</label>
          <ChampMotDePasse id="nouveau" name="nouveau" required minLength={8} autoComplete="new-password" className={champ} />
        </div>
        <div>
          <label htmlFor="confirmation" className={etiquette}>Confirmer le nouveau</label>
          <ChampMotDePasse id="confirmation" name="confirmation" required minLength={8} autoComplete="new-password" className={champ} />
        </div>
      </div>
      <p className="text-xs text-zinc-500">8 caractères minimum.</p>
      <button type="submit" disabled={enCours} className={bouton}>
        {enCours ? "Changement…" : "Changer le mot de passe"}
      </button>
      <Message etat={etat} />
    </form>
  );
}

// Photo de profil : choisir une image l'envoie tout de suite.
export function FormulairePhoto({ nom, photo }: { nom: string; photo: string | null }) {
  const [etat, envoyer, envoiEnCours] = useActionState(changerPhoto, {} as EtatCompte);
  const [etatRetrait, retirer, retraitEnCours] = useActionState(retirerPhoto, {} as EtatCompte);
  const [erreurLocale, setErreurLocale] = useState<string>();
  const formulaire = useRef<HTMLFormElement>(null);
  const enCours = envoiEnCours || retraitEnCours;

  return (
    <div className="flex items-center gap-4">
      <Avatar nom={nom} photo={photo} taille={72} />
      <div>
        <div className="flex flex-wrap gap-2">
          <form ref={formulaire} action={envoyer}>
            <label className={`${bouton} inline-block cursor-pointer ${enCours ? "pointer-events-none opacity-60" : ""}`}>
              {envoiEnCours ? "Envoi…" : photo ? "Changer ma photo" : "Ajouter une photo"}
              <input
                type="file"
                name="photo"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                onChange={(e) => {
                  const fichier = e.target.files?.[0];
                  if (!fichier) return;
                  if (fichier.size > TAILLE_MAX_PHOTO) {
                    setErreurLocale("Image trop lourde (2 Mo maximum).");
                    e.target.value = "";
                    return;
                  }
                  setErreurLocale(undefined);
                  formulaire.current?.requestSubmit();
                }}
              />
            </label>
          </form>
          {photo && (
            <form action={retirer}>
              <button
                type="submit"
                disabled={enCours}
                className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-60"
              >
                {retraitEnCours ? "…" : "Retirer"}
              </button>
            </form>
          )}
        </div>
        <p className="mt-2 text-xs text-zinc-500">JPG, PNG ou WebP · 2 Mo maximum.</p>
        <Message etat={erreurLocale ? { erreur: erreurLocale } : etatRetrait.info || etatRetrait.erreur ? etatRetrait : etat} />
      </div>
    </div>
  );
}
