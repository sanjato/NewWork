"use client";

import { useActionState } from "react";
import { definirNouveauMotDePasse, type EtatFormulaire } from "../connexion/actions";
import { ChampMotDePasse } from "@/components/champ-mot-de-passe";

// On arrive ici après avoir cliqué sur le lien « mot de passe oublié » reçu par e-mail.
export default function PageNouveauMotDePasse() {
  const [etat, action, enCours] = useActionState(definirNouveauMotDePasse, {} as EtatFormulaire);
  const champ =
    "w-full rounded-lg border border-zinc-300 px-3 py-2 text-zinc-900 outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100";

  return (
    <main className="flex flex-1 items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-semibold tracking-tight text-zinc-900">
            Nexa<span className="text-indigo-600">Mind</span>
          </h1>
          <p className="mt-2 text-sm text-zinc-500">Choisissez un nouveau mot de passe</p>
        </div>
        <form action={action} className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
          <div>
            <label htmlFor="nouveau" className="mb-1 block text-sm font-medium text-zinc-700">Nouveau mot de passe</label>
            <ChampMotDePasse id="nouveau" name="nouveau" required minLength={8} autoComplete="new-password" className={champ} />
          </div>
          <div>
            <label htmlFor="confirmation" className="mb-1 block text-sm font-medium text-zinc-700">Confirmer</label>
            <ChampMotDePasse id="confirmation" name="confirmation" required minLength={8} autoComplete="new-password" className={champ} />
            <p className="mt-1 text-xs text-zinc-500">8 caractères minimum</p>
          </div>
          <button type="submit" disabled={enCours}
            className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 font-medium text-white hover:bg-indigo-700 disabled:opacity-60">
            {enCours ? "Enregistrement…" : "Enregistrer le mot de passe"}
          </button>
          {etat.erreur && (
            <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{etat.erreur}</p>
          )}
        </form>
      </div>
    </main>
  );
}
