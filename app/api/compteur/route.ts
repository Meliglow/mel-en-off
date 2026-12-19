// Compteur du défi « 200 inscrits en 30 jours » (20/12/2026 → 18/01/2027).
// Le chiffre affiché est le VRAI nombre de contacts de la liste du site
// créés depuis le début du défi. Jamais de chiffre inventé : si le compte
// email ne répond pas, on renvoie null et la page n'affiche pas de nombre.
import { NextResponse } from "next/server";
import { LISTE_BREVO_NEWSLETTER } from "@/config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DEFI = {
  objectif: 200,
  // Jour 1 = 20/12/2026, heure de Paris (UTC+1 en hiver).
  debut: "2026-12-19T23:00:00.000Z",
  // Fin du jour 30 = 18/01/2027 à minuit, heure de Paris.
  fin: "2027-01-18T23:00:00.000Z",
};

// Petit cache en mémoire : le compte email n'est pas interrogé à chaque visite.
const DUREE_CACHE = 60 * 1000;
let cache: { inscrits: number; a: number } | null = null;

async function compter(cle: string): Promise<number> {
  const url = new URL("https://api.brevo.com/v3/contacts");
  url.searchParams.set("listIds", String(LISTE_BREVO_NEWSLETTER));
  url.searchParams.set("createdSince", DEFI.debut);
  url.searchParams.set("limit", "1");
  const reponse = await fetch(url, {
    headers: { accept: "application/json", "api-key": cle },
    cache: "no-store",
  });
  if (!reponse.ok) throw new Error(`Brevo ${reponse.status}`);
  const data = (await reponse.json()) as { count?: number };
  if (typeof data.count !== "number") throw new Error("Réponse sans total");
  return data.count;
}

export async function GET() {
  const base = { objectif: DEFI.objectif, debut: DEFI.debut, fin: DEFI.fin };
  const maintenant = Date.now();
  // Avant le jour 1, le compteur est à zéro, par définition.
  if (maintenant < Date.parse(DEFI.debut)) return repondre({ ...base, inscrits: 0 });
  if (cache && maintenant - cache.a < DUREE_CACHE) return repondre({ ...base, inscrits: cache.inscrits });
  const cle = process.env.BREVO_API_KEY;
  if (!cle) return repondre({ ...base, inscrits: cache?.inscrits ?? null });
  try {
    const inscrits = await compter(cle);
    cache = { inscrits, a: maintenant };
    return repondre({ ...base, inscrits });
  } catch (erreur) {
    console.error("Compteur du défi indisponible :", erreur);
    return repondre({ ...base, inscrits: cache?.inscrits ?? null });
  }
}

function repondre(corps: Record<string, unknown>) {
  return NextResponse.json(corps, { headers: { "cache-control": "public, max-age=30" } });
}
