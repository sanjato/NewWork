import { EnTete } from "@/components/en-tete";
import { FormulaireQuestion } from "./formulaire-question";

// Nouvelle conversation avec l'assistant.
export default function PageAssistant() {
  return (
    <>
      <EnTete />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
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
    </>
  );
}
