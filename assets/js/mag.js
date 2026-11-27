// Portfolio N°01 : ouverture et fermeture du magazine, navigation, vidéos, agrandissement, justification.
const root = document.documentElement;

// Même seuil que le CSS : en dessous, pages empilées.
const desk = matchMedia('(min-width: 1101px), (min-width: 761px) and (orientation: landscape)');
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const sections = [...document.querySelectorAll('main > .s')];
const folioNow = document.querySelector('.folio-now');

// Pages empilées : les sections jamais affichées n'ont qu'une hauteur estimée et grandissent pendant
// le défilement doux, d'où un recalage à l'arrivée (abandonné dès que l'utilisateur reprend la main).
addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]');
  if (!a || desk.matches || a.hash.length < 2) return;
  const cible = a.hash === '#sommaire' ? document.querySelector('.p-edito')
    : a.hash === '#quatrieme' ? document.querySelector('.p-back') : document.getElementById(a.hash.slice(1));
  if (!cible) return;
  e.preventDefault();
  history.pushState(null, '', a.hash);
  let essais = 0, avant = -1;
  const lacher = () => { essais = 9; };
  addEventListener('touchstart', lacher, { once: true, passive: true });
  addEventListener('wheel', lacher, { once: true, passive: true });
  const arrivee = () => {
    if (scrollY !== avant) { avant = scrollY; setTimeout(arrivee, 120); return; }
    const ecart = cible.getBoundingClientRect().top - parseFloat(getComputedStyle(cible).scrollMarginTop);
    if (Math.abs(ecart) > 2 && essais++ < 4) { avant = -1; cible.scrollIntoView({ block: 'start' }); setTimeout(arrivee, 120); }
  };
  cible.scrollIntoView({ block: 'start' });
  setTimeout(arrivee, 120);
});

const seen = new IntersectionObserver(entries => {
  for (const e of entries) {
    if (!e.isIntersecting) continue;
    folioNow.textContent = e.target.dataset.folio || '';
  }
}, { rootMargin: '-45% 0px -45% 0px' });
sections.forEach(s => seen.observe(s));

// Flèches : double page précédente ou suivante.
const stops = () => sections.flatMap(s => s.classList.contains('book') ? [s.offsetTop, s.offsetTop + innerHeight] : [s.offsetTop]);
addEventListener('keydown', e => {
  if (!desk.matches || lb.open || e.altKey || e.metaKey || e.ctrlKey) return;
  const dir = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
  if (!dir) return;
  e.preventDefault();
  const list = stops();
  const i = list.findIndex(y => y > scrollY + 4);
  const at = i === -1 ? list.length - 1 : i - 1;
  scrollTo({ top: list[Math.min(list.length - 1, Math.max(0, at + dir))], behavior: reduce.matches ? 'auto' : 'smooth' });
});

// ---------- Fond : le halo prend les couleurs de la double page au milieu de l'écran ----------
const halos = [...document.querySelectorAll('.halo i')];
let teinteActuelle = '', calque = 0, attenteHalo = 0;
const eclairer = () => {
  attenteHalo = 0;
  const milieu = innerHeight / 2;
  let page = sections[0];
  for (const s of sections) { if (s.getBoundingClientRect().top > milieu) break; page = s; }
  let teinte = page.dataset.halo;
  // couverture et fin : la seconde teinte arrive quand le magazine a tourné (ou, sur téléphone, avec la seconde face)
  if (page.dataset.haloVerso && (desk.matches ? -page.getBoundingClientRect().top >= milieu : page.querySelector('.verso').getBoundingClientRect().top <= milieu)) teinte = page.dataset.haloVerso;
  if (!halos.length || !teinte || teinte === teinteActuelle) return;
  teinteActuelle = teinte;
  calque = 1 - calque;
  const [gauche, droite] = teinte.split(' ');
  halos[calque].style.setProperty('--g', gauche);
  halos[calque].style.setProperty('--dr', droite);
  halos[calque].classList.add('on');
  halos[1 - calque].classList.remove('on');
};
const suivreHalo = () => { attenteHalo ||= requestAnimationFrame(eclairer); };
addEventListener('scroll', suivreHalo, { passive: true });
addEventListener('resize', suivreHalo);
eclairer();

