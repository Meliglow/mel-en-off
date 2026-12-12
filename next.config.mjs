/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Ne pas annoncer la technologie utilisee aux robots qui cherchent des failles connues.
  poweredByHeader: false,

  // En-tetes de securite de base sur toutes les pages (pas de CSP stricte : les
  // pages generees chargent des scripts tiers, a traiter a part).
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "Strict-Transport-Security", value: "max-age=31536000" },
        ],
      },
    ];
  },

  // Aucune optimisation d'image a la volee : c'est le poste qui fait exploser
  // la facture sur ce genre de site. Les photos sont pre-compressees par
  // npm run optimiser-images et servies telles quelles, en statique.
  images: { unoptimized: true },

  // The approved landing pages are generated from the design sources at build.
  // Existing editorial pages and Brevo API routes stay available unchanged.
  async rewrites() {
    return {
      beforeFiles: [
        { source: "/", destination: "/melnourdi/index.html" },
        { source: "/guide-gratuit", destination: "/melnourdi/guide.html" },
        { source: "/logiciel-reservation", destination: "/melnourdi/logiciel.html" },
        { source: "/kit-avis-google", destination: "/melnourdi/kit-avis-google.html" },
        { source: "/kit-express", destination: "/melnourdi/kit-express.html" },
        { source: "/mentions-legales", destination: "/melnourdi/mentions-legales.html" },
        { source: "/confidentialite", destination: "/melnourdi/confidentialite.html" },
        { source: "/cgv", destination: "/melnourdi/cgv.html" },
        { source: "/administration-reservations", destination: "/melnourdi/administration.html" },
        { source: "/demos/specialiste", destination: "/melnourdi/demo-specialiste.html" },
        { source: "/demos/institut", destination: "/melnourdi/demo-institut.html" },
        { source: "/demos/maquillage", destination: "/melnourdi/demo-maquillage.html" },
      ],
    };
  },

  // Redirections des anciennes adresses. Elles sont traitees par le routage de
  // l'hebergeur, sans middleware ni fonction edge.
  async redirects() {
    return [
      // Ancienne démo et ancien configurateur du logiciel (offre périmée) : vers la page de vente actuelle.
      { source: "/demo-lodyva", destination: "/logiciel-reservation", permanent: true },
      { source: "/demo-reservation", destination: "/logiciel-reservation", permanent: true },
      { source: "/configurer-reservation", destination: "/logiciel-reservation", permanent: true },
      // Ancien univers « Mel en off » (lettre de voyage) : retiré le 11/12/2026.
      { source: "/collaborations", destination: "/", permanent: true },
      { source: "/a-propos", destination: "/", permanent: true },
      { source: "/merci", destination: "/", permanent: true },
      { source: "/en-off", destination: "/", permanent: true },
      { source: "/villes/:path*", destination: "/", permanent: true },
      { source: "/spas/:path*", destination: "/", permanent: true },
      { source: "/kit-gratuit", destination: "/kit-express", permanent: false },
      { source: "/guide-offert", destination: "/guide-gratuit", permanent: true },
      { source: "/liens.html", destination: "/", permanent: true },
      // La page d’accueil fait maintenant office de page de liens.
      { source: "/liens", destination: "/", permanent: false },
      { source: "/collab", destination: "/", permanent: true },
      { source: "/resultats", destination: "/", permanent: true },
      { source: "/lieux/:id", destination: "/", permanent: true },
    ];
  },
};

export default nextConfig;
