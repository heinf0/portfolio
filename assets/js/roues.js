// Après le mur : les projets, rangés par thème sur des roues posées en profondeur dans le noir.
// Le scroll vertical fait avancer la caméra d'une roue à l'autre ; la roue devant soi se tourne de côté :
// glissé au trackpad, Maj + molette, glisser à la souris ou au doigt, flèches gauche et droite.
// Un clic sur une image ouvre son projet ; le projet qui fait face est aussi nommé en bas.
// Sans script ou avec les animations réduites : une liste par thème (voir site.css).
(() => {
  const section = document.querySelector('[data-scene]');
  const racine = section && section.querySelector('.roues');
  if (!racine) return;

  const plateau = racine.querySelector('.roues__plateau');
  const tete = racine.querySelector('.roues__tete');
  const themes = [...racine.querySelectorAll('.roues__themes a')];
  const face = racine.querySelector('.roues__face');
  const aide = racine.querySelector('.roues__aide');
  const mqReduit = matchMedia('(prefers-reduced-motion: reduce)');
  const mqMobile = matchMedia('(max-width: 767px)');
  const mqSouris = matchMedia('(hover: hover) and (pointer: fine)');
  if (mqReduit.matches) return;

  const DEBUT = parseFloat(section.dataset.roues) || 0; // les roues prennent la suite du mur à partir d'ici
  const ARRIVEE = 0.235; // part du trajet où la première roue sort du noir
  const PASSAGE = 0.235; // part du trajet entre deux roues
  const ELAN = 440;      // degrés par unité de trajet : une roue tourne en arrivant et en repartant, jamais pendant qu'on la regarde
  const INCLINE = -15;   // on regarde les roues d'un peu au-dessus (degrés)

  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const sinus = t => 0.5 - Math.cos(Math.PI * t) / 2;
  const sort = t => 1 - Math.pow(1 - t, 3);
  const tour = a => ((a % 360) + 540) % 360 - 180; // angle ramené entre -180 et 180
  const DEG = 180 / Math.PI;

  /* ---------- les roues : chaque projet, et ses autres images en copies décoratives ---------- */
  const roues = [...racine.querySelectorAll('.roue')].map(el => {
    const ul = el.querySelector('.roue__pieces');
    const pieces = [];
    for (const li of [...ul.children]) {
      const a = li.querySelector('a');
      const img = li.querySelector('img');
      const projet = {
        num: li.querySelector('.piece__num').textContent,
        nom: li.querySelector('.piece__nom').textContent,
        type: li.querySelector('.piece__type').textContent,
        href: a.getAttribute('href'),
      };
      pieces.push({ li, projet, ratio: +img.getAttribute('width') / +img.getAttribute('height') });
      // les autres images du projet, à la suite : même lien, cachées aux lecteurs d'écran et au clavier
      for (const [src, w, h] of (li.dataset.plus || '').split(',').map(s => s.trim().split(/\s+/)).filter(x => x.length === 3)) {
        const copie = document.createElement('li');
        copie.className = 'piece piece--copie';
        copie.setAttribute('aria-hidden', 'true');
        const lien = document.createElement('a');
        lien.href = projet.href;
        lien.tabIndex = -1;
        const im = new Image(+w, +h);
        im.src = src; im.alt = ''; im.loading = 'lazy'; im.decoding = 'async';
        lien.append(im);
        copie.append(lien);
        ul.append(copie);
        pieces.push({ li: copie, projet, ratio: +w / +h });
      }
    }
    // les copies s'intercalent : un projet, puis le suivant, puis la deuxième image du premier…
    const ordre = [];
    const parProjet = new Map();
    for (const pc of pieces) { if (!parProjet.has(pc.projet)) parProjet.set(pc.projet, []); parProjet.get(pc.projet).push(pc); }
    const groupes = [...parProjet.values()];
    for (let i = 0; groupes.some(g => g[i]); i++) for (const g of groupes) if (g[i]) ordre.push(g[i]);
    for (const pc of ordre) ul.append(pc.li);
    return { el, ul, titre: el.querySelector('.roue__titre'), pieces: ordre, R: 0, off: 0, vit: 0, reste: 0, dos: [] };
  });
  const N = roues.length;
  const TENUE = (1 - ARRIVEE - (N - 1) * PASSAGE) / N; // part du trajet passée devant chaque roue
  const debut = k => ARRIVEE + k * (TENUE + PASSAGE);
  const centre = k => debut(k) + TENUE / 2;

  /* ---------- mise en place ---------- */
  let W = 0, H = 0, P = 1000, ECART = 0, HC = 0;

  const mise = () => {
    W = plateau.clientWidth; H = plateau.clientHeight;
    const mobile = mqMobile.matches;
    HC = mobile ? Math.min(190, H * 0.22) : Math.min(400, Math.max(240, H * 0.38)); // hauteur des images
    P = mobile ? 760 : 1150;
    plateau.style.perspective = `${P}px`;
    let Rmax = 0;
    for (const r of roues) {
      const gap = HC * 0.16;
      const larg = r.pieces.map(pc => HC * pc.ratio);
      const total = larg.reduce((s, w) => s + w + gap, 0);
      r.R = Math.max(total / (2 * Math.PI), W * (mobile ? 0.9 : 0.6));
      Rmax = Math.max(Rmax, r.R);
      let cumul = 0;
      r.pieces.forEach((pc, i) => {
        const w = larg[i];
        pc.angle = ((cumul + w / 2 - larg[0] / 2) / r.R) * DEG;
        cumul += w + gap;
        Object.assign(pc.li.style, {
          width: `${w}px`, height: `${HC}px`, marginLeft: `${-w / 2}px`, marginTop: `${-HC / 2}px`,
          transform: `rotateY(${pc.angle.toFixed(3)}deg) translateZ(${r.R.toFixed(1)}px)`,
        });
      });
      // le nom du thème, en très grand, au cœur de la roue : les images de devant passent devant, celles du fond derrière
      r.titre.style.transform = `translate(-50%, -50%) translateY(${(-HC * 0.62).toFixed(1)}px) rotateX(${-INCLINE}deg)`;
      r.titre.style.fontSize = `${Math.round(W * (mobile ? 0.23 : 0.2) * (1 + r.R / P))}px`;
    }
    ECART = Rmax * 2 + P * 0.5; // distance entre deux roues
  };

  /* ---------- état ---------- */
  let p = 0, cible = 0, mx = 0, my = 0, smx = 0, smy = 0;
  let visible = true, calme = 0, glisse = null, bloque = 0, active = -1, montre = null;
  let ouvert = false, pres = false, aTourne = false;

  const trajet = pr => {
    if (pr < ARRIVEE) return -1.5 * (1 - sort(pr / ARRIVEE));
    const q = pr - ARRIVEE;
    const k = Math.floor(q / (TENUE + PASSAGE));
    const reste = q - k * (TENUE + PASSAGE);
    if (k >= N - 1) return N - 1;
    return reste < TENUE ? k : k + sinus((reste - TENUE) / PASSAGE);
  };
  // la roue ne tourne avec le scroll qu'à l'approche et au départ ; devant elle, seul le visiteur la tourne
  const rotation = (r, k, pr) => r.off - (pr - clamp(pr, debut(k), debut(k) + TENUE)) * ELAN;

  const dessine = () => {
    const pr = clamp((p - DEBUT) / (1 - DEBUT));
    // caché par l'opacité, pas par visibility : les projets restent atteignables au clavier (le focus les amène face caméra)
    const cache = p <= 0.01;
    racine.style.opacity = cache ? '0' : '1';
    racine.style.pointerEvents = cache ? 'none' : 'auto'; // « auto » et non « » : la feuille de style les laisse inertes par défaut
    ouvert = !cache && pr > ARRIVEE * 0.5;
    if (cache) { pres = false; return null; } // rien à dessiner tant que les roues sont derrière le mur
    const c = trajet(pr);
    plateau.style.perspectiveOrigin = `${(50 + smx * 4).toFixed(2)}% ${(46 + smy * 4).toFixed(2)}%`;

    roues.forEach((r, k) => {
      const devant = (c - k) * ECART + P * 0.05; // profondeur du bord avant de la roue (un peu devant l'écran)
      const zc = devant - r.R;                 // profondeur de son centre
      const rot = rotation(r, k, pr);
      r.el.style.transform = `translate3d(0, ${(H * (mqMobile.matches ? -0.06 : -0.1)).toFixed(1)}px, ${zc.toFixed(1)}px) rotateX(${(INCLINE + smy * 2.5).toFixed(2)}deg)`;
      r.ul.style.transform = `rotateY(${rot.toFixed(3)}deg)`;
      // brouillard : ce qui est loin s'éteint dans le noir ; ce qui passe la caméra s'efface
      // et la roue suivante n'apparaît qu'en chemin : devant une roue, on ne voit qu'elle
      const seule = clamp(1 - Math.abs(c - k) * 1.05);
      const brume = z => seule * (z > P * 0.2 ? clamp(1 - (z - P * 0.2) / (P * 0.45)) : 1);
      const bt = brume(zc);
      r.titre.style.opacity = bt.toFixed(3);
      r.titre.style.visibility = bt < 0.01 ? 'hidden' : '';
      r.pieces.forEach((pc, i) => {
        const a = (pc.angle + rot) / DEG;
        const cos = Math.cos(a);
        const z = zc + r.R * cos;
        const lum = 0.28 + 0.72 * Math.pow((1 + cos) / 2, 1.3);
        const al = lum * brume(z);
        pc.li.style.opacity = al.toFixed(3);
        // les copies décoratives disparaissent tout à fait ; les vraies pièces gardent leur lien au clavier
        if (pc.li.classList.contains('piece--copie')) pc.li.style.visibility = al < 0.01 ? 'hidden' : '';
        else pc.li.style.pointerEvents = al < 0.01 ? 'none' : '';
        const dos = cos < 0;
        if (dos !== r.dos[i]) { r.dos[i] = dos; pc.li.classList.toggle('dos', dos); }
      });
    });

    // la roue devant soi : son nom dans les thèmes, le projet qui fait face en bas
    const k = clamp(Math.round(c), 0, N - 1);
    pres = pr > ARRIVEE * 0.75 && Math.abs(c - k) < 0.2;
    if (k !== active) { active = k; themes.forEach((t, i) => (i === k ? t.setAttribute('aria-current', 'true') : t.removeAttribute('aria-current'))); }
    tete.style.opacity = String(clamp((pr - ARRIVEE * 0.5) / (ARRIVEE * 0.5)));
    const r = roues[k];
    const rot = rotation(r, k, pr);
    let best = 0, bestA = 999;
    r.pieces.forEach((pc, i) => { const d = Math.abs(tour(pc.angle + rot)); if (d < bestA) { bestA = d; best = i; } });
    const pj = r.pieces[best].projet;
    if (pj !== montre) {
      montre = pj;
      face.querySelector('.face__num').textContent = pj.num;
      face.querySelector('.face__nom').textContent = pj.nom;
      face.querySelector('.face__type').textContent = pj.type;
      face.querySelector('.face__lien').href = pj.href;
    }
    face.classList.toggle('est-vue', pres);
    aide.classList.toggle('est-vue', pres && !aTourne); // l'indication reste jusqu'au premier tour donné
    return { pr, c, k, rot, best };
  };

  /* ---------- glisser pour tourner, puis la roue se cale sur un projet ---------- */
  const roueActive = () => roues[clamp(active, 0, N - 1)];
  plateau.addEventListener('pointerdown', e => {
    if (e.button !== 0 || !section.classList.contains('scene-active')) return;
    glisse = { x: e.clientX, y: e.clientY, t: performance.now(), parti: false, id: e.pointerId };
    const r = roueActive();
    r.vit = 0; r.off += r.reste; r.reste = 0; // on rattrape la roue où elle va
  });
  plateau.addEventListener('pointermove', e => {
    if (!glisse || e.pointerId !== glisse.id) return;
    if (e.pointerType === 'mouse' && !(e.buttons & 1)) return lache(e); // bouton relâché hors du plateau
    const dx = e.clientX - glisse.x, dy = e.clientY - glisse.y;
    if (!glisse.parti) {
      if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy)) return;
      glisse.parti = true; aTourne = true;
      plateau.setPointerCapture(e.pointerId);
      plateau.classList.add('glisse');
    }
    const r = roueActive();
    const t = performance.now();
    const d = (dx / r.R) * DEG;              // sous le doigt, la face avant suit 1:1
    r.off += d;
    r.vit = r.vit * 0.6 + (d / Math.max(1, t - glisse.t)) * 1000 * 0.4;
    glisse.x = e.clientX; glisse.y = e.clientY; glisse.t = t;
    calme = t; demande();
  });
  const lache = e => {
    if (!glisse || e.pointerId !== glisse.id) return;
    if (glisse.parti && performance.now() - glisse.t > 80) roueActive().vit = 0; // tenue immobile avant de lâcher : pas d'élan
    if (glisse.parti) {
      plateau.classList.remove('glisse');
      bloque = performance.now(); // le clic qui suit un glissé n'ouvre pas de projet
    }
    glisse = null; calme = performance.now(); demande();
  };
  plateau.addEventListener('click', e => { if (performance.now() - bloque < 350) { e.preventDefault(); e.stopPropagation(); } }, true);
  // écoutés sur la fenêtre : un bouton relâché ailleurs que sur le plateau termine aussi le glissé
  addEventListener('pointerup', lache);
  addEventListener('pointercancel', lache);
  plateau.addEventListener('dragstart', e => e.preventDefault()); // Firefox : pas de glisser-déposer du lien

  /* ---------- tourner de côté : trackpad, Maj + molette, flèches ---------- */
  // le geste garde son axe tant qu'il dure : un glissé latéral tourne la roue, un glissé vertical fait défiler la page
  let axe = 'y', axeT = 0, cran = 0;
  racine.addEventListener('wheel', e => {
    if (!ouvert || e.ctrlKey) return; // Ctrl + molette : le zoom du navigateur
    const u = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerWidth : 1;
    let dx = e.deltaX * u;
    const dy = e.deltaY * u;
    if (e.shiftKey && !dx) dx = dy; // Maj + molette, là où le système ne la change pas déjà en défilement latéral
    const t = performance.now();
    if (t - axeT > 160) { axe = Math.abs(dx) > Math.abs(dy) || (e.shiftKey && dx) ? 'x' : 'y'; cran = 0; }
    axeT = t;
    if (axe !== 'x') return;
    e.preventDefault(); // ni défilement, ni page précédente au glissé de deux doigts
    if (e.shiftKey) { // molette de souris : un cran, un projet
      cran += dx;
      if (Math.abs(cran) >= 60) { tourne(Math.sign(cran)); cran = 0; }
      return;
    }
    const r = roueActive();
    r.vit = 0;
    r.reste -= (dx / r.R) * DEG; // la face avant suit les doigts
    aTourne = true; calme = t; demande();
  }, { passive: false });

  // flèches : le projet voisin vient en face
  const tourne = sens => {
    const r = roueActive();
    const vise = rotation(r, active, clamp((p - DEBUT) / (1 - DEBUT))) + r.reste; // là où la roue va
    let i = 0, d = 999;
    r.pieces.forEach((pc, j) => { const e = Math.abs(tour(pc.angle + vise)); if (e < d) { d = e; i = j; } });
    const n = r.pieces.length;
    const suivant = r.pieces[(i + sens + n) % n];
    r.vit = 0;
    r.reste -= tour(suivant.angle + vise);
    aTourne = true; calme = performance.now(); demande();
  };
  addEventListener('keydown', e => {
    if (!pres || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
    if (e.target instanceof Element && e.target.closest('input, textarea, select, [contenteditable]')) return;
    e.preventDefault();
    tourne(e.key === 'ArrowRight' ? 1 : -1);
  });

  /* ---------- boucle ---------- */
  let raf = 0, avant = 0;
  const demande = () => { if (!raf && W) raf = requestAnimationFrame(boucle); };
  const boucle = maintenant => {
    raf = 0;
    const dt = avant ? Math.min(0.05, (maintenant - avant) / 1000) : 0;
    avant = maintenant;
    p += (cible - p) * (1 - Math.exp(-dt * 7));
    const b = 1 - Math.exp(-dt * 3.5);
    smx += (mx - smx) * b; smy += (my - smy) * b;
    let bouge = Math.abs(cible - p) > 2e-5 || Math.abs(mx - smx) + Math.abs(my - smy) > 2e-3;

    // élan après un glissé, puis calage en douceur sur le projet le plus proche quand tout est calme
    for (const r of roues) {
      if (glisse) continue;
      if (Math.abs(r.vit) > 4) { r.off += r.vit * dt; r.vit *= Math.exp(-dt * 3.2); bouge = true; }
      else r.vit = 0;
      // molette et flèches : la roue rejoint en douceur l'angle demandé
      if (Math.abs(r.reste) > 0.01) { const m = r.reste * (1 - Math.exp(-dt * 16)); r.off += m; r.reste -= m; bouge = true; }
      else { r.off += r.reste; r.reste = 0; }
    }
    const etat = visible ? dessine() : null;
    if (etat && !glisse && maintenant - calme > 450 && etat.pr > ARRIVEE && Math.abs(etat.c - etat.k) < 0.02) {
      const r = roues[etat.k];
      if (!r.vit && !r.reste) {
        const ecart = tour(r.pieces[etat.best].angle + etat.rot);
        if (Math.abs(ecart) > 0.05) { r.off -= ecart * (1 - Math.exp(-dt * 5)); bouge = true; }
      }
    }
    if (!glisse && maintenant - calme <= 450) bouge = true; // on attend la fin du calme pour caler la roue
    if (bouge) demande(); else avant = 0;
  };

  const course = () => section.offsetHeight - innerHeight;
  const progression = () => {
    const r = section.getBoundingClientRect();
    const c = course();
    cible = c > 0 && section.classList.contains('scene-active') ? clamp(-r.top / c) : 0;
  };
  const vers = k => section.offsetTop + (DEBUT + (1 - DEBUT) * centre(k)) * course();

  addEventListener('scroll', () => { progression(); calme = performance.now(); demande(); }, { passive: true });
  addEventListener('pointermove', e => {
    if (!mqSouris.matches || !visible) return;
    mx = (e.clientX / innerWidth) * 2 - 1; my = (e.clientY / innerHeight) * 2 - 1;
    demande();
  }, { passive: true });

  // les thèmes et « Voir les projets » mènent devant leur roue
  themes.forEach((t, k) => t.addEventListener('click', e => {
    if (!section.classList.contains('scene-active')) return;
    e.preventDefault();
    scrollTo({ top: vers(k), behavior: 'smooth' });
  }));
  document.querySelectorAll('a[href="#sites"]').forEach(a => a.addEventListener('click', e => {
    if (!section.classList.contains('scene-active')) return;
    e.preventDefault();
    // depuis la fin de la page (le studio), on saute directement : rejouer tout le trajet serait long
    const loin = Math.abs(vers(0) - scrollY) > innerHeight * 4;
    scrollTo({ top: vers(0), behavior: loin ? 'instant' : 'smooth' });
    if (loin) { progression(); p = cible; demande(); }
  }));
  // au clavier : le projet qui reçoit le focus vient se placer face à la caméra
  racine.addEventListener('focusin', e => {
    if (!section.classList.contains('scene-active') || !e.target.matches(':focus-visible')) return; // un clic de souris ne déplace rien
    if (tete.contains(e.target)) { // les thèmes : on entre dans les roues si on est encore devant le mur
      if (clamp((p - DEBUT) / (1 - DEBUT)) < ARRIVEE) { scrollTo({ top: vers(0), behavior: 'instant' }); progression(); p = cible; demande(); }
      return;
    }
    const li = e.target.closest('.piece');
    const k = roues.findIndex(r => r.el.contains(li));
    if (k < 0) return;
    const r = roues[k];
    const pc = r.pieces.find(x => x.li === li);
    scrollTo({ top: vers(k), behavior: 'instant' });
    progression(); p = cible;
    r.reste = 0;
    r.off -= tour(pc.angle + rotation(r, k, centre(k)));
    r.vit = 0; calme = performance.now(); demande();
  });

  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) demande(); }).observe(section);
  new ResizeObserver(() => { if (!W) return; mise(); progression(); demande(); }).observe(plateau);

  const demarre = () => {
    if (!section.classList.contains('scene-active')) return; // scene.js décide du mode ; sans travelling, la liste suffit
    face.hidden = false;
    aide.hidden = false;
    aide.textContent = 'Glisser de côté pour tourner, cliquer pour ouvrir';
    mise();
    // arrivée par une ancre (retour d'une page projet) : on se place directement devant la bonne roue
    // le navigateur fait son propre saut vers l'ancre au chargement : on se replace après lui
    const ancre = { '#sites': 0, '#roue-sites': 0, '#roue-identites': 1 }[location.hash];
    const place = () => { scrollTo({ top: vers(ancre), behavior: 'instant' }); progression(); p = cible; demande(); };
    if (ancre !== undefined) {
      place();
      // on se replace seulement si le visiteur n'a pas déjà commencé à défiler (chargement lent)
      let aBouge = false;
      const bouge = () => { aBouge = true; };
      for (const ev of ['wheel', 'touchstart', 'keydown']) addEventListener(ev, bouge, { once: true, passive: true });
      const replace = () => requestAnimationFrame(() => { if (!aBouge) place(); });
      if (document.readyState === 'complete') replace();
      else addEventListener('load', replace, { once: true });
    }
    progression(); p = cible; demande();
  };
  // scene.js pose « scene-active » au départ ; on attend qu'il l'ait fait
  if (section.classList.contains('scene-active')) demarre();
  else new MutationObserver((_, o) => { if (section.classList.contains('scene-active')) { o.disconnect(); demarre(); } })
    .observe(section, { attributes: true, attributeFilter: ['class'] });
})();