// ---------- Vidéos des concepts ----------
// Chargées à l'approche, lues quand visibles. Animations réduites ou économie de données : rien avant le clic.
const calmeVideo = reduce.matches || !!navigator.connection?.saveData;
document.querySelectorAll('.cn-video').forEach(v => {
  const bouton = v.parentElement.querySelector('.cn-lecture');
  let voulue = !calmeVideo, visible = false;
  const charger = () => {
    if (v.dataset.affiche) { v.poster = v.dataset.affiche; delete v.dataset.affiche; }
    if (!calmeVideo && v.dataset.src) { v.src = v.dataset.src; delete v.dataset.src; v.preload = 'auto'; }
  };
  const regler = () => {
    if (visible && voulue) { if (v.dataset.src) { v.src = v.dataset.src; delete v.dataset.src; } v.play().catch(() => { voulue = false; regler(); }); }
    else v.pause();
    bouton.querySelector('.cn-nom').textContent = voulue ? 'Pause' : 'Lire la vidéo';
    bouton.classList.toggle('arret', !voulue);
  };
  new IntersectionObserver((es, o) => { if (es.some(e => e.isIntersecting)) { charger(); o.disconnect(); } }, { rootMargin: '60% 0px' }).observe(v);
  new IntersectionObserver(es => es.forEach(e => {
    const avant = visible;
    visible = e.intersectionRatio >= .5;
    if (visible && !avant) { charger(); if (v.readyState) v.currentTime = 0; }
    regler();
  }), { threshold: [0, .5, 1] }).observe(v);
  const basculer = () => { voulue = !voulue; regler(); };
  bouton.addEventListener('click', basculer);
  v.addEventListener('click', basculer);
  const avance = v.parentElement.querySelector('.cn-avance');
  const suivre = () => {
    avance.style.transform = `scaleX(${v.duration ? (v.currentTime / v.duration).toFixed(4) : 0})`;
    if (!v.paused) requestAnimationFrame(suivre);
  };
  v.addEventListener('play', () => requestAnimationFrame(suivre));
  v.addEventListener('seeked', suivre);
  regler();
});

// ---------- Repère de défilement ----------
const suite = document.querySelector('.suite');
if (suite) {
  const fil = suite.querySelector('.suite-piste i'), mot = suite.querySelector('.suite-mot');
  let prevu = false;
  const avancer = () => {
    prevu = false;
    const p = Math.min(1, Math.max(0, scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight)));
    fil.style.transform = `scaleY(${Math.max(.04, p).toFixed(4)})`;
    const fin = p > .985;
    if (fin === suite.classList.contains('fin')) return;
    suite.classList.toggle('fin', fin);
    mot.textContent = fin ? 'Début' : 'Défiler';
    suite.setAttribute('aria-label', fin ? 'Revenir au début' : 'Continuer la lecture');
  };
  const demander = () => { if (!prevu) { prevu = true; requestAnimationFrame(avancer); } };
  addEventListener('scroll', demander, { passive: true });
  addEventListener('resize', demander);
  suite.addEventListener('click', () => {
    const cible = suite.classList.contains('fin') ? 0 : stops().find(y => y > scrollY + 4) ?? document.documentElement.scrollHeight;
    scrollTo({ top: cible, behavior: reduce.matches ? 'auto' : 'smooth' });
  });
  avancer();
}

// ---------- Agrandissement (FLIP depuis la vignette) ----------
const lb = document.createElement('dialog');
lb.className = 'lb';
lb.setAttribute('aria-label', 'Image agrandie');
const veil = Object.assign(document.createElement('div'), { className: 'veil' });
const big = Object.assign(document.createElement('img'), { alt: '' });
const fermeture = Object.assign(document.createElement('button'), { className: 'close', type: 'button', textContent: 'Fermer' });
const caption = document.createElement('p');
lb.append(veil, big, fermeture, caption);
document.body.append(lb);
const ease = 'cubic-bezier(.23, 1, .32, 1)';
let from = null, closing = false;

const flipFrom = () => {
  const a = from.getBoundingClientRect(), b = big.getBoundingClientRect();
  return `translate(${a.left - b.left}px, ${a.top - b.top}px) scale(${a.width / b.width}, ${a.height / b.height})`;
};

