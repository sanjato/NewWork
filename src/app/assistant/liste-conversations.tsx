import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

// « Aujourd'hui », « Hier » ou la date (ex. « 28 décembre »).
export function dateCourte(date: string) {
  const jour = new Date(date);
  const aujourdhui = new Date();
  const hier = new Date();
  hier.setDate(aujourdhui.getDate() - 1);
  const memeJour = (a: Date, b: Date) => a.toDateString() === b.toDateString();

  if (memeJour(jour, aujourdhui)) return "Aujourd'hui";
  if (memeJour(jour, hier)) return "Hier";
  return jour.toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "long",
    ...(jour.getFullYear() !== aujourdhui.getFullYear() && { year: "numeric" }),
  });
}

// Colonne « Mes conversations ». Les règles d'accès de la base
// ne renvoient que les conversations de la personne connectée.
export async function ListeConversations({ idActif }: { idActif?: Promise<string | undefined> }) {
  const actif = await idActif;
  const supabase = await createClient();
  const { data: conversations } = await supabase
    .from("conversations")
    .select("id, titre, cree_le")
    .order("cree_le", { ascending: false })
    .limit(50);

  return (
    <nav aria-label="Mes conversations">
      <Link
        href="/assistant"
        className="block rounded-lg bg-indigo-600 px-3 py-2 text-center text-sm font-medium text-white hover:bg-indigo-700"
      >
        + Nouvelle conversation
      </Link>
      <p className="mt-5 px-2 text-xs font-medium uppercase tracking-wide text-zinc-400">
        Mes conversations
      </p>
      {!conversations?.length ? (
        <p className="mt-2 px-2 text-sm text-zinc-500">Aucune conversation pour le moment.</p>
      ) : (
        <ul className="mt-2 max-h-60 space-y-0.5 overflow-y-auto md:max-h-[calc(100vh-14rem)]">
          {conversations.map((c) => (
            <li key={c.id}>
              <Link
                href={`/assistant/${c.id}`}
                aria-current={c.id === actif ? "page" : undefined}
                className={`block rounded-lg px-2 py-2 text-sm ${
                  c.id === actif
                    ? "bg-indigo-50 text-indigo-900"
                    : "text-zinc-700 hover:bg-zinc-100"
                }`}
              >
                <span className="line-clamp-2">{c.titre}</span>
                <span className="mt-0.5 block text-xs text-zinc-400">{dateCourte(c.cree_le)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </nav>
  );
}
