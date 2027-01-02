import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { EnTete } from "@/components/en-tete";
import { createClient } from "@/lib/supabase/server";
import { changerStatut } from "../actions";
import {
  couleursStatut,
  formaterDate,
  libellesStatut,
  libellesType,
} from "@/lib/libelles";

export default function PageDocument({ params, searchParams }: PageProps<"/documents/[id]">) {
  return (
    <>
      <EnTete />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
        <Suspense fallback={<p className="mt-8 text-zinc-500">Chargement…</p>}>
          <Document params={params} searchParams={searchParams} />
        </Suspense>
      </main>
    </>
  );
}

function enListe<T>(valeur: T | T[] | null | undefined): T[] {
  if (!valeur) return [];
  return Array.isArray(valeur) ? valeur : [valeur];
}

// La liste d'où l'on vient (?retour=…), pour le lien « ← Retour ».
function lienRetour(retour: string) {
  const criteres = new URLSearchParams(retour);
  const cles = [...criteres.keys()];
  const libelle =
    cles.length === 1 && criteres.get("statut") === "non_verifie"
      ? "Retour aux documents à vérifier"
      : cles.length > 0
        ? "Retour aux résultats"
        : "Retour aux documents";
  return { href: cles.length ? `/documents?${criteres}` : "/documents", libelle };
}

async function Document({
  params,
  searchParams,
}: {
  params: PageProps<"/documents/[id]">["params"];
  searchParams: PageProps<"/documents/[id]">["searchParams"];
}) {
  const { id } = await params;
  const brut = (await searchParams).retour;
  const retour = (Array.isArray(brut) ? brut[0] : brut) ?? "";
  const lien = lienRetour(retour);

  // Un identifiant mal formé ferait échouer la requête : on affiche « introuvable ».
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const supabase = await createClient();
  const { data: doc } = await supabase
    .from("documents")
    .select(
      "titre, contenu, type, statut, client, secteur, cree_le, fichier_url, texte_modifie, id_utilisateur, utilisateurs(nom), documents_tags(tags(nom))",
    )
    .eq("id", id)
    .maybeSingle();

  if (!doc) notFound();

  const { data: session } = await supabase.auth.getClaims();
  const { data: profil } = session?.claims
    ? await supabase.from("utilisateurs").select("role").eq("id", session.claims.sub).single()
    : { data: null };
  const estAdmin = profil?.role === "admin";
  const peutModifier = estAdmin || doc.id_utilisateur === session?.claims?.sub;

  const auteur = enListe(doc.utilisateurs as { nom: string } | { nom: string }[] | null)[0]?.nom;
  const tags = (doc.documents_tags as { tags: { nom: string } | { nom: string }[] | null }[])
    .flatMap((lien) => enListe(lien.tags).map((t) => t.nom));

  return (
    <>
    <Link href={lien.href} className="text-sm text-zinc-500 hover:text-zinc-700">
      ← {lien.libelle}
    </Link>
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

      <div className="mt-3 flex items-start justify-between gap-4">
        <h1 className="text-2xl font-semibold text-zinc-900">{doc.titre}</h1>
        {peutModifier && (
          <Link
            href={`/documents/${id}/modifier`}
            className="shrink-0 rounded-lg border border-zinc-300 px-3 py-1.5 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
          >
            Modifier
          </Link>
        )}
      </div>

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

      {doc.fichier_url && (
        <a
          href={`/documents/${id}/fichier`}
          className="mt-5 inline-flex items-center gap-2 rounded-lg border border-zinc-300 px-3 py-1.5 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
        >
          ↓ Télécharger le fichier original ({doc.fichier_url.split(".").pop()?.toUpperCase()})
        </a>
      )}
      {doc.fichier_url && doc.texte_modifie && (
        <p className="mt-2 text-sm text-amber-700">
          ⚠ Ce fichier est l&apos;ancienne version : le texte a été modifié depuis.
        </p>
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

      {estAdmin && <Administration id={id} statut={doc.statut} retour={retour} />}

      <div className="mt-6 whitespace-pre-line border-t border-zinc-100 pt-6 leading-7 text-zinc-800">
        {doc.contenu}
      </div>
    </article>
    </>
  );
}

// Boutons de l'administrateur, selon le statut actuel du document.
function Administration({ id, statut, retour }: { id: string; statut: string; retour: string }) {
  const actions: { statut: string; libelle: string; principal?: boolean }[] =
    statut === "non_verifie"
      ? [
          { statut: "verifie", libelle: "✓ Marquer comme vérifié", principal: true },
          { statut: "archive", libelle: "Archiver" },
        ]
      : statut === "verifie"
        ? [
            { statut: "non_verifie", libelle: "Repasser en non vérifié" },
            { statut: "archive", libelle: "Archiver" },
          ]
        : [{ statut: "non_verifie", libelle: "Désarchiver", principal: true }];

  return (
    <div className="mt-6 rounded-lg border border-indigo-100 bg-indigo-50/50 px-4 py-3">
      <p className="text-sm font-medium text-zinc-700">Administration</p>
      <p className="mt-0.5 text-xs text-zinc-500">
        {statut === "archive"
          ? "Désarchivé, le document repasse en « Non vérifié »."
          : "Un document archivé n'est plus utilisé par l'assistant."}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {actions.map((a) => (
          <form key={a.statut} action={changerStatut}>
            <input type="hidden" name="id" value={id} />
            <input type="hidden" name="statut" value={a.statut} />
            <input type="hidden" name="retour" value={retour} />
            <button
              type="submit"
              className={
                a.principal
                  ? "rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-indigo-700"
                  : "rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
              }
            >
              {a.libelle}
            </button>
          </form>
        ))}
      </div>
    </div>
  );
}
