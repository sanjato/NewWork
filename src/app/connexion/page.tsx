"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { creerCompte, seConnecter, type EtatFormulaire } from "./actions";
import { ChampMotDePasse } from "@/components/champ-mot-de-passe";

const etatVide: EtatFormulaire = {};

const champ =
  "w-full rounded-lg border border-zinc-300 px-3 py-2 text-zinc-900 outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100";
const etiquette = "mb-1 block text-sm font-medium text-zinc-700";
const bouton =
  "w-full rounded-lg bg-indigo-600 px-4 py-2.5 font-medium text-white hover:bg-indigo-700 disabled:opacity-60";

export default function PageConnexion() {
  const [onglet, setOnglet] = useState<"connexion" | "inscription">("connexion");
  const [etatConnexion, actionConnexion, connexionEnCours] = useActionState(
    seConnecter,
    etatVide,
  );
  const [etatInscription, actionInscription, inscriptionEnCours] =
    useActionState(creerCompte, etatVide);

  const etat = onglet === "connexion" ? etatConnexion : etatInscription;

  return (
    <main className="flex flex-1 items-center justify-center bg-zinc-50 px-4 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-semibold tracking-tight text-zinc-900">
            Nexa<span className="text-indigo-600">Mind</span>
          </h1>
          <p className="mt-2 text-sm text-zinc-500">
            La mémoire de NexaWorks, avec un assistant IA
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
          <div className="mb-6 grid grid-cols-2 rounded-lg bg-zinc-100 p-1 text-sm font-medium">
            {(["connexion", "inscription"] as const).map((o) => (
              <button
                key={o}
                type="button"
                onClick={() => setOnglet(o)}
                className={`rounded-md py-2 ${
                  onglet === o
                    ? "bg-white text-zinc-900 shadow-sm"
                    : "text-zinc-500 hover:text-zinc-700"
                }`}
              >
                {o === "connexion" ? "Se connecter" : "Créer un compte"}
              </button>
            ))}
          </div>

          {onglet === "connexion" ? (
            <form action={actionConnexion} className="space-y-4">
              <div>
                <label htmlFor="email" className={etiquette}>
                  E-mail
                </label>
                <input id="email" name="email" type="email" required
                  autoComplete="email" placeholder="prenom.nom@nexaworks.fr"
                  className={champ} />
              </div>
              <div>
                <label htmlFor="mot_de_passe" className={etiquette}>
                  Mot de passe
                </label>
                <ChampMotDePasse id="mot_de_passe" name="mot_de_passe"
                  required autoComplete="current-password" className={champ} />
                <Link href="/mot-de-passe-oublie"
                  className="mt-1 inline-block text-xs text-indigo-600 hover:underline">
                  Mot de passe oublié ?
                </Link>
              </div>
              <button type="submit" disabled={connexionEnCours} className={bouton}>
                {connexionEnCours ? "Connexion…" : "Se connecter"}
              </button>
            </form>
          ) : (
            <form action={actionInscription} className="space-y-4">
              <div>
                <label htmlFor="nom" className={etiquette}>
                  Nom complet
                </label>
                <input id="nom" name="nom" type="text" required
                  autoComplete="name" placeholder="Prénom Nom" className={champ} />
              </div>
              <div>
                <label htmlFor="email-inscription" className={etiquette}>
                  E-mail professionnel
                </label>
                <input id="email-inscription" name="email" type="email" required
                  autoComplete="email" placeholder="prenom.nom@nexaworks.fr"
                  className={champ} />
              </div>
              <div>
                <label htmlFor="mdp-inscription" className={etiquette}>
                  Mot de passe
                </label>
                <ChampMotDePasse id="mdp-inscription" name="mot_de_passe"
                  required minLength={8} autoComplete="new-password"
                  className={champ} />
                <p className="mt-1 text-xs text-zinc-500">8 caractères minimum</p>
              </div>
              <button type="submit" disabled={inscriptionEnCours} className={bouton}>
                {inscriptionEnCours ? "Création…" : "Créer mon compte"}
              </button>
            </form>
          )}

          {etat.erreur && (
            <p role="alert" className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
              {etat.erreur}
            </p>
          )}
          {etat.info && (
            <p role="status" className="mt-4 rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700">
              {etat.info}
            </p>
          )}
        </div>

        <p className="mt-6 text-center text-xs text-zinc-400">
          Réservé aux employés de NexaWorks
        </p>
      </div>
    </main>
  );
}
