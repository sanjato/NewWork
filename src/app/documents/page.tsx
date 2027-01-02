import Form from "next/form";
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

// Lit un paramètre de l'adresse (?type=faq…) ; vide = pas de filtre.
function lire(valeur: string | string[] | undefined) {
  return (Array.isArray(valeur) ? valeur[0] : valeur)?.trim() ?? "";
}

async function ListeDocuments({
  searchParams,
}: {
  searchParams: PageProps<"/documents">["searchParams"];
}) {
  const params = await searchParams;
  const voirArchives = lire(params.archives) === "1";
  const filtres = {
    q: lire(params.q),
    type: lire(params.type),
    secteur: lire(params.secteur),
    client: lire(params.client),
    tag: lire(params.tag),
    statut: lire(params.statut),
  };
  const rechercheActive = Object.values(filtres).some(Boolean);

  // Recherche en cours, transmise au document pour que « ← Retour » y ramène.
  const recherche = new URLSearchParams(
    Object.entries({ ...filtres, archives: voirArchives ? "1" : "" }).filter(([, v]) => v),
  ).toString();
  const message =
    lire(params.ok) === "verifie"
      ? "Document vérifié."
      : lire(params.ok) === "archive"
        ? "Document archivé."
        : null;

  const supabase = await createClient();

  // Valeurs proposées dans les listes de filtres.
  const [{ data: tousTags }, { data: valeurs }] = await Promise.all([
    supabase.from("tags").select("nom").order("nom"),
    supabase.from("documents").select("client, secteur"),
  ]);
  const unique = (liste: (string | null)[]) =>
    [...new Set(liste.filter((v): v is string => Boolean(v)))].sort((a, b) =>
      a.localeCompare(b, "fr"),
    );
  const clients = unique((valeurs ?? []).map((v) => v.client));
  const secteurs = unique((valeurs ?? []).map((v) => v.secteur));

  let requete = supabase
    .from("documents")
    .select(
      "id, titre, type, statut, client, secteur, cree_le, utilisateurs(nom), documents_tags(tags(nom))",
    )
    .order("cree_le", { ascending: false });

  requete = voirArchives
    ? requete.eq("statut", "archive")
    : requete.neq("statut", "archive");

  if (filtres.q) {
    // On retire les caractères qui ont un sens spécial pour Supabase.
    const mots = filtres.q.replace(/[,()"'\\%*]/g, " ").trim();
    if (mots) requete = requete.or(`titre.ilike.%${mots}%,contenu.ilike.%${mots}%`);
  }
  if (filtres.type) requete = requete.eq("type", filtres.type);
  if (filtres.secteur) requete = requete.eq("secteur", filtres.secteur);
  if (filtres.client) requete = requete.eq("client", filtres.client);
  if (filtres.statut && !voirArchives) requete = requete.eq("statut", filtres.statut);
  if (filtres.tag) {
    // D'abord les documents qui portent ce tag, puis on ne garde qu'eux.
    const { data: liens } = await supabase
      .from("documents_tags")
      .select("id_document, tags!inner(nom)")
      .eq("tags.nom", filtres.tag);
    requete = requete.in("id", (liens ?? []).map((l) => l.id_document));
  }

  const { data, error } = await requete;

  if (error) {
    return (
      <p className="mt-8 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
        Impossible de charger les documents. Réessayez plus tard.
      </p>
    );
  }

  const documents = (data ?? []) as LigneDocument[];
  const liste = "rounded-lg border border-zinc-300 bg-white px-2 py-2 text-sm text-zinc-700";

  return (
    <>
      {/* La clé change avec les filtres : le formulaire est redessiné
          (sinon « Effacer » laisserait les anciens choix dans les menus). */}
      <Form
        key={JSON.stringify({ ...filtres, voirArchives })}
        action="/documents"
        className="mt-6 rounded-xl border border-zinc-200 bg-white p-4 shadow-sm"
      >
        {voirArchives && <input type="hidden" name="archives" value="1" />}
        <div className="flex gap-2">
          <input
            name="q"
            type="search"
            defaultValue={filtres.q}
            placeholder="Rechercher dans les titres et les textes…"
            aria-label="Rechercher"
            className="flex-1 rounded-lg border border-zinc-300 px-3 py-2 text-zinc-900 outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100"
          />
          <button
            type="submit"
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
          >
            Rechercher
          </button>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <select name="type" defaultValue={filtres.type} aria-label="Type" className={liste}>
            <option value="">Tous les types</option>
            {Object.entries(libellesType).map(([valeur, libelle]) => (
              <option key={valeur} value={valeur}>{libelle}</option>
            ))}
          </select>
          <select name="secteur" defaultValue={filtres.secteur} aria-label="Secteur" className={liste}>
            <option value="">Tous les secteurs</option>
            {secteurs.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <select name="client" defaultValue={filtres.client} aria-label="Client" className={liste}>
            <option value="">Tous les clients</option>
            {clients.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <select name="tag" defaultValue={filtres.tag} aria-label="Tag" className={liste}>
            <option value="">Tous les tags</option>
            {(tousTags ?? []).map((t) => <option key={t.nom} value={t.nom}>#{t.nom}</option>)}
          </select>
          {!voirArchives && (
            <select name="statut" defaultValue={filtres.statut} aria-label="Statut" className={liste}>
              <option value="">Tous les statuts</option>
              <option value="verifie">Vérifié</option>
              <option value="non_verifie">Non vérifié</option>
            </select>
          )}
          {rechercheActive && (
            <Link
              href={voirArchives ? "/documents?archives=1" : "/documents"}
              className="ml-auto text-sm text-zinc-500 underline hover:text-zinc-700"
            >
              Effacer
            </Link>
          )}
        </div>
      </Form>

      {message && (
        <p role="status" className="mt-4 rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700">
          ✓ {message}
        </p>
      )}

      {rechercheActive && (
        <p className="mt-4 text-sm text-zinc-600">
          {documents.length === 0
            ? "Aucun document trouvé."
            : `${documents.length} document${documents.length > 1 ? "s" : ""} trouvé${documents.length > 1 ? "s" : ""}`}
        </p>
      )}

      {voirArchives && (
        <p className="mt-6 text-sm text-zinc-500">
          Documents archivés : ils ne sont plus à jour et l&apos;assistant ne les utilise pas.
        </p>
      )}

      {documents.length === 0 ? (
        !rechercheActive && (
          <p className="mt-8 text-zinc-500">Aucun document pour le moment.</p>
        )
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
                  href={`/documents/${doc.id}${recherche ? `?retour=${encodeURIComponent(recherche)}` : ""}`}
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