document.addEventListener('click', e => {
  const link = e.target.closest('a.zoom');
  if (!link || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
  e.preventDefault();
  const thumb = link.querySelector('img');
  from = thumb;
  big.src = thumb.currentSrc || thumb.src;
  big.width = thumb.naturalWidth || thumb.width;
  big.height = thumb.naturalHeight || thumb.height;
  big.alt = thumb.alt;
  caption.textContent = thumb.alt;
  lb.showModal();
  closing = false;
  const hd = new Image();
  hd.src = link.dataset.hd && /\.avif$/.test(thumb.currentSrc) ? link.dataset.hd : link.href;
  hd.decode().then(() => { if (lb.open && from === thumb) big.src = hd.src; }, () => {});
  if (reduce.matches) {
    lb.animate({ opacity: [0, 1] }, { duration: 180, easing: 'ease' });
    return;
  }
  big.animate({ transform: [flipFrom(), 'none'] }, { duration: 380, easing: ease });
  veil.animate({ opacity: [0, 1] }, { duration: 300, easing: 'ease' });
  caption.animate({ opacity: [0, 1] }, { duration: 200, delay: 180, easing: 'ease', fill: 'backwards' });
});

const shut = () => {
  if (closing || !lb.open) return;
  closing = true;
  const done = () => { lb.close(); closing = false; };
  if (reduce.matches || !from || !from.isConnected) {
    lb.animate({ opacity: [1, 0] }, { duration: 150, easing: 'ease' }).finished.then(done);
    return;
  }
  caption.animate({ opacity: [1, 0] }, { duration: 100, easing: 'ease', fill: 'forwards' });
  veil.animate({ opacity: [1, 0] }, { duration: 260, easing: 'ease', fill: 'forwards' });
  big.animate({ transform: ['none', flipFrom()] }, { duration: 280, easing: ease, fill: 'forwards' }).finished.then(done);
};
lb.addEventListener('click', shut);
lb.addEventListener('cancel', e => { e.preventDefault(); shut(); });
lb.addEventListener('close', () => { lb.getAnimations({ subtree: true }).forEach(a => a.cancel()); big.removeAttribute('src'); });

// ---------- Justification ----------
// Pour chaque paragraphe, on garde la retouche d'approche imperceptible qui régularise le mieux les espaces.
const paragraphes = [...document.querySelectorAll('.body > p, p.body, .lead')];
const approches = [0, -.004, .004, -.008, .008, -.012, .012, -.016, .016, -.02, .02];

const defaut = p => {
  const range = document.createRange(), walker = document.createTreeWalker(p, NodeFilter.SHOW_TEXT), mots = [];
  for (let n; (n = walker.nextNode());) {
    for (const m of n.data.matchAll(/[^ \t\n]+/g)) {
      range.setStart(n, m.index); range.setEnd(n, m.index + m[0].length);
      for (const r of range.getClientRects()) mots.push({ r, espace: n.data[m.index - 1] === ' ' || (!m.index && /\s$/.test(n.previousSibling?.textContent || '')) });
    }
  }
  const corps = parseFloat(getComputedStyle(p).fontSize);
  let score = 0;
  for (let i = 1; i < mots.length; i++) {
    const a = mots[i - 1].r, b = mots[i].r;
    // même ligne uniquement ; la lettrine est ignorée
    if (!mots[i].espace || Math.abs((a.top + a.bottom) - (b.top + b.bottom)) > corps || a.height > corps * 2) continue;
    score += Math.max(0, (b.left - a.right) / corps - .34) ** 2;
  }
  return { score, hauteur: p.getBoundingClientRect().height };
};

const composer = (liste = paragraphes) => {
  if (!liste.length) return;
  root.classList.add('mesure');
  for (const p of liste) {
    p.style.letterSpacing = '';
    if (!p.offsetWidth) continue;
    const base = defaut(p);
    let choix = 0, meilleur = base.score;
    for (const a of approches.slice(1)) {
      p.style.letterSpacing = `${a}em`;
      const essai = defaut(p);
      // à qualité égale, la plus petite retouche ; jamais de ligne supplémentaire
      if (essai.hauteur <= base.hauteur + 1 && essai.score + Math.abs(a) * .4 < meilleur) { meilleur = essai.score + Math.abs(a) * .4; choix = a; }
    }
    p.style.letterSpacing = choix ? `${choix}em` : '';
  }
  root.classList.remove('mesure');
};

const aComposer = new Set(paragraphes);
const proches = new IntersectionObserver(entries => {
  const lot = entries.filter(e => e.isIntersecting && aComposer.has(e.target)).map(e => e.target);
  lot.forEach(p => aComposer.delete(p));
  composer(lot);
}, { rootMargin: '100% 0px' });
document.fonts.ready.then(() => paragraphes.forEach(p => proches.observe(p)));
let largeur = innerWidth, hauteurVue = innerHeight, attente;
addEventListener('resize', () => {
  // sur mobile, la barre d'adresse fait varier la hauteur : seule la largeur compte
  if (innerWidth === largeur && (!desk.matches || innerHeight === hauteurVue)) return;
  largeur = innerWidth; hauteurVue = innerHeight;
  clearTimeout(attente);
  attente = setTimeout(() => {
    const deja = paragraphes.filter(p => !aComposer.has(p));
    composer(deja);
  }, 200);
});

// ---------- Ouverture et fermeture ----------
// La feuille tourne autour de la reliure en se courbant, éclairée d'en haut à gauche, avec son ombre portée.
// Pendant le mouvement elle est faite de bandes clonées de la page ; au repos ce sont les vraies pages.
const BANDES = 4;
const LEVER = 7, POSER = 6;  // courbure entre bandes (degrés), au lever et à la pose
const LAMPE = [-.35, .94];  // direction de la lumière (x, z)
const PENTE = .37;  // décalage de l'ombre portée par px de hauteur
const AMBIANTE = .46;  // lumière ambiante
const RAD = Math.PI / 180;
const borne = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));
const lisse = t => t * t * (3 - 2 * t);
const REPOS = AMBIANTE + (1 - AMBIANTE) * LAMPE[1];
// assombrissement d'une face inclinée de a degrés (0 : recto à plat, 180 : verso à plat)
const ombre = (a, verso) => {
  const n = (-LAMPE[0] * Math.sin(a * RAD) + LAMPE[1] * Math.cos(a * RAD)) * (verso ? -1 : 1);
  return borne(1 - (AMBIANTE + (1 - AMBIANTE) * Math.max(0, n)) / REPOS, 0, .8);
};
const teinte = s => `rgb(16 12 8 / ${s.toFixed(3)})`;
// la courbure s'inverse après la verticale : la feuille n'est jamais vue par la tranche
const courbure = e => e < .62 ? LEVER * Math.sin(Math.PI * e / .62) : -POSER * Math.sin(Math.PI * (e - .62) / .38);

