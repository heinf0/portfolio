// S01, le mur : le mot « pourquoi » est découpé dans un mur blanc éclairé ; ses lettres sont des trous
// noirs, on ne voit rien à travers. Au scroll, la caméra plonge dans le « o » et traverse l'épaisseur
// du mur : derrière, dans le noir, les roues de projets arrivent (roues.js). À la souris, le mur bouge
// en profondeur et la lumière suit.
// Sans script : le mot reste écrit en noir et la section tient sur un écran.
// Animations réduites : le mur est posé, sans travelling ni parallaxe.
(() => {
  const section = document.querySelector('[data-scene]');
  const toile = section && section.querySelector('.scene__toile');
  const ctx = toile && toile.getContext('2d');
  if (!ctx) return;

  const ecran = section.querySelector('.scene__ecran');
  const lettres = [...section.querySelectorAll('.t-mot .l')];
  const sorties = [...section.querySelectorAll('[data-sortie]')];
  const mqReduit = matchMedia('(prefers-reduced-motion: reduce)');
  const mqSouris = matchMedia('(hover: hover) and (pointer: fine)');

  const MUR = parseFloat(section.dataset.mur) || 1; // part du défilement de la section consacrée au mur
  const CIBLE = 1;                                   // on traverse le « o » de « pour »
  const EPAISSEUR = 0.06;                            // épaisseur du mur, en distance de caméra

  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lisse = t => t * t * (3 - 2 * t);
  const sinus = t => 0.5 - Math.cos(Math.PI * t) / 2;
  const mix = (a, b, t) => a + (b - a) * t;

  /* ---------- mise en place : le mot de la page sert de patron ---------- */
  const murs = [document.createElement('canvas'), document.createElement('canvas')]; // côtés, face
  let W = 0, H = 0, dpr = 1, fs = 0, police = '', glyphes = [], trait = 0, T = { x: 0, y: 0 };

  const mise = () => {
    const r = toile.getBoundingClientRect();
    W = r.width; H = r.height;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    for (const c of [toile, ...murs]) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
    fs = parseFloat(getComputedStyle(lettres[0]).fontSize);
    police = `500 ${fs}px Outfit`;
    ctx.font = police;
    const haut = ctx.measureText('o').fontBoundingBoxAscent;
    glyphes = lettres.map(el => {
      const b = el.getBoundingClientRect();
      return { c: el.textContent, x: b.left - r.left, w: b.width, base: b.top - r.top + haut };
    });

    // point visé : le milieu du trait gauche du « o », à mi-hauteur d'œil
    const go = glyphes[CIBLE];
    const tmp = document.createElement('canvas');
    const tw = Math.ceil(go.w + fs * 0.4), th = Math.ceil(fs * 1.4);
    tmp.width = tw; tmp.height = th;
    const t = tmp.getContext('2d', { willReadFrequently: true });
    t.font = police;
    t.fillText(go.c, fs * 0.2, fs);
    const ligne = t.getImageData(0, Math.round(fs - fs * 0.245), tw, 1).data;
    let a = -1, b = -1;
    for (let x = 0; x < tw; x++) {
      const plein = ligne[x * 4 + 3] > 128;
      if (plein && a < 0) a = x;
      if (!plein && a >= 0) { b = x; break; }
    }
    T = { x: go.x + (a + b) / 2 - fs * 0.2, y: go.base - fs * 0.245 };
    trait = b - a;
  };

  /* ---------- état : défilement, souris, lumière, entrée ---------- */
  let p = 0, cible = 0;
  let px = 0, py = 0, sx = 0, sy = 0;   // souris, de -1 à 1 (actuelle, visée)
  let lx = 0.32, ly = 0.24, slx = lx, sly = ly; // lumière, en fraction de l'écran
  let intro = 0, debut = 0, visible = true, passe = false;

  // une couche à la distance z (0 : la face du mur, EPAISSEUR : son dos)
  const plan = (z, D, u, theta, S) => {
    const dz = D + z;
    if (dz <= 0.0015) return null; // la caméra l'a dépassée
    const k = (1 + z) / dz;
    // un mur dont le trait visé couvre déjà tout l'écran n'a plus rien à montrer (et le texte géant se dessine mal)
    if (k * trait * 0.5 > Math.hypot(W, H)) return null;
    const P = Math.min(W, H) * 0.3 * (1 - u);
    const ox = S.x - px * z * P, oy = S.y - py * z * P;
    const a = Math.cos(theta) * k, b = Math.sin(theta) * k;
    return [a, b, -b, a, ox - (a * T.x - b * T.y), oy - (b * T.x + a * T.y)];
  };
  const pose = (c, m) => c.setTransform(m[0] * dpr, m[1] * dpr, m[2] * dpr, m[3] * dpr, m[4] * dpr, m[5] * dpr);
  const decoupe = (c, m) => {
    c.globalCompositeOperation = 'destination-out';
    pose(c, m);
    c.font = police;
    for (const g of glyphes) c.fillText(g.c, g.x, g.base);
    c.globalCompositeOperation = 'source-over';
    c.setTransform(1, 0, 0, 1, 0, 0);
  };

  const dessine = () => {
    const pm = clamp(p / MUR);
    // le mur une fois traversé : la toile se vide et laisse la place aux roues
    const fini = pm >= 0.999;
    if (fini !== passe) {
      passe = fini;
      // opacité, pas visibility : le titre reste lisible par les lecteurs d'écran
      ecran.style.opacity = fini ? '0' : '';
      ecran.style.pointerEvents = fini ? 'none' : '';
      if (fini) ctx.clearRect(0, 0, toile.width, toile.height);
    }
    if (fini) return;

    const ie = 1 - Math.pow(1 - intro, 4);
    const u = sinus(clamp((pm - 0.04) / 0.96));
    const D = 1 + 0.24 * (1 - ie) - (1 + EPAISSEUR + 0.015) * u;
    const theta = -0.035 * Math.sin(Math.PI * u);
    const vers = lisse(clamp(u / 0.55));
    const S = { x: mix(T.x, W / 2, vers), y: mix(T.y, H / 2, vers) };

    // derrière les lettres : du noir, à peine éclairé par la lumière qui passe. Il s'efface au fond
    // du « o » : les roues, déjà dans le noir derrière la toile, deviennent visibles.
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, toile.width, toile.height);
    const noir = 1 - lisse(clamp((pm - 0.62) / 0.3));
    if (noir > 0) {
      const w = toile.width, h = toile.height;
      const fond = ctx.createRadialGradient(slx * w, sly * h, 0, slx * w, sly * h, Math.hypot(w, h) * 0.8);
      fond.addColorStop(0, '#191918');
      fond.addColorStop(1, '#0a0a0a');
      ctx.globalAlpha = noir;
      ctx.fillStyle = fond;
      ctx.fillRect(0, 0, w, h);
      ctx.globalAlpha = 1;
    }

    // l'épaisseur du mur : son dos, découpé un peu plus loin, laisse voir les côtés des lettres
    const mb = plan(EPAISSEUR, D, u, theta, S);
    if (mb) {
      const c = murs[0].getContext('2d');
      c.setTransform(1, 0, 0, 1, 0, 0);
      const cote = c.createLinearGradient(0, 0, 0, murs[0].height);
      cote.addColorStop(0, '#bdbdb8');
      cote.addColorStop(1, '#e0e0dc');
      c.fillStyle = cote;
      c.fillRect(0, 0, murs[0].width, murs[0].height);
      decoupe(c, mb);
      ctx.drawImage(murs[0], 0, 0);
    }

    // la face du mur, éclairée, qui projette son ombre dans les lettres
    const mf = plan(0, D, u, theta, S);
    if (mf) {
      const c = murs[1].getContext('2d');
      const w = murs[1].width, h = murs[1].height;
      c.setTransform(1, 0, 0, 1, 0, 0);
      const lum = c.createRadialGradient(slx * w, sly * h, 0, slx * w, sly * h, Math.hypot(w, h) * 0.75);
      lum.addColorStop(0, '#ffffff');
      lum.addColorStop(0.5, '#f8f8f6');
      lum.addColorStop(1, '#eeeeeb');
      c.fillStyle = lum;
      c.fillRect(0, 0, w, h);
      decoupe(c, mf);
      const kf = 1 / D;
      ctx.save();
      ctx.shadowColor = 'rgba(12, 12, 12, 0.32)';
      ctx.shadowBlur = Math.min(48, 16 * kf) * dpr;
      ctx.shadowOffsetX = -Math.min(10, 2.5 * kf) * dpr * (slx - 0.5) * 2;
      ctx.shadowOffsetY = Math.min(26, 6 * kf) * dpr;
      ctx.drawImage(murs[1], 0, 0);
      ctx.restore();
    }

    // les textes autour du mot s'effacent dès que la caméra part
    const sortie = lisse(clamp(pm / 0.09));
    for (const el of sorties) {
      el.style.opacity = String(1 - sortie);
      el.style.transform = sortie ? `translateY(${(-28 * sortie).toFixed(1)}px)` : '';
      el.style.visibility = sortie > 0.98 ? 'hidden' : '';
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
    if (debut) intro = Math.min(1, (maintenant - debut) / 2000);
    if (visible) dessine();
    const bouge = Math.abs(cible - p) > 2e-4 || (!passe && (Math.abs(sx - px) + Math.abs(sy - py) > 2e-3
      || Math.abs(lx - slx) + Math.abs(ly - sly) > 2e-3)) || (debut && intro < 1);
    if (bouge) demande(); else avant = 0;
  };

  const progression = () => {
    const r = section.getBoundingClientRect();
    const course = section.offsetHeight - innerHeight;
    // sans travelling (animations réduites), le mur reste posé
    cible = course > 0 && section.classList.contains('scene-active') ? clamp(-r.top / course) : 0;
  };
  addEventListener('scroll', () => { progression(); demande(); }, { passive: true });
  addEventListener('pointermove', e => {
    if (!mqSouris.matches || mqReduit.matches) return;
    sx = (e.clientX / innerWidth) * 2 - 1; sy = (e.clientY / innerHeight) * 2 - 1;
    lx = e.clientX / innerWidth; ly = e.clientY / innerHeight;
    demande();
  }, { passive: true });
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) demande(); }).observe(section);
  new ResizeObserver(() => { if (!W) return; mise(); progression(); demande(); }).observe(toile);
  mqReduit.addEventListener('change', () => location.reload());

  /* ---------- départ : la police, puis le mur s'allume ---------- */
  const demarre = async () => {
    const reduit = mqReduit.matches;
    section.classList.toggle('scene-active', !reduit);
    await document.fonts.load('500 100px Outfit').catch(() => {});
    mise();
    progression();
    p = cible; // rechargée en cours de page : la caméra part de là où on est, sans refaire le trajet
    section.classList.add('scene-prete');
    if (reduit) intro = 1; else debut = performance.now();
    demande();
  };
  demarre();
})();
