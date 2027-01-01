import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { EnTete } from "@/components/en-tete";
import { createClient } from "@/lib/supabase/server";
import {
  couleursStatut,
  formaterDate,
  libellesStatut,
  libellesType,
} from "@/lib/libelles";

export default function PageDocument({ params }: PageProps<"/documents/[id]">) {
  return (
    <>
      <EnTete />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
        <Link href="/documents" className="text-sm text-zinc-500 hover:text-zinc-700">
          ← Retour aux documents
        </Link>
        <Suspense fallback={<p className="mt-8 text-zinc-500">Chargement…</p>}>
          <Document params={params} />
        </Suspense>
      </main>
    </>
  );
}

function enListe<T>(valeur: T | T[] | null | undefined): T[] {
  if (!valeur) return [];
  return Array.isArray(valeur) ? valeur : [valeur];
}

async function Document({ params }: { params: PageProps<"/documents/[id]">["params"] }) {
  const { id } = await params;

  // Un identifiant mal formé ferait échouer la requête : on affiche « introuvable ».
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const supabase = await createClient();
  const { data: doc } = await supabase
    .from("documents")
    .select(
      "titre, contenu, type, statut, client, secteur, cree_le, utilisateurs(nom), documents_tags(tags(nom))",
    )
    .eq("id", id)
    .maybeSingle();

  if (!doc) notFound();

  const auteur = enListe(doc.utilisateurs as { nom: string } | { nom: string }[] | null)[0]?.nom;
  const tags = (doc.documents_tags as { tags: { nom: string } | { nom: string }[] | null }[])
    .flatMap((lien) => enListe(lien.tags).map((t) => t.nom));

  return (
    <article className="mt-4 rounded-2xl border border-zinc-200 bg-white p-8 shadow-sm">
      <div className="flex items-center gap-2 text-sm">
        <span className="font-medium text-indigo-600">
          {libellesType[doc.type] ?? doc.type}
        </span>
        <span
          className={`rounded-full px-2 py-0.5 text-xs font-medium ring-1 ${couleursStatut[doc.statut] ?? ""}`}
        >
          {libellesStatut[doc.statut] ?? doc.statut}
        </span>
      </div>

      <h1 className="mt-3 text-2xl font-semibold text-zinc-900">{doc.titre}</h1>

      <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
        {doc.client && (
          <>
            <dt className="text-zinc-400">Client</dt>
            <dd className="text-zinc-700">{doc.client}</dd>
          </>
        )}
        {doc.secteur && (
          <>
            <dt className="text-zinc-400">Secteur</dt>
            <dd className="text-zinc-700">{doc.secteur}</dd>
          </>
        )}
        <dt className="text-zinc-400">Auteur</dt>
        <dd className="text-zinc-700">{auteur ?? "Inconnu"}</dd>
        <dt className="text-zinc-400">Date</dt>
        <dd className="text-zinc-700">{formaterDate(doc.cree_le)}</dd>
      </dl>

      {tags.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-1.5">
          {tags.map((tag) => (
            <span key={tag} className="rounded-md bg-zinc-100 px-2 py-0.5 text-xs text-zinc-600">
              #{tag}
            </span>
          ))}
        </div>
      )}

      {doc.statut === "non_verifie" && (
        <p className="mt-6 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Ce document n&apos;a pas encore été vérifié par un référent.
        </p>
      )}
      {doc.statut === "archive" && (
        <p className="mt-6 rounded-lg bg-zinc-100 px-4 py-3 text-sm text-zinc-600">
          Ce document est archivé : il n&apos;est plus à jour.
        </p>
      )}

      <div className="mt-6 whitespace-pre-line border-t border-zinc-100 pt-6 leading-7 text-zinc-800">
        {doc.contenu}
      </div>
    </article>
  );
}