const livres = [
  { el: document.querySelector('.ouvrir'), angles: [0, 177.6], pan: [-25, 0], folios: ['Couv.', 'p.02'],
    voirPli: a => borne((a - 120) / 57.6), voirPose: a => borne((a - 140) / 37.6) },
  { el: document.querySelector('.fermer'), angles: [2.4, 180], pan: [0, 25], folios: ['p.32', '4e'],
    voirPli: a => borne((62 - a) / 59.6), voirPose: a => borne((40 - a) / 37.6) },
].filter(l => l.el);

for (const l of livres) {
  l.sheet = l.el.querySelector('.sheet');
  l.sp = l.sheet.querySelector(':scope > .sp');
  l.recto = l.sp.querySelector(':scope > .recto');
  l.verso = l.sp.querySelector(':scope > .verso');
  for (const nom of ['pose', 'pli', 'portee', 'feuille']) {
    l[nom] = document.createElement('div');
    l[nom].className = nom;
    l[nom].setAttribute('aria-hidden', 'true');
    l.sp.append(l[nom]);
  }
  l.feuille.inert = true;
}

const construire = l => {
  const enAttente = paragraphes.filter(p => l.el.contains(p) && aComposer.has(p));
  enAttente.forEach(p => aComposer.delete(p));
  composer(enAttente);
  l.feuille.replaceChildren();
  const W = l.sp.offsetWidth / 2, S = W / BANDES;
  const modele = l.sp.cloneNode(true);
  modele.querySelectorAll(':scope > :not(.pg)').forEach(n => n.remove());
  modele.querySelectorAll('[id]').forEach(n => n.removeAttribute('id'));
  modele.querySelectorAll('img').forEach(i => { i.loading = 'eager'; });
  modele.style.width = `${2 * W}px`;
  modele.style.height = `${l.sp.offsetHeight}px`;
  const faces = [['.recto', k => W + k * S], ['.verso', k => W - (k + 1) * S]];
  l.bandes = Array.from({ length: BANDES }, (_, k) => faces.map(([face, x]) => {
    const bande = document.createElement('div');
    bande.className = 'bande';
    bande.style.width = `${S + 1}px`;  // 1 px de recouvrement entre bandes
    const copie = modele.cloneNode(true);
    copie.style.left = `${-x(k)}px`;
    for (const pg of copie.children) if (!pg.matches(face)) { pg.replaceChildren(); pg.classList.add('hors'); }
    const lumiere = document.createElement('i');
    bande.append(copie, lumiere);
    l.feuille.append(bande);
    return { bande, lumiere };
  }));
  Object.assign(l, { W, S });
};

