"use client";

import Link from "next/link";
import { useActionState } from "react";
import { demanderReinitialisation, type EtatFormulaire } from "../connexion/actions";

// Page publique : on y demande un lien pour choisir un nouveau mot de passe.
export default function PageMotDePasseOublie() {
  const [etat, action, enCours] = useActionState(demanderReinitialisation, {} as EtatFormulaire);

  return (
    <main className="flex flex-1 items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-semibold tracking-tight text-zinc-900">
            Nexa<span className="text-indigo-600">Mind</span>
          </h1>
          <p className="mt-2 text-sm text-zinc-500">Mot de passe oublié</p>
        </div>
        <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
          {etat.info ? (
            <p role="status" className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700">
              {etat.info}
            </p>
          ) : (
            <form action={action} className="space-y-4">
              <p className="text-sm text-zinc-600">
                Indiquez votre adresse e-mail : vous recevrez un lien pour choisir un
                nouveau mot de passe.
              </p>
              <div>
                <label htmlFor="email" className="mb-1 block text-sm font-medium text-zinc-700">
                  E-mail
                </label>
                <input id="email" name="email" type="email" required autoComplete="email"
                  placeholder="prenom.nom@nexaworks.fr"
                  className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-zinc-900 outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100" />
              </div>
              <button type="submit" disabled={enCours}
                className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 font-medium text-white hover:bg-indigo-700 disabled:opacity-60">
                {enCours ? "Envoi…" : "Recevoir le lien"}
              </button>
              {etat.erreur && (
                <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{etat.erreur}</p>
              )}
            </form>
          )}
        </div>
        <p className="mt-6 text-center text-sm">
          <Link href="/connexion" className="text-zinc-500 hover:text-zinc-700">← Retour à la connexion</Link>
        </p>
      </div>
    </main>
  );
}
