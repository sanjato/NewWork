// Lecture du texte des fichiers importés (PDF et Word), sur le serveur.
// Rien n'est envoyé à un service extérieur pour cette étape.
import { extractText, getDocumentProxy } from "unpdf";
import mammoth from "mammoth";

export const TAILLE_MAX_FICHIER = 10 * 1024 * 1024; // 10 Mo

export const typesAcceptes = {
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
} as const;

export type Extension = keyof typeof typesAcceptes;

export function extensionDe(nom: string): Extension | null {
  const ext = nom.toLowerCase().split(".").pop();
  return ext === "pdf" || ext === "docx" ? ext : null;
}

// Renvoie le texte du fichier, avec des paragraphes séparés par une ligne vide.
export async function extraireTexte(fichier: File, extension: Extension): Promise<string> {
  const octets = new Uint8Array(await fichier.arrayBuffer());
  let texte: string;

  if (extension === "pdf") {
    const pdf = await getDocumentProxy(octets);
    const { text } = await extractText(pdf, { mergePages: true });
    texte = text;
  } else {
    const { value } = await mammoth.extractRawText({ buffer: Buffer.from(octets) });
    texte = value;
  }

  return texte
    .replace(/\r\n?/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
