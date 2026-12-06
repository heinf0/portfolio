// S02, le studio : le logo why est découpé dans un mur noir ; au repos, ses lettres sont d'un blanc pur.
// Dès que la plongée part, la lumière (qui suit la souris), l'épaisseur des lettres et un léger halo
// apparaissent. Au scroll, la caméra plonge dans la jambe du y, traverse le mur et
// ressort dans le blanc. La phrase s'y allume mot à mot, puis les passions arrivent du fond une par
// une, tiennent un instant et passent derrière la caméra.
// Sans script ou avec les animations réduites : la section reste à plat, sur fond blanc.
(() => {
  const section = document.querySelector('.studio');
  const voyage = section && section.querySelector('.studio__voyage');
  const toile = section && section.querySelector('.studio__toile');
  const ctx = toile && toile.getContext('2d');
  if (!ctx) return;

  const mqReduit = matchMedia('(prefers-reduced-motion: reduce)');
  mqReduit.addEventListener('change', () => location.reload());
  if (mqReduit.matches) return;
  const mqSouris = matchMedia('(hover: hover) and (pointer: fine)');

  const repere = section.querySelector('.studio__repere');
  const phrase = section.querySelector('[data-mots]');
  const bloc = section.querySelector('.studio__passions');
  const liste = section.querySelector('.passions');
  const passions = [...section.querySelectorAll('.passions li')];

  /* ---------- le logo why (why-noir.svg), en unités du dessin ---------- */
  const LW = 223.7, LH = 386.86;
  const logo = new Path2D();
  for (const d of [
    'M192.382 205.158L200.244 98.5625H223.7L192.426 386.859H170.67L182.046 293.732L160.812 98.5625H184.381L192.382 205.158Z',
    'M27.3311 201.313L35.4658 98.5625H56.4287L64.6357 201.245L71.0459 98.5625H92.1221L75.918 300.617H54.7295L46.082 189.627L37.166 300.617H16.2031L0 98.5625H21.0762L27.3311 201.313Z',
    'M119.818 107.875C120.397 106.448 121.001 105.124 121.631 103.902C124.955 97.605 128.808 94.4561 133.189 94.4561C137.721 94.4563 141.65 97.7423 144.973 104.313C148.297 110.61 150.828 119.371 152.565 130.596C154.378 141.547 155.285 154.278 155.285 168.789V300.617H133.076V187.27C133.076 179.33 132.434 173.307 131.149 169.2C129.941 164.819 128.392 162.629 126.504 162.629C125.219 162.629 124.049 163.587 122.991 165.504C122.009 167.42 121.216 170.295 120.611 174.128C120.083 177.687 119.818 182.068 119.818 187.27V300.617H97.6094V0H119.818V107.875Z',
  ]) logo.addPath(new Path2D(d));
  const T = { x: 186.6, y: 345 }; // point visé : le milieu de la jambe du y
  const TRAIT = 21;                 // largeur de la jambe à cette hauteur

  const MUR = 0.3;        // part du voyage consacrée au mur et à la plongée
  const EPAISSEUR = 0.07; // épaisseur du mur, en distance de caméra
  const PASSIONS = [0.585, 0.99];
  const POIDS = passions.map(li => li.classList.contains('passions__ia') ? 1.6 : 1); // l'IA tient plus longtemps
  const RECOUVRE = 0.15;  // chaque passion arrive pendant que la précédente s'en va
  const APPROCHE = 0.38, TIENT = 0.7; // parts de la fenêtre d'une passion : approche, arrêt, passage
  const PERSP = 1000;     // perspective de la scène, en px (la même que .passions)

  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lisse = t => t * t * (3 - 2 * t);
  const sinus = t => 0.5 - Math.cos(Math.PI * t) / 2;
  const mix = (a, b, t) => a + (b - a) * t;

  /* ---------- la phrase, mot par mot (les espaces insécables restent dans leur mot ; les lecteurs d'écran lisent les mots tels quels) ---------- */
  const mots = [];
  if (phrase) {
    const morceaux = phrase.textContent.split(/([ \n\t]+)/);
    phrase.textContent = '';
    for (const m of morceaux) {
      if (!m) continue;
      if (/^[ \n\t]+$/.test(m)) { phrase.append(' '); continue; }
      const s = document.createElement('span');
      s.className = 'mot';
      s.textContent = m;
      phrase.append(s);
      mots.push(s);
    }
  }

  /* ---------- fenêtres des passions sur le voyage ---------- */
  const fenetres = (() => {
    const n = POIDS.length;
    const total = POIDS.reduce((a, w, i) => a + (i < n - 1 ? w * (1 - RECOUVRE) : w), 0);
    const unite = (PASSIONS[1] - PASSIONS[0]) / total;
    let debut = PASSIONS[0];
    return POIDS.map(w => { const f = { debut, long: w * unite }; debut += w * unite * (1 - RECOUVRE); return f; });
  })();

  /* ---------- mise en place ---------- */
  const murs = [document.createElement('canvas'), document.createElement('canvas')]; // côtés, face
  let W = 0, H = 0, dpr = 1, s = 1, O = { x: 0, y: 0 }, mobile = false;
  const mise = () => {
    const r = toile.getBoundingClientRect();
    W = r.width; H = r.height;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    for (const c of [toile, ...murs]) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
    mobile = matchMedia('(max-width: 767px)').matches; // même seuil que site.css
    s = Math.min(H * 0.66 / LH, W * (mobile ? 0.58 : 0.4) / LW);
    O = { x: W / 2 - LW * s / 2, y: H / 2 - LH * s / 2 + H * 0.02 };
    // la phrase rétrécit vers le centre de l'écran, comme une chose au loin
    if (phrase) phrase.style.transformOrigin = `${(W / 2 - phrase.offsetLeft).toFixed(1)}px 50%`;
  };

  /* ---------- état ---------- */
  let p = 0, cible = 0;
  let px = 0, py = 0, sx = 0, sy = 0;           // souris, de -1 à 1
  let lx = 0.5, ly = 0.42, slx = lx, sly = ly;  // lumière, en fraction de l'écran
  let visible = false, passe = false;
  let relief = 0; // 0 au repos : le logo est un blanc pur, sans ombre ni épaisseur ; 1 dès que la plongée part

  // le mur à la distance z (0 : sa face, EPAISSEUR : son dos) ; renvoie l'échelle et le décalage du logo
  const plan = (z, D, u, S) => {
    const dz = D + z;
    if (dz <= 0.0015) return null;
    const k = (1 + z) / dz;
    if (k * s * TRAIT * 0.5 > Math.hypot(W, H)) return null; // la jambe du y couvre déjà tout l'écran
    const P = Math.min(W, H) * 0.3 * (1 - u) * relief;
    const a = k * s;
    return [a, S.x - px * z * P - a * T.x, S.y - py * z * P - a * T.y];
  };
  const pose = (c, m, dx = 0) => c.setTransform(m[0] * dpr, 0, 0, m[0] * dpr, m[1] * dpr + dx, m[2] * dpr);
  const decoupe = (c, m) => {
    c.globalCompositeOperation = 'destination-out';
    pose(c, m);
    c.fill(logo);
    c.globalCompositeOperation = 'source-over';
    c.setTransform(1, 0, 0, 1, 0, 0);
  };

  const dessineMur = pm => {
    const u = sinus(clamp((pm - 0.05) / 0.95));
    relief = lisse(clamp((pm - 0.02) / 0.12)); // la lumière, l'épaisseur et le halo arrivent avec le zoom
    const D = 1 - (1 + EPAISSEUR + 0.02) * u;
    const vers = lisse(clamp(u / 0.5));
    const S = { x: mix(O.x + s * T.x, W / 2, vers), y: mix(O.y + s * T.y, H / 2, vers) };
    const w = toile.width, h = toile.height;

    // derrière le mur : le blanc de la scène, où la phrase attend au loin. Seule la pénombre est
    // dessinée ici, en voile transparent autour de la lumière ; elle se lève quand on approche du y.
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const voile = 1 - lisse(clamp((u - 0.45) / 0.45));
    if (voile > 0 && relief > 0) {
      const lum = ctx.createRadialGradient(slx * w, sly * h, 0, slx * w, sly * h, Math.hypot(w, h) * 0.42);
      lum.addColorStop(0, 'rgba(12, 12, 10, 0)');
      lum.addColorStop(0.3, 'rgba(12, 12, 10, 0.1)');
      lum.addColorStop(1, 'rgba(12, 12, 10, 0.67)');
      ctx.globalAlpha = voile * relief;
      ctx.fillStyle = lum;
      ctx.fillRect(0, 0, w, h);
      ctx.globalAlpha = 1;
    }

    // l'épaisseur : le dos du mur, découpé un peu plus loin, montre les côtés des lettres
    const mb = relief > 0.001 && plan(EPAISSEUR, D, u, S);
    if (mb) {
      const c = murs[0].getContext('2d');
      c.setTransform(1, 0, 0, 1, 0, 0);
      const cote = c.createLinearGradient(0, 0, 0, h);
      cote.addColorStop(0, '#3b3b39');
      cote.addColorStop(1, '#232322');
      c.fillStyle = cote;
      c.fillRect(0, 0, w, h);
      decoupe(c, mb);
      ctx.globalAlpha = relief;
      ctx.drawImage(murs[0], 0, 0);
      ctx.globalAlpha = 1;
    }

    // la face, noire ; la lumière déborde un peu autour des lettres
    const mf = plan(0, D, u, S);
    if (mf) {
      const c = murs[1].getContext('2d');
      c.setTransform(1, 0, 0, 1, 0, 0);
      const face = c.createRadialGradient(slx * w, sly * h, 0, slx * w, sly * h, Math.hypot(w, h) * 0.7);
      face.addColorStop(0, '#161615');
      face.addColorStop(1, '#0a0a0a');
      c.fillStyle = face;
      c.fillRect(0, 0, w, h);
      // halo : seule l'ombre portée du logo est dessinée (le logo lui-même part hors du canevas)
      const k = mf[0] / s;
      c.save();
      c.shadowColor = `rgba(255, 255, 250, ${(0.16 * (1 - u) * relief).toFixed(3)})`;
      c.shadowBlur = Math.min(60, 26 * k) * dpr;
      c.shadowOffsetX = w * 2;
      pose(c, mf, -w * 2);
      c.fillStyle = '#fff';
      c.fill(logo);
      c.restore();
      decoupe(c, mf);
      ctx.drawImage(murs[1], 0, 0);
    }
    return u;
  };

  const dessine = () => {
    // 1. le mur et la plongée
    const pm = clamp(p / MUR);
    const fini = pm >= 0.999;
    if (fini !== passe) {
      passe = fini;
      toile.style.visibility = fini ? 'hidden' : '';
      section.classList.toggle('sur-blanc', fini);
    }
    if (!fini) dessineMur(pm);

    // le repère : sur le mur au départ, il s'efface quand la caméra part, revient en noir sur le blanc
    if (repere) {
      const sur = 1 - lisse(clamp(pm / 0.12));
      const blanc = lisse(clamp((p - 0.3) / 0.04)) * (1 - lisse(clamp((p - 0.54) / 0.04)));
      repere.style.opacity = String(fini ? blanc : sur);
    }

    // 2. la phrase : on l'aperçoit au loin par la jambe du y ; elle approche en s'allumant mot à mot,
    //    tient, puis passe derrière la caméra
    if (phrase) {
      const a = clamp((p - 0.12) / 0.3);
      const sort = clamp((p - 0.52) / 0.07);
      const z = sort > 0 ? 900 * sort * sort : -5000 * Math.pow(1 - a, 1.6);
      const o = lisse(clamp((p - 0.1) / 0.06)) * (1 - lisse(clamp(sort / 0.6)));
      phrase.style.opacity = o.toFixed(3);
      phrase.style.transform = `translateY(-50%) scale(${(PERSP / (PERSP - z)).toFixed(4)})`;
      const q = clamp((p - 0.24) / 0.24) * mots.length;
      mots.forEach((m, i) => {
        const v = (0.2 + 0.8 * clamp(q - i)).toFixed(3);
        if (m.style.opacity !== v) m.style.opacity = v;
      });
    }

    // 3. les passions, en profondeur
    if (bloc) {
      const ob = lisse(clamp((p - PASSIONS[0]) / 0.03));
      bloc.style.setProperty('--label', ob.toFixed(3));
      if (mqSouris.matches) liste.style.perspectiveOrigin = `${(50 + px * 8).toFixed(2)}% ${(50 + py * 8).toFixed(2)}%`;
      const derniere = passions.length - 1;
      passions.forEach((li, i) => {
        const f = fenetres[i];
        const t = (p - f.debut) / f.long;
        if (t <= 0 || (t >= 1 && i !== derniere)) { li.style.opacity = '0'; return; }
        let z, o;
        if (t < APPROCHE) {        // elle approche du fond
          const a = 1 - Math.pow(1 - t / APPROCHE, 3);
          z = -2400 * (1 - a); o = lisse(clamp((t - 0.06) / 0.22));
        } else if (t < TIENT || i === derniere) { // elle tient (la dernière reste jusqu'à la suite)
          z = 70 * clamp((t - APPROCHE) / (TIENT - APPROCHE)); o = 1;
        } else {                   // elle passe derrière la caméra
          const b = (t - TIENT) / (1 - TIENT);
          z = 70 + 880 * b * b; o = 1 - lisse(clamp(b / 0.45));
        }
        li.style.zIndex = String(Math.round(z + 7000)); // la plus proche passe devant
        const dx = mobile ? 0 : [-0.07, 0.06, -0.05, 0, 0.05][i % 5] * W;
        const dy = mobile ? 0 : [0.02, -0.03, 0.03, 0, -0.02][i % 5] * H;
        li.style.opacity = o.toFixed(3);
        li.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, ${z.toFixed(1)}px) translate(-50%, -50%)`;
      });
    }
  };

  /* ---------- boucle : ne tourne que quand quelque chose bouge ---------- */
  let raf = 0, avant = 0;
  const demande = () => { if (!raf && W) raf = requestAnimationFrame(boucle); };
  const boucle = maintenant => {
    raf = 0;
    const dt = avant ? Math.min(0.05, (maintenant - avant) / 1000) : 0;
    avant = maintenant;
    const a = 1 - Math.exp(-dt * 7), b = 1 - Math.exp(-dt * 3.5);
    p += (cible - p) * a;
    px += (sx - px) * b; py += (sy - py) * b;
    slx += (lx - slx) * b; sly += (ly - sly) * b;
    if (visible) dessine();
    const bouge = Math.abs(cible - p) > 2e-4 || Math.abs(sx - px) + Math.abs(sy - py) > 2e-3
      || Math.abs(lx - slx) + Math.abs(ly - sly) > 2e-3;
    if (bouge && visible) demande(); else avant = 0;
  };

  const progression = () => {
    const r = voyage.getBoundingClientRect();
    const course = voyage.offsetHeight - innerHeight;
    cible = course > 0 ? clamp(-r.top / course) : 0;
  };
  addEventListener('scroll', () => { progression(); demande(); }, { passive: true });
  addEventListener('pointermove', e => {
    if (!mqSouris.matches || !visible) return;
    sx = (e.clientX / innerWidth) * 2 - 1; sy = (e.clientY / innerHeight) * 2 - 1;
    lx = e.clientX / innerWidth; ly = e.clientY / innerHeight;
    demande();
  }, { passive: true });
  // le mur se dessine un écran avant d'arriver : il est déjà là quand il entre
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) demande(); }, { rootMargin: '100% 0px' }).observe(voyage);
  new ResizeObserver(() => { mise(); progression(); p = cible; demande(); }).observe(toile);

  section.classList.add('studio-actif');
  mise();
  progression();
  p = cible;
  demande();
})();
