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

  // contours des lettres (Outfit 500, tools/contours-pourquoi.py) : le mur découpe ces formes plutôt que
  // du texte, que Safari recalcule à chaque image quand il devient géant (18 images/s au lieu de 60)
  const UPM = 1000;
  const CONTOURS = {"i": "M62 0V-480H172V0ZM117 -568Q89 -568 70.5 -587Q52 -606 52 -634Q52 -662 70.5 -681Q89 -700 117 -700Q146 -700 164 -681Q182 -662 182 -634Q182 -606 164 -587Q146 -568 117 -568Z", "o": "M281 10Q211 10 154 -23.5Q97 -57 63.5 -114Q30 -171 30 -241Q30 -311 63.5 -367Q97 -423 154 -456.5Q211 -490 281 -490Q352 -490 409 -457Q466 -424 499.5 -367.5Q533 -311 533 -241Q533 -171 499.5 -114Q466 -57 409 -23.5Q352 10 281 10ZM281 -96Q322 -96 353.5 -114.5Q385 -133 402.5 -166Q420 -199 420 -241Q420 -283 402 -315Q384 -347 353 -365.5Q322 -384 281 -384Q241 -384 209.5 -365.5Q178 -347 160.5 -315Q143 -283 143 -241Q143 -199 160.5 -166Q178 -133 209.5 -114.5Q241 -96 281 -96Z", "p": "M318 10Q263 10 220 -13.5Q177 -37 152.5 -78Q128 -119 128 -171V-309Q128 -361 153 -402Q178 -443 221 -466.5Q264 -490 318 -490Q383 -490 435.5 -456.5Q488 -423 518.5 -366.5Q549 -310 549 -239Q549 -169 518.5 -112.5Q488 -56 435.5 -23Q383 10 318 10ZM61 200V-480H171V-351L152 -234L171 -118V200ZM300 -94Q340 -94 370.5 -112.5Q401 -131 418.5 -164Q436 -197 436 -240Q436 -283 418.5 -316Q401 -349 370.5 -367.5Q340 -386 300 -386Q260 -386 229 -367.5Q198 -349 181 -316Q164 -283 164 -240Q164 -197 181 -164Q198 -131 229 -112.5Q260 -94 300 -94Z", "q": "M262 10Q197 10 144.5 -23Q92 -56 61.5 -112.5Q31 -169 31 -239Q31 -310 61.5 -366.5Q92 -423 144.5 -456.5Q197 -490 262 -490Q317 -490 359.5 -466.5Q402 -443 427 -402Q452 -361 452 -309V-171Q452 -119 427.5 -78Q403 -37 360 -13.5Q317 10 262 10ZM280 -94Q341 -94 378.5 -135Q416 -176 416 -240Q416 -283 399 -316Q382 -349 351.5 -367.5Q321 -386 280 -386Q240 -386 209.5 -367.5Q179 -349 161.5 -316Q144 -283 144 -240Q144 -197 161.5 -164Q179 -131 209.5 -112.5Q240 -94 280 -94ZM409 200V-118L428 -234L409 -351V-480H519V200Z", "r": "M61 0V-480H171V0ZM171 -267 133 -286Q133 -377 173.5 -433.5Q214 -490 296 -490Q332 -490 361 -477Q390 -464 415 -435L343 -361Q330 -375 314 -381Q298 -387 277 -387Q231 -387 201 -358Q171 -329 171 -267Z", "u": "M258 10Q197 10 149.5 -17Q102 -44 75.5 -91.5Q49 -139 49 -201V-480H159V-206Q159 -171 170.5 -146.5Q182 -122 204.5 -109Q227 -96 258 -96Q306 -96 331.5 -124.5Q357 -153 357 -206V-480H467V-201Q467 -138 440.5 -90.5Q414 -43 367 -16.5Q320 10 258 10Z"};
  const formes = Object.fromEntries(Object.entries(CONTOURS).map(([l, d]) => [l, new Path2D(d)]));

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
    const e = fs / UPM;
    for (const g of glyphes) {
      // la matrice du plan, puis la lettre posée à sa place sur la ligne de base, à la taille du texte
      pose(c, [m[0] * e, m[1] * e, m[2] * e, m[3] * e, m[0] * g.x + m[2] * g.base + m[4], m[1] * g.x + m[3] * g.base + m[5]]);
      c.fill(formes[g.c]);
    }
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
