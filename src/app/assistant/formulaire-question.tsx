"use client";

import { useActionState, useRef } from "react";
import { poserQuestion, type EtatQuestion } from "./actions";

// Zone de saisie de la question, en bas de la conversation.
export function FormulaireQuestion({ idConversation }: { idConversation?: string }) {
  const [etat, action, enCours] = useActionState(poserQuestion, {} as EtatQuestion);
  const formulaire = useRef<HTMLFormElement>(null);

  return (
    <form ref={formulaire} action={action} className="mt-6">
      {idConversation && (
        <input type="hidden" name="id_conversation" value={idConversation} />
      )}
      {enCours && (
        <p className="mb-3 animate-pulse text-sm text-zinc-500">
          L&apos;assistant cherche dans les documents…
        </p>
      )}
      <div className="flex items-end gap-2 rounded-2xl border border-zinc-300 bg-white p-2 shadow-sm focus-within:border-indigo-600 focus-within:ring-2 focus-within:ring-indigo-100">
        <textarea
          name="question"
          required
          rows={2}
          disabled={enCours}
          placeholder={
            idConversation
              ? "Posez une autre question…"
              : "Ex. : Comment me faire rembourser un trajet chez un client ?"
          }
          aria-label="Votre question"
          className="flex-1 resize-none bg-transparent px-2 py-1 text-zinc-900 outline-none disabled:opacity-60"
          onKeyDown={(e) => {
            // Entrée envoie, Maj+Entrée va à la ligne.
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              formulaire.current?.requestSubmit();
            }
          }}
        />
        <button
          type="submit"
          disabled={enCours}
          className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
        >
          {enCours ? "…" : "Envoyer"}
        </button>
      </div>
      {etat.erreur && (
        <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {etat.erreur}
        </p>
      )}
    </form>
  );
}
