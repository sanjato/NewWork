import type { SupabaseClient } from "@supabase/supabase-js";

export const TAILLE_MAX_PHOTO = 2 * 1024 * 1024; // 2 Mo
export const typesPhoto: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

// Adresse publique de la photo à partir de son chemin dans le stockage.
export function adressePhoto(supabase: SupabaseClient, chemin?: string | null) {
  if (!chemin) return null;
  return supabase.storage.from("avatars").getPublicUrl(chemin).data.publicUrl;
}