const courber = (l, a, e) => {
  if (!l.bandes) construire(l);
  const { W, S } = l, c = reduce.matches ? 0 : courbure(e);
  const angles = l.bandes.map((_, k) => borne(a + k * c, 0, 180));
  // inclinaison moyenne aux jointures : lumière continue d'une bande à l'autre
  const j = [...angles.map((ak, k) => k ? (angles[k - 1] + ak) / 2 : ak), angles.at(-1)];
  let x = 0, z = 0, loin = 0, haut = 0;
  angles.forEach((ak, k) => {
    const [recto, verso] = l.bandes[k];
    const place = `translate3d(${x.toFixed(2)}px, 0, ${z.toFixed(2)}px) rotateY(${(-ak).toFixed(3)}deg)`;
    recto.bande.style.transform = place;
    verso.bande.style.transform = `${place} translateX(${S.toFixed(2)}px) rotateY(180deg)`;
    recto.lumiere.style.background = `linear-gradient(90deg, ${teinte(ombre(j[k]))}, ${teinte(ombre(j[k + 1]))})`;
    verso.lumiere.style.background = `linear-gradient(90deg, ${teinte(ombre(j[k + 1], true))}, ${teinte(ombre(j[k], true))})`;
    x += S * Math.cos(ak * RAD);
    z += S * Math.sin(ak * RAD);
    loin = Math.max(loin, x + PENTE * z);
    haut = Math.max(haut, z);
  });
  l.portee.style.transform = `scaleX(${borne(loin / W, 0, 1.2).toFixed(4)})`;
  l.portee.style.opacity = borne(1 - .55 * haut / W).toFixed(3);
};

const poser = l => {
  const r = l.el.getBoundingClientRect();
  const p = borne(-r.top / (r.height - innerHeight));
  const e = reduce.matches ? +(p >= .5) : lisse(borne((p - .04) / .92));
  const etat = e === 0 ? 'avant' : e === 1 ? 'apres' : 'pendant';
  if (etat !== l.etat) {
    if (reduce.matches && l.etat) l.sheet.animate({ opacity: [.25, 1] }, { duration: 260, easing: 'ease-out' });
    l.etat = l.el.dataset.etat = etat;
    l.recto.inert = etat !== 'avant';
    l.verso.inert = etat !== 'apres';
  }
  const folio = l.folios[+(e > .5)];
  if (folio !== l.el.dataset.folio) {
    l.el.dataset.folio = folio;
    if (r.top < innerHeight / 2 && r.bottom > innerHeight / 2) folioNow.textContent = folio;
  }
  if (e === l.e) return;
  l.e = e;
  const a = l.angles[0] + (l.angles[1] - l.angles[0]) * e;
  l.sheet.style.transform = `translateX(${(l.pan[0] + (l.pan[1] - l.pan[0]) * e).toFixed(3)}%)`;
  l.pli.style.opacity = l.voirPli(a).toFixed(3);
  l.pose.style.opacity = l.voirPose(a).toFixed(3);
  if (etat === 'pendant') courber(l, a, e);
};

let image = 0;
const animer = () => { image = 0; if (desk.matches) livres.forEach(poser); };
const remettre = () => {
  for (const l of livres) {
    l.e = l.etat = undefined;
    l.sheet.style.transform = '';
    l.recto.inert = l.verso.inert = false;
  }
};
const refaire = () => {
  if (!desk.matches) return remettre();
  livres.forEach(l => { construire(l); l.e = undefined; });
  animer();
};
addEventListener('scroll', () => { image ||= requestAnimationFrame(animer); }, { passive: true });
let attenteLivres;
addEventListener('resize', () => { clearTimeout(attenteLivres); attenteLivres = setTimeout(refaire, 250); });
desk.addEventListener('change', refaire);
reduce.addEventListener('change', () => { livres.forEach(l => { l.e = undefined; }); animer(); });
if (desk.matches) animer(); else remettre();
document.fonts.ready.then(() => { if (desk.matches) livres.forEach(l => l.bandes || construire(l)); });
