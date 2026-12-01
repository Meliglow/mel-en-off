import { NextResponse } from "next/server";
import { EMAIL_CONTACT_PRO } from "@/config";
import { safeOrigin, rateLimit, limitedBody } from "@/lib/booking-security";
import { controlerLiens, emailSuspect, envoiTropRapide, ligne, texte } from "@/lib/anti-spam";

// Le formulaire professionnel de /collaborations.
// Il envoie un email et n'ecrit JAMAIS dans Brevo Contacts : un hotel qui nous
// ecrit ne doit pas atterrir dans la liste des lectrices.
//
// Protections, toutes cote serveur :
// - origine : seul melnourdi.fr peut envoyer (pas de robot qui poste directement) ;
// - limite de frequence par visiteur (IP reelle lue derriere Cloudflare) et globale ;
// - champ piege + delai minimal de remplissage : les robots sont ignores en silence ;
// - liens refuses, sauf un lien vers le site de l'etablissement (meme domaine que son email) ;
// - longueurs bornees, caracteres de controle retires.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const TYPES_DE_LIEU = ["Hôtel", "Spa", "Restaurant", "Office de tourisme", "Autre"];

export async function POST(requete: Request) {
  if (!safeOrigin(requete)) return echec("Origine refusée.", 403);
  if (!rateLimit(requete, "contact-pro:", 6) || !rateLimit(requete, "contact-pro-global", 40, 60 * 60 * 1000)) {
    return echec("Vous avez déjà envoyé plusieurs messages. Réessayez dans un quart d'heure.", 429);
  }

  let corps: any;
  try {
    corps = await limitedBody(requete);
  } catch {
    return echec("Requête illisible.", 400);
  }
  if (!corps || typeof corps !== "object") return echec("Requête illisible.", 400);

  // Piege a robots et envoi trop rapide : on repond comme si tout allait bien, sans rien envoyer.
  if (ligne(corps.site_web, 200) !== "" || envoiTropRapide(corps.duree_ms)) {
    return NextResponse.json({ ok: true });
  }

  const nom = ligne(corps.nom, 80);
  const email = ligne(corps.email, 254).toLowerCase();
  const etablissement = ligne(corps.etablissement, 120);
  const ville = ligne(corps.ville, 80);
  const type = TYPES_DE_LIEU.includes(ligne(corps.type_de_lieu, 40)) ? ligne(corps.type_de_lieu, 40) : "";
  const periode = ligne(corps.periode, 120);
  const recherche = texte(corps.recherche, 2000);

  if (!nom || !etablissement) {
    return echec("Merci d'indiquer votre nom et celui de votre établissement.", 400);
  }
  if (!EMAIL.test(email)) {
    return echec("Cette adresse email ne semble pas valide.", 400);
  }
  if (corps.consentement !== true) {
    return echec("Merci de cocher la case avant d'envoyer.", 400);
  }
  const lienRefuse = controlerLiens([nom, etablissement, ville, periode, recherche], email);
  if (lienRefuse) return echec(lienRefuse, 400);

  const cle = process.env.BREVO_API_KEY;

  if (!cle) {
    console.error("BREVO_API_KEY absente : envoi impossible.");
    return echec("L'envoi est momentanément indisponible.", 503);
  }

  const lignes = [
    `Nom : ${nom}`,
    `Établissement : ${etablissement}`,
    `Ville : ${ville || "non précisée"}`,
    `Type de lieu : ${type || "non précisé"}`,
    `Email : ${email}`,
    `Période envisagée : ${periode || "non précisée"}`,
    "",
    "Ce qu'ils cherchent :",
    recherche || "(rien de précisé)",
  ];
  // Une adresse a extension typique des envois automatiques n'est pas bloquee
  // (un vrai lieu peut en avoir une), mais l'objet le signale.
  const prefixe = emailSuspect(email) ? "[À vérifier] " : "";

  try {
    const reponse = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        accept: "application/json",
        "content-type": "application/json",
        "api-key": cle,
      },
      body: JSON.stringify({
        sender: { name: "Site melnourdi.fr", email: "contact@melnourdi.fr" },
        to: [{ email: EMAIL_CONTACT_PRO }],
        replyTo: { name: nom, email },
        subject: `${prefixe}Collaboration : ${etablissement}${ville ? `, ${ville}` : ""}`,
        textContent: lignes.join("\n"),
      }),
    });
    if (!reponse.ok) throw new Error(`Brevo a repondu ${reponse.status}`);
  } catch (erreur) {
    console.error("Envoi du message professionnel impossible :", erreur);
    return echec("Le message n'a pas pu partir. Réessayez dans un instant.", 502);
  }

  return NextResponse.json({ ok: true });
}

function echec(message: string, statut: number) {
  return NextResponse.json({ ok: false, message }, { status: statut, headers: { "Cache-Control": "no-store" } });
}
