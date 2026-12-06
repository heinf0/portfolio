// Tous les projets : filtres par thème, entrée des lignes en cascade, aperçu de l'image qui suit la souris.
// Sans script : toute la liste est visible, sans filtres ni aperçu.
(() => {
  const liste = document.querySelector('.index');
  if (!liste) return;
  const lignes = [...liste.querySelectorAll('.lp')];
  const filtres = document.querySelector('.filtres');
  const boutons = filtres ? [...filtres.querySelectorAll('button')] : [];
  const nb = document.querySelector('.liste__nb');
  const statut = document.querySelector('.liste__vide');
  const reduit = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const souris = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const EASE = 'cubic-bezier(0.23, 1, 0.32, 1)';

  // entrée : les lignes montent l'une après l'autre (une seule fois, au chargement)
  if (!reduit) {
    document.documentElement.classList.add('anime');
    lignes.forEach((li, i) => li.animate([{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'none' }], { duration: 800, delay: 160 + i * 45, easing: EASE, fill: 'backwards' }));
  }

  /* ---------- filtres ---------- */
  const applique = (filtre, anime) => {
    const avant = new Map(lignes.filter(li => !li.hidden).map(li => [li, li.getBoundingClientRect().top]));
    let n = 0;
    lignes.forEach(li => {
      const garde = filtre === 'tout' || li.dataset.theme === filtre;
      li.hidden = !garde;
      if (garde) n++;
    });
    boutons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.filtre === filtre)));
    if (nb) nb.textContent = String(n).padStart(2, '0');
    if (statut) statut.textContent = `${n} projets affichés`;
    if (!anime || reduit) return;
    // FLIP : les lignes restées en place glissent vers leur nouvelle position, les nouvelles montent
    let k = 0;
    lignes.filter(li => !li.hidden).forEach(li => {
      const haut = avant.get(li);
      const maintenant = li.getBoundingClientRect().top;
      if (haut !== undefined) {
        const dy = haut - maintenant;
        if (Math.abs(dy) > 1) li.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], { duration: 520, easing: EASE });
      } else {
        li.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 480, delay: 40 + k++ * 35, easing: EASE, fill: 'backwards' });
      }
    });
  };
  if (filtres) {
    filtres.hidden = false;
    boutons.forEach(b => b.addEventListener('click', () => {
      if (b.getAttribute('aria-pressed') === 'true') return;
      applique(b.dataset.filtre, true);
      history.replaceState(null, '', b.dataset.filtre === 'tout' ? location.pathname : `#${b.dataset.filtre}s`);
    }));
    // arrivée depuis une roue : projets.html#sites ou #identites
    const depuisAncre = anime => applique({ '#sites': 'site', '#identites': 'identite' }[location.hash] || 'tout', anime);
    if (location.hash) depuisAncre(false);
    // seules les ancres des filtres comptent (le lien d'évitement #contenu ne remet pas tout à zéro)
    addEventListener('hashchange', () => { if (['', '#sites', '#identites'].includes(location.hash)) depuisAncre(true); });
  }

  /* ---------- aperçu qui suit la souris (ordinateur seulement) ---------- */
  const apercu = document.querySelector('.apercu');
  if (!apercu || !souris) return;
  document.documentElement.classList.add('avec-apercu');
  const img = apercu.appendChild(Object.assign(new Image(), { alt: '', decoding: 'async' })); // créée ici : sans script, pas d'image sans source
  let x = 0, y = 0, cx = 0, cy = 0, vx = 0, raf = 0, avant = 0, actif = false, w = 0, h = 0;
  new ResizeObserver(() => { w = apercu.offsetWidth; h = apercu.offsetHeight; }).observe(apercu);
  const boucle = t => {
    raf = 0;
    const dt = avant ? Math.min(0.05, (t - avant) / 1000) : 0.016;
    avant = t;
    // un ressort amorti : l'aperçu rattrape la souris sans rebond, et s'incline selon sa vitesse
    const a = reduit ? 1 : 1 - Math.exp(-dt * 14);
    const px = cx;
    cx += (x - cx) * a; cy += (y - cy) * a;
    vx += ((cx - px) / Math.max(dt, 0.001) - vx) * (1 - Math.exp(-dt * 10));
    const incline = reduit ? 0 : Math.max(-7, Math.min(7, vx * 0.006));
    apercu.style.transform = `translate3d(${(cx - w / 2).toFixed(1)}px, ${(cy - h / 2).toFixed(1)}px, 0) rotate(${incline.toFixed(2)}deg)`;
    if (actif && (Math.abs(x - cx) + Math.abs(y - cy) > 0.3 || Math.abs(vx) > 2)) raf = requestAnimationFrame(boucle);
    else avant = 0;
  };
  const demande = () => { if (!raf) raf = requestAnimationFrame(boucle); };
  addEventListener('pointermove', e => { x = e.clientX; y = e.clientY; if (actif) demande(); }, { passive: true });
  lignes.forEach(li => {
    const source = li.querySelector('.lp__vignette img');
    li.querySelector('a').addEventListener('pointerenter', e => {
      img.src = source.currentSrc || source.src;
      if (!actif) { cx = x = e.clientX; cy = y = e.clientY; vx = 0; }
      actif = true;
      apercu.classList.add('est-vu');
      demande();
    });
  });
  // les vignettes sont chargées en différé ; dès que la souris entre dans la liste, on les charge toutes
  liste.addEventListener('pointerenter', () => lignes.forEach(li => { li.querySelector('.lp__vignette img').loading = 'eager'; }), { once: true });
  const cache = () => { actif = false; apercu.classList.remove('est-vu'); };
  liste.addEventListener('pointerleave', cache);
  addEventListener('scroll', () => { if (actif) cache(); }, { passive: true });
  addEventListener('pagehide', cache); // pas d'aperçu figé au retour arrière
})();
