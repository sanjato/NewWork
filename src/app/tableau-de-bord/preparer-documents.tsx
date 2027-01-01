"use client";

import { useActionState } from "react";
import { preparerDocuments, type EtatPreparation } from "./actions";

// Bouton visible seulement par l'administrateur.
export function PreparerDocuments() {
  const [etat, action, enCours] = useActionState<EtatPreparation>(
    preparerDocuments,
    {},
  );

  return (
    <form action={action} className="mt-6 border-t border-zinc-100 pt-6 text-left">
      <p className="text-sm font-medium text-zinc-700">Administration</p>
      <p className="mt-1 text-xs text-zinc-500">
        Découpe les documents en passages et calcule leurs vecteurs pour
        l&apos;assistant. Seuls les documents pas encore préparés sont traités.
      </p>
      <button
        type="submit"
        disabled={enCours}
        className="mt-3 rounded-lg border border-indigo-200 bg-indigo-50 px-4 py-2 text-sm font-medium text-indigo-700 hover:bg-indigo-100 disabled:opacity-60"
      >
        {enCours ? "Préparation en cours…" : "Préparer les documents pour l'assistant"}
      </button>
      {etat.message && (
        <p role="status" className="mt-3 rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700">
          {etat.message}
        </p>
      )}
      {etat.erreur && (
        <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {etat.erreur}
        </p>
      )}
    </form>
  );
}
