import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

// Rafraîchit la session Supabase (cookies de connexion) à chaque requête.
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
          Object.entries(headers).forEach(([key, value]) =>
            response.headers.set(key, value),
          );
        },
      },
    },
  );

  // Ne rien mettre entre createServerClient et getClaims() : cela peut
  // provoquer des déconnexions aléatoires difficiles à comprendre.
  const { data } = await supabase.auth.getClaims();
  const connecte = Boolean(data?.claims);
  const chemin = request.nextUrl.pathname;

  // Pages réservées aux personnes connectées.
  const pagePrivee = [
    "/tableau-de-bord",
    "/documents",
    "/assistant",
    "/mon-compte",
    "/nouveau-mot-de-passe",
  ].some((debut) =>
    chemin.startsWith(debut),
  );

  // Pas connecté : une page privée renvoie vers la page de connexion.
  // Déjà connecté : la page de connexion renvoie vers le tableau de bord.
  const destination =
    !connecte && pagePrivee
      ? "/connexion"
      : connecte && chemin.startsWith("/connexion")
        ? "/tableau-de-bord"
        : null;

  if (destination) {
    const redirection = NextResponse.redirect(new URL(destination, request.url));
    // Garder les cookies de session rafraîchis juste au-dessus.
    response.cookies.getAll().forEach((cookie) => redirection.cookies.set(cookie));
    return redirection;
  }

  return response;
}
