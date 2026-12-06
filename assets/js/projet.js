// Pages projet : les blocs apparaissent quand ils entrent à l'écran, et le site présenté défile
// dans sa fenêtre au rythme du scroll (séquence d'images sur canvas).
// Sans script ou avec les animations réduites : tout est visible, la fenêtre montre la première image.
(() => {
  const reduit = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduit) return;
  document.documentElement.classList.add('anime');

  /* ---------- apparitions ---------- */
  const vus = new IntersectionObserver(entrees => {
    for (const e of entrees) if (e.isIntersecting) { e.target.classList.add('est-vu'); vus.unobserve(e.target); }
  }, { rootMargin: '0px 0px -12% 0px' });
  document.querySelectorAll('[data-revele], .repere, .ouvre').forEach(el => vus.observe(el));

  /* ---------- la séquence du site ---------- */
  const defile = document.querySelector('[data-sequence]');
  if (!defile) return;
  // la séquence (ordinateur ou mobile) se choisit au chargement : on recharge si on passe le seuil
  matchMedia('(max-width: 767px)').addEventListener('change', () => location.reload());
  const toile = defile.querySelector('canvas');
  const ctx = toile.getContext('2d');
  const affiche = defile.querySelector('.navigateur__vue img');
  const chapitres = [...defile.querySelectorAll('.chapitres li')];
  const compte = defile.querySelector('.defile__compte');
  const base = defile.dataset.sequence;
  const mobile = matchMedia('(max-width: 767px)').matches;
  const N = +(mobile ? defile.dataset.m : defile.dataset.d);
  const dossier = mobile ? 'm' : 'd';
  const debuts = chapitres.map(li => +li.dataset.debut / +defile.dataset.d); // en part de la séquence

  const images = new Array(N).fill(null);
  // ordre de chargement : une image sur huit d'abord, puis on comble
  const ordre = [];
  for (const pas of [8, 4, 2, 1]) for (let i = 0; i < N; i += pas) if (!ordre.includes(i)) ordre.push(i);
  let enCours = 0;
  const pompe = () => {
    while (enCours < 6 && ordre.length) {
      const i = ordre.shift();
      const img = new Image();
      enCours++;
      img.src = `${base}/${dossier}/${String(i).padStart(4, '0')}.webp`;
      img.decode().then(() => { images[i] = img; if (Math.abs(i - Math.round(f)) < 6) demande(); }, () => {}).finally(() => { enCours--; pompe(); });
    }
  };
  const proche = i => {
    for (let d = 0; d < N; d++) for (const j of [i - d, i + d]) if (j >= 0 && j < N && images[j]) return images[j];
    return null;
  };

  let f = 0, cible = 0, raf = 0, avant = 0, dessinee = -1;
  const taille = () => {
    const r = toile.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio || 1, 2);
    toile.width = Math.round(r.width * dpr); toile.height = Math.round(r.height * dpr);
    dessinee = -1;
  };
  const dessine = () => {
    const i = Math.round(f);
    const img = proche(i);
    if (!img || img === dessinee) return;
    dessinee = img;
    ctx.drawImage(img, 0, 0, toile.width, toile.height);
    if (affiche) affiche.style.visibility = 'hidden';
    const part = f / Math.max(1, N - 1);
    let k = 0;
    debuts.forEach((d, j) => { if (part >= d - 1e-6) k = j; });
    chapitres.forEach((li, j) => li.classList.toggle('est-la', j === k));
    if (compte && chapitres[k]) compte.textContent = `${chapitres[k].textContent}  ${k + 1} / ${chapitres.length}`;
  };
  const boucle = t => {
    raf = 0;
    const dt = avant ? Math.min(0.05, (t - avant) / 1000) : 0;
    avant = t;
    f += (cible - f) * (1 - Math.exp(-dt * 9));
    dessine();
    if (Math.abs(cible - f) > 0.01) demande(); else avant = 0;
  };
  const demande = () => { if (!raf) raf = requestAnimationFrame(boucle); };
  const progression = () => {
    const r = defile.getBoundingClientRect();
    const course = defile.offsetHeight - innerHeight;
    cible = course > 0 ? Math.min(1, Math.max(0, -r.top / course)) * (N - 1) : 0;
    demande();
  };
  addEventListener('scroll', progression, { passive: true });
  new ResizeObserver(() => { taille(); progression(); dessine(); }).observe(toile);
  // la séquence se charge quand on s'approche de la fenêtre
  new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); pompe(); } }, { rootMargin: '100% 0px' }).observe(defile);
  taille(); progression();
})();
