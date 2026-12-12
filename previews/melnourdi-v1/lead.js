// Guide gratuit : inscription par email (consentement obligatoire), puis accès au guide.
(() => {
  // Chaque page de cadeau peut avoir sa propre adresse et sa propre mémoire (data-lead-page, data-lead-key).
  const gateEl = document.querySelector('[data-guide-gate]');
  const GUIDE = (gateEl && gateEl.dataset.leadPage) || '/guide-gratuit';
  const KEY = (gateEl && gateEl.dataset.leadKey) || 'melnourdi-guide';
  const remember = () => { try { localStorage.setItem(KEY, '1'); } catch (e) {} };
  document.addEventListener('submit', async (event) => {
    const form = event.target.closest('[data-lead-form]');
    if (!form) return;
    event.preventDefault();
    const feedback = form.querySelector('.lead-feedback');
    const say = (text) => { feedback.textContent = text; feedback.hidden = false; };
    const email = form.elements.email.value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { say('Vérifie ton adresse email.'); form.elements.email.focus(); return; }
    if (!form.elements.consentement.checked) { say(form.dataset.leadKind === 'newsletter' ? 'Coche la case pour recevoir la lettre.' : 'Coche la case pour recevoir le guide.'); form.elements.consentement.focus(); return; }
    const button = form.querySelector('button[type="submit"]');
    button.disabled = true;
    say('Un instant…');
    try {
      const response = await fetch('/api/inscription', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email, consentement: true, source: form.dataset.leadSource || 'guide-7-choses-reseaux' }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.ok) throw new Error(data.message || '');
      if (form.dataset.leadKind === 'newsletter') { say('C’est fait ! Bienvenue dans la communauté. Tu recevras la prochaine lettre par email.'); form.reset(); button.disabled = false; return; }
      remember();
      if (window.mnStat) window.mnStat(form.dataset.leadStat || 'guide_inscrit');
      say(form.dataset.leadDone || 'C’est fait ! Ton guide s’ouvre…');
      window.location.href = GUIDE;
    } catch (error) {
      say((error && error.message) || 'L’inscription n’a pas pu aboutir. Réessaie dans un instant.');
      button.disabled = false;
    }
  });
  // Lien envoyé par email (…/guide-gratuit?acces=email) : la personne est déjà inscrite.
  try { if (new URLSearchParams(location.search).get('acces') === 'email') remember(); } catch (e) {}
  const gate = document.querySelector('[data-guide-gate]');
  const guide = document.querySelector('[data-guide]');
  if (gate && guide) {
    let open = false;
    try { open = localStorage.getItem(KEY) === '1'; } catch (e) {}
    gate.hidden = open;
    guide.hidden = !open;
  }
})();
