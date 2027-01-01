"use client";

import { useActionState } from "react";
import { libellesType } from "@/lib/libelles";
import { ajouterDocument, type EtatAjout } from "../actions";

const champ =
  "w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-zinc-900 outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100";
const etiquette = "mb-1 block text-sm font-medium text-zinc-700";
const facultatif = <span className="font-normal text-zinc-400">(facultatif)</span>;

const secteurs = ["artisans", "commerce", "restauration", "numérique"];

export function FormulaireDocument({ tags }: { tags: { id: string; nom: string }[] }) {
  const [etat, action, enCours] = useActionState(ajouterDocument, {} as EtatAjout);

  return (
    <form action={action} className="mt-6 space-y-5 rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
      <div>
        <label htmlFor="titre" className={etiquette}>Titre</label>
        <input id="titre" name="titre" required className={champ}
          placeholder="Ex. : Procédure de clôture d'une mission" />
      </div>

      <div>
        <label htmlFor="type" className={etiquette}>Type</label>
        <select id="type" name="type" required defaultValue="" className={champ}>
          <option value="" disabled>Choisir un type…</option>
          {Object.entries(libellesType).map(([valeur, libelle]) => (
            <option key={valeur} value={valeur}>{libelle}</option>
          ))}
        </select>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="client" className={etiquette}>Client {facultatif}</label>
          <input id="client" name="client" className={champ} placeholder="Ex. : Studio Pixel" />
        </div>
        <div>
          <label htmlFor="secteur" className={etiquette}>Secteur {facultatif}</label>
          <input id="secteur" name="secteur" list="liste-secteurs" className={champ}
            placeholder="Ex. : artisans" />
          <datalist id="liste-secteurs">
            {secteurs.map((s) => <option key={s} value={s} />)}
          </datalist>
        </div>
      </div>

      <fieldset>
        <legend className={etiquette}>Tags {facultatif}</legend>
        {tags.length > 0 && (
          <div className="mb-3 flex flex-wrap gap-2">
            {tags.map((tag) => (
              <label key={tag.id}
                className="flex cursor-pointer items-center gap-1.5 rounded-md border border-zinc-200 px-2.5 py-1 text-sm text-zinc-700 has-[:checked]:border-indigo-300 has-[:checked]:bg-indigo-50">
                <input type="checkbox" name="tags" value={tag.id} className="accent-indigo-600" />
                #{tag.nom}
              </label>
            ))}
          </div>
        )}
        <input name="nouveaux_tags" className={champ} aria-label="Nouveaux tags"
          placeholder="Nouveaux tags, séparés par des virgules" />
      </fieldset>

      <div>
        <label htmlFor="contenu" className={etiquette}>Texte du document</label>
        <textarea id="contenu" name="contenu" required rows={14} className={champ}
          placeholder="Tapez ou collez le texte du document ici…" />
      </div>

      <p className="rounded-lg bg-zinc-50 px-3 py-2 text-xs text-zinc-500">
        Le document sera publié avec le statut « Non vérifié » jusqu&apos;à ce qu&apos;un référent le vérifie.
      </p>

      {etat.erreur && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {etat.erreur}
        </p>
      )}

      <button type="submit" disabled={enCours}
        className="rounded-lg bg-indigo-600 px-5 py-2.5 font-medium text-white hover:bg-indigo-700 disabled:opacity-60">
        {enCours ? "Enregistrement…" : "Publier le document"}
      </button>
    </form>
  );
}
