import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Page introuvable — melnourdi.",
  robots: { index: false },
};

// Page 404 aux couleurs de melnourdi.fr (ivoire, encre, citron), en français.
export default function PageIntrouvable() {
  return (
    <>
      <header className="pg-top">
        <a className="pg-brand" href="/">
          melnourdi<span>.</span>
        </a>
        <a className="pill lime sm" href="/kit-express">
          Kit Express gratuit
        </a>
      </header>
      <main className="nf">
        <div>
          <p className="big">
            4<span>0</span>4
          </p>
          <h1>Cette page n’existe pas (ou plus).</h1>
          <p className="lead">Pas de panique, tout le reste est là.</p>
          <div className="actions">
            <a className="pill ink" href="/">
              Retour à l’accueil
            </a>
            <a className="pill lime" href="/kit-express">
              Mon Kit Express gratuit
            </a>
          </div>
        </div>
      </main>
      <footer className="pg-foot">
        <div>© 2026 Mel Nourdi</div>
        <nav aria-label="Liens du pied de page">
          <a href="/">Accueil</a>
          <a href="/kit-express">Kit Express gratuit</a>
          <a href="mailto:contact@melnourdi.fr">contact@melnourdi.fr</a>
          <a href="/mentions-legales">Mentions légales</a>
          <a href="/cgv">CGV</a>
          <a href="/confidentialite">Confidentialité</a>
        </nav>
      </footer>
    </>
  );
}
