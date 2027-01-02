import Link from "next/link";
import { Suspense } from "react";
import { EnTete } from "@/components/en-tete";
import { createClient } from "@/lib/supabase/server";
import { FormulaireDocument } from "./formulaire";
import { ajouterDocument } from "../actions";

export default function PageNouveauDocument() {
  return (
    <>
      <EnTete />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
        <Link href="/documents" className="text-sm text-zinc-500 hover:text-zinc-700">
          ← Retour aux documents
        </Link>
        <h1 className="mt-4 text-2xl font-semibold text-zinc-900">Ajouter un document</h1>
        <Suspense fallback={<p className="mt-8 text-zinc-500">Chargement…</p>}>
          <ChargerFormulaire />
        </Suspense>
      </main>
    </>
  );
}

// Les tags existants viennent de la base (personne connectée).
async function ChargerFormulaire() {
  const supabase = await createClient();
  const { data: tags } = await supabase.from("tags").select("id, nom").order("nom");
  return <FormulaireDocument tags={tags ?? []} action={ajouterDocument} />;
}
