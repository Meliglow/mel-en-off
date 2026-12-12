import type { Metadata, Viewport } from "next";

// Depuis le 11/12/2026, l'ancien univers « Mel en off » est retiré : les pages du site sont
// les pages statiques de previews/melnourdi-v1 (voir next.config.mjs). Ce gabarit ne sert
// plus qu'à la page 404 (app/not-found.tsx).
export const metadata: Metadata = {
  title: "Mel Nourdi · Gagne du temps et de l’argent grâce à ma méthode IA",
  description: "Des kits prêts à l’emploi pour les indépendants : devis, relances, avis Google, rappels, admin.",
};

export const viewport: Viewport = {
  themeColor: "#F9F7F2",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <head>
        <link rel="stylesheet" href="/melnourdi/mn-page.css" />
      </head>
      <body>{children}</body>
    </html>
  );
}
