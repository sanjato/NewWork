import { createServerClient } from "@supabase/ssr";
import { io } from "next/cache";
import { cookies } from "next/headers";

// Client Supabase pour le serveur (Server Components, Server Functions, Route Handlers).
// Créer un nouveau client à chaque requête : ne pas le stocker dans une variable globale.
export async function createClient() {
  const cookieStore = await cookies();
  // Supabase lit l'heure (validité de la connexion) : on dit à Next.js
  // de ne pas préparer ce qui suit à l'avance, mais à chaque visite.
  await io();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // Appelé depuis un Server Component, qui ne peut pas écrire de cookies.
            // Sans risque : le proxy (src/proxy.ts) rafraîchit la session.
          }
        },
      },
    },
  );
}
