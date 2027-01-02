"use client";

import { useActionState, useState } from "react";
import { libellesType } from "@/lib/libelles";
import type { EtatAjout } from "../actions";

const champ =
  "w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-zinc-900 outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100";
const etiquette = "mb-1 block text-sm font-medium text-zinc-700";
const facultatif = <span className="font-normal text-zinc-400">(facultatif)</span>;

const secteurs = ["artisans", "commerce", "restauration", "numérique"];

// Valeurs de départ, pour la modification d'un document existant.
export type ValeursDocument = {
  id: string;
  titre: string;
  type: string;
  client: string | null;
  secteur: string | null;
  contenu: string;
  idsTags: string[];
  aUnFichier: boolean;
};

// Formulaire commun à l'ajout et à la modification d'un document.
export function FormulaireDocument({
  tags,
  action: actionServeur,
  valeurs,
  avertissement,
}: {
  tags: { id: string; nom: string }[];
  action: (etat: EtatAjout, formData: FormData) => Promise<EtatAjout>;
  valeurs?: ValeursDocument;
  avertissement?: string;
}) {
  const [etat, action, enCours] = useActionState(actionServeur, {} as EtatAjout);
  const [mode, setMode] = useState<"texte" | "fichier">("texte");

  return (
    <form action={action} className="mt-6 space-y-5 rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
      {valeurs && <input type="hidden" name="id" value={valeurs.id} />}
      <div>
        <label htmlFor="titre" className={etiquette}>Titre</label>
        <input id="titre" name="titre" required className={champ} defaultValue={valeurs?.titre}
          placeholder="Ex. : Procédure de clôture d'une mission" />
      </div>

      <div>
        <label htmlFor="type" className={etiquette}>Type</label>
        <select id="type" name="type" required defaultValue={valeurs?.type ?? ""} className={champ}>
          <option value="" disabled>Choisir un type…</option>
          {Object.entries(libellesType).map(([valeur, libelle]) => (
            <option key={valeur} value={valeur}>{libelle}</option>
          ))}
        </select>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="client" className={etiquette}>Client {facultatif}</label>
          <input id="client" name="client" className={champ} placeholder="Ex. : Studio Pixel"
            defaultValue={valeurs?.client ?? ""} />
        </div>
        <div>
          <label htmlFor="secteur" className={etiquette}>Secteur {facultatif}</label>
          <input id="secteur" name="secteur" list="liste-secteurs" className={champ}
            defaultValue={valeurs?.secteur ?? ""}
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
                <input type="checkbox" name="tags" value={tag.id} className="accent-indigo-600"
                  defaultChecked={valeurs?.idsTags.includes(tag.id)} />
                #{tag.nom}
              </label>
            ))}
          </div>
        )}
        <input name="nouveaux_tags" className={champ} aria-label="Nouveaux tags"
          placeholder="Nouveaux tags, séparés par des virgules" />
      </fieldset>

      <div>
        <div className="mb-2 inline-grid grid-cols-2 rounded-lg bg-zinc-100 p-1 text-sm font-medium">
          {(["texte", "fichier"] as const).map((m) => (
            <button key={m} type="button" onClick={() => setMode(m)}
              className={`rounded-md px-3 py-1.5 ${mode === m ? "bg-white text-zinc-900 shadow-sm" : "text-zinc-500 hover:text-zinc-700"}`}>
              {m === "texte"
                ? valeurs ? "Modifier le texte" : "Coller le texte"
                : valeurs?.aUnFichier ? "Remplacer le fichier" : "Importer un fichier"}
            </button>
          ))}
        </div>
        {mode === "texte" ? (
          <>
            <label htmlFor="contenu" className="sr-only">Texte du document</label>
            <textarea id="contenu" name="contenu" required rows={14} className={champ}
              defaultValue={valeurs?.contenu}
              placeholder="Tapez ou collez le texte du document ici…" />
            {valeurs?.aUnFichier && (
              <p className="mt-1 text-xs text-amber-700">
                Si vous modifiez ce texte à la main, le fichier original ne sera plus à jour
                (un avertissement s&apos;affichera sur le bouton de téléchargement).
              </p>
            )}
          </>
        ) : (
          <>
            <label htmlFor="fichier" className="sr-only">Fichier PDF ou Word</label>
            <input id="fichier" name="fichier" type="file" required
              accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              className="block w-full rounded-lg border border-dashed border-zinc-300 bg-zinc-50 px-3 py-6 text-sm text-zinc-600 file:mr-3 file:rounded-md file:border-0 file:bg-indigo-600 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-white hover:file:bg-indigo-700" />
            <p className="mt-1 text-xs text-zinc-500">
              PDF ou Word (.docx), 10 Mo maximum. Le texte est lu automatiquement
              {valeurs ? " et remplace le texte actuel" : ""} ; le fichier reste téléchargeable.
            </p>
          </>
        )}
      </div>

      {avertissement ? (
        <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">{avertissement}</p>
      ) : (
        !valeurs && (
          <p className="rounded-lg bg-zinc-50 px-3 py-2 text-xs text-zinc-500">
            Le document sera publié avec le statut « Non vérifié » jusqu&apos;à ce qu&apos;un référent le vérifie.
          </p>
        )
      )}

      {etat.erreur && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {etat.erreur}
        </p>
      )}

      <button type="submit" disabled={enCours}
        className="rounded-lg bg-indigo-600 px-5 py-2.5 font-medium text-white hover:bg-indigo-700 disabled:opacity-60">
        {enCours
          ? mode === "fichier" ? "Lecture du fichier…" : "Enregistrement…"
          : valeurs ? "Enregistrer les modifications" : "Publier le document"}
      </button>
    </form>
  );
}
