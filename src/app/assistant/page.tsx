import { Suspense } from "react";
import { EnTete } from "@/components/en-tete";
import { FormulaireQuestion } from "./formulaire-question";
import { ListeConversations } from "./liste-conversations";

// Nouvelle conversation avec l'assistant.
export default function PageAssistant() {
  return (
    <>
      <EnTete />
      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-8 md:flex-row">
        <aside className="md:w-64 md:shrink-0">
          <Suspense fallback={null}>
            <ListeConversations />
          </Suspense>
        </aside>
        <main className="min-w-0 max-w-3xl flex-1">
          <div className="mt-8 text-center">
            <h1 className="text-2xl font-semibold text-zinc-900">
              Posez votre question à l&apos;assistant
            </h1>
            <p className="mx-auto mt-2 max-w-lg text-sm text-zinc-500">
              Il répond uniquement à partir des documents de NexaWorks et cite
              toujours ses sources. S&apos;il ne trouve pas, il vous le dit.
            </p>
          </div>
          <FormulaireQuestion />
        </main>
      </div>
    </>
  );
}
