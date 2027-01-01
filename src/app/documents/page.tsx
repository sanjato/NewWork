import Link from "next/link";
import { Suspense } from "react";
import { EnTete } from "@/components/en-tete";
import { createClient } from "@/lib/supabase/server";
import {
  couleursStatut,
  formaterDate,
  libellesStatut,
  libellesType,
} from "@/lib/libelles";

export default function PageDocuments({ searchParams }: PageProps<"/documents">) {
  return (
    <>
      <EnTete />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold text-zinc-900">Documents</h1>
            <p className="mt-1 text-sm text-zinc-500">
              La mémoire de NexaWorks : procédures, FAQ, comptes rendus, fiches…
            </p>
          </div>
          <Link
            href="/documents/nouveau"
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
          >
            + Ajouter un document
          </Link>
        </div>
        <Suspense fallback={<p className="mt-8 text-zinc-500">Chargement…</p>}>
          <ListeDocuments searchParams={searchParams} />
        </Suspense>
      </main>
    </>
  );
}

// Supabase renvoie l'auteur et les tags liés : on les remet à plat.
type LigneDocument = {
  id: string;
  titre: string;
  type: string;
  statut: string;
  client: string | null;
  secteur: string | null;
  cree_le: string;
  utilisateurs: { nom: string } | { nom: string }[] | null;
  documents_tags: { tags: { nom: string } | { nom: string }[] | null }[];
};

function enListe<T>(valeur: T | T[] | null | undefined): T[] {
  if (!valeur) return [];
  return Array.isArray(valeur) ? valeur : [valeur];
}

async function ListeDocuments({
  searchParams,
}: {
  searchParams: PageProps<"/documents">["searchParams"];
}) {
  const { archives } = await searchParams;
  const voirArchives = archives === "1";

  const supabase = await createClient();
  let requete = supabase
    .from("documents")
    .select(
      "id, titre, type, statut, client, secteur, cree_le, utilisateurs(nom), documents_tags(tags(nom))",
    )
    .order("cree_le", { ascending: false });

  requete = voirArchives
    ? requete.eq("statut", "archive")
    : requete.neq("statut", "archive");

  const { data, error } = await requete;

  if (error) {
    return (
      <p className="mt-8 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
        Impossible de charger les documents. Réessayez plus tard.
      </p>
    );
  }

  const documents = (data ?? []) as LigneDocument[];

  return (
    <>
      {voirArchives && (
        <p className="mt-6 text-sm text-zinc-500">
          Documents archivés : ils ne sont plus à jour et l&apos;assistant ne les utilise pas.
        </p>
      )}

      {documents.length === 0 ? (
        <p className="mt-8 text-zinc-500">Aucun document pour le moment.</p>
      ) : (
        <ul className="mt-6 grid gap-4 sm:grid-cols-2">
          {documents.map((doc) => {
            const auteur = enListe(doc.utilisateurs)[0]?.nom;
            const tags = doc.documents_tags.flatMap((lien) =>
              enListe(lien.tags).map((t) => t.nom),
            );
            return (
              <li key={doc.id}>
                <Link
                  href={`/documents/${doc.id}`}
                  className="flex h-full flex-col rounded-xl border border-zinc-200 bg-white p-5 shadow-sm transition hover:border-indigo-300 hover:shadow"
                >
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-medium text-indigo-600">
                      {libellesType[doc.type] ?? doc.type}
                    </span>
                    <span
                      className={`ml-auto rounded-full px-2 py-0.5 font-medium ring-1 ${couleursStatut[doc.statut] ?? ""}`}
                    >
                      {libellesStatut[doc.statut] ?? doc.statut}
                    </span>
                  </div>
                  <h2 className="mt-2 font-semibold text-zinc-900">{doc.titre}</h2>
                  {(doc.client || doc.secteur) && (
                    <p className="mt-1 text-sm text-zinc-600">
                      {[doc.client, doc.secteur].filter(Boolean).join(" · ")}
                    </p>
                  )}
                  {tags.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-md bg-zinc-100 px-2 py-0.5 text-xs text-zinc-600"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  )}
                  <p className="mt-auto pt-4 text-xs text-zinc-400">
                    {auteur ? `${auteur} · ` : ""}
                    {formaterDate(doc.cree_le)}
                  </p>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      <p className="mt-8 text-center text-sm">
        <Link
          href={voirArchives ? "/documents" : "/documents?archives=1"}
          className="text-zinc-500 underline hover:text-zinc-700"
        >
          {voirArchives ? "← Revenir aux documents" : "Voir les archivés"}
        </Link>
      </p>
    </>
  );
}
