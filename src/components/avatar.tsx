// Rond de profil : la photo si elle existe, sinon l'initiale du nom.
export function Avatar({ nom, photo, taille = 32 }: { nom: string; photo?: string | null; taille?: number }) {
  const initiale = nom.trim().charAt(0).toUpperCase() || "?";
  const style = { width: taille, height: taille, fontSize: taille * 0.42 };
  if (photo) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- petite image déjà à la bonne taille
      <img src={photo} alt="" style={style} className="shrink-0 rounded-full object-cover" />
    );
  }
  return (
    <span
      aria-hidden="true"
      style={style}
      className="flex shrink-0 items-center justify-center rounded-full bg-indigo-600 font-semibold text-white"
    >
      {initiale}
    </span>
  );
}
