// Filtres anti-spam partagés par les formulaires publics (contact pro, inscription).
// Aucun service tiers : uniquement des règles simples, vérifiées côté serveur.

/** Délai minimal entre l'affichage du formulaire et l'envoi. Un humain met plus longtemps. */
export const DELAI_MIN_MS = 3000;

// Messageries gratuites : leur domaine ne prouve pas l'identité d'un établissement.
const MESSAGERIES = new Set([
  "gmail.com", "googlemail.com", "outlook.com", "outlook.fr", "hotmail.com", "hotmail.fr", "live.com", "live.fr",
  "msn.com", "yahoo.com", "yahoo.fr", "icloud.com", "me.com", "orange.fr", "wanadoo.fr", "free.fr", "sfr.fr",
  "laposte.net", "proton.me", "protonmail.com", "gmx.fr", "gmx.com", "aol.com",
]);

// Extensions très utilisées par les envois automatiques et quasi absentes des vrais
// établissements qui écrivent au site.
const EXTENSIONS_SUSPECTES = /\.(my\.id|online|xyz|top|click|icu|buzz|cfd|sbs|monster|rest|quest|shop|site|live|cyou|lol)$/i;

// Repère http(s)://…, www.… et les noms de domaine nus (exemple.online/chemin).
const LIEN = /\b(?:https?:\/\/|www\.)[^\s<>"']+|\b[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9-]{1,63})*\.[a-z]{2,24}\/[^\s<>"']*/gi;

/** Nettoie un champ d'une ligne : caractères de contrôle retirés, longueur bornée. */
export function ligne(valeur: unknown, max: number): string {
  return typeof valeur === "string" ? valeur.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, max) : "";
}

/** Nettoie un texte libre : retours à la ligne gardés, autres caractères de contrôle retirés. */
export function texte(valeur: unknown, max: number): string {
  return typeof valeur === "string"
    ? valeur.replace(/\r/g, "").replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, " ").trim().slice(0, max)
    : "";
}

function hote(lien: string): string {
  try {
    return new URL(/^https?:\/\//i.test(lien) ? lien : `https://${lien}`).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return "";
  }
}

/** Domaine d'une adresse email, en minuscules. */
export function domaineEmail(email: string): string {
  return (email.split("@")[1] || "").toLowerCase();
}

/** Vrai si l'adresse utilise une extension réservée aux envois automatiques. */
export function emailSuspect(email: string): boolean {
  return EXTENSIONS_SUSPECTES.test(domaineEmail(email));
}

/**
 * Un lien n'est accepté que s'il pointe vers le site de l'établissement qui écrit,
 * c'est-à-dire le même domaine que son adresse email professionnelle. Un seul lien maximum.
 * Renvoie un message d'erreur à afficher, ou une chaîne vide si tout va bien.
 */
export function controlerLiens(champs: string[], email: string): string {
  const liens = champs.flatMap((c) => c.match(LIEN) || []);
  if (liens.length === 0) return "";
  const domaine = domaineEmail(email);
  const professionnel = domaine && !MESSAGERIES.has(domaine);
  const autorises = liens.every((l) => {
    const h = hote(l);
    return professionnel && (h === domaine || h.endsWith(`.${domaine}`));
  });
  if (liens.length > 1 || !autorises) {
    return "Pour des raisons de sécurité, les liens ne sont pas acceptés dans ce formulaire. Indiquez simplement le nom de votre établissement : je le retrouverai.";
  }
  return "";
}

/** Vrai si l'envoi arrive trop vite après l'affichage (ou sans la mesure, donc pas depuis le site). */
export function envoiTropRapide(dureeMs: unknown): boolean {
  const d = Number(dureeMs);
  return !Number.isFinite(d) || d < DELAI_MIN_MS;
}
