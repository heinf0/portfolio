// Raccourci de retour (toutes les pages) : une pastille en bas de l'écran, cachée tout en haut
// (ou avant l'élément nommé par data-apres) et sur le pied noir. Sans script, elle reste visible.
(() => {
  const raccourci = document.querySelector('.raccourci');
  if (!raccourci) return;
  const apres = raccourci.dataset.apres && document.querySelector(raccourci.dataset.apres);
  const pied = document.querySelector('.pied, .contact');
  let surPied = false;
  const seuil = () => (apres ? apres.getBoundingClientRect().top + scrollY : 0) + innerHeight * 0.5;
  // scènes qui occupent tout l'écran (data-sans-pastille) : la pastille couvrirait leur bas, elle attend la fin
  const scenes = [...document.querySelectorAll('[data-sans-pastille]')];
  const dansScene = () => scenes.some(el => {
    if (el.dataset.immersif && !el.matches(el.dataset.immersif)) return false;
    const r = el.getBoundingClientRect();
    return r.top <= 0 && r.bottom > innerHeight * 0.5;
  });
  const maj = () => {
    const cache = scrollY < seuil() || surPied || dansScene();
    raccourci.classList.toggle('est-cache', cache);
    raccourci.inert = cache; // cachée, elle sort aussi du parcours au clavier
  };
  if (pied) new IntersectionObserver(([e]) => { surPied = e.isIntersecting; maj(); }).observe(pied);
  addEventListener('scroll', maj, { passive: true });
  addEventListener('resize', maj);
  maj();
})();

// Barre et logo : en haut de page, la barre est posée comme d'habitude. Dès qu'on descend, elle se
// cache et seul le logo why reste (logo fixe, site.css) ; elle revient, sur fond blanc, dès qu'on remonte.
// Dans les scènes immersives (data-immersif : le sélecteur que la section doit remplir pour l'être,
// par exemple quand l'animation tourne), elle ne revient pas : les roues ont leur propre ligne en haut,
// la barre la cacherait. Seul le logo reste.
(() => {
  const barre = document.querySelector('.barre');
  if (!barre) return;
  const html = document.documentElement;
  html.classList.add('barre-suit');
  const immersifs = [...document.querySelectorAll('[data-immersif]')];
  const dansImmersif = () => immersifs.some(el => {
    if (!el.matches(el.dataset.immersif)) return false;
    const r = el.getBoundingClientRect();
    return r.top <= 0 && r.bottom > 80;
  });
  let avant = scrollY;
  const maj = () => {
    const y = scrollY;
    const haut = y < 40;
    html.classList.toggle('descendu', !haut);
    barre.classList.toggle('est-visible', !haut);
    if (haut) { barre.classList.remove('est-cachee'); avant = y; return; }
    if (dansImmersif()) { barre.classList.add('est-cachee'); avant = y; return; }
    if (Math.abs(y - avant) < 8) return; // les petits mouvements ne la font pas clignoter
    barre.classList.toggle('est-cachee', y > avant);
    avant = y;
  };
  if (scrollY >= 40) barre.classList.add('est-cachee');
  // au clavier, la barre revient dès qu'un de ses liens prend le focus
  barre.addEventListener('focusin', () => barre.classList.remove('est-cachee'));
  addEventListener('scroll', maj, { passive: true });
  maj();
})();

// Menu mobile : ouverture par le haut, liens dans la moitié basse de l'écran.
// Sans ce script, le bouton reste caché et les liens restent dans la barre (voir site.css).
(() => {
  const bouton = document.querySelector('.barre__menu');
  const menu = document.getElementById('menu');
  const contenu = document.getElementById('contenu');
  if (!bouton || !menu) return;

  bouton.hidden = false;
  let fin = 0;

  const ouvrir = () => {
    clearTimeout(fin);
    menu.hidden = false;
    menu.getBoundingClientRect(); // part de l'état fermé avant la transition
    menu.dataset.etat = 'ouvert';
    bouton.setAttribute('aria-expanded', 'true');
    bouton.textContent = 'Fermer';
    document.documentElement.classList.add('menu-ouvert');
    if (contenu) contenu.inert = true;
    menu.querySelector('a').focus({ preventScroll: true });
  };

  const fermer = (rendreFocus = true) => {
    if (menu.dataset.etat !== 'ouvert') return;
    menu.dataset.etat = 'ferme';
    bouton.setAttribute('aria-expanded', 'false');
    bouton.textContent = 'Menu';
    document.documentElement.classList.remove('menu-ouvert');
    if (contenu) contenu.inert = false;
    if (rendreFocus) bouton.focus({ preventScroll: true });
    const cacher = () => { if (menu.dataset.etat === 'ferme') { menu.hidden = true; delete menu.dataset.etat; } };
    fin = setTimeout(cacher, 400); // la fermeture dure 200 ms (site.css)
  };

  bouton.addEventListener('click', () => (menu.dataset.etat === 'ouvert' ? fermer() : ouvrir()));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') fermer(); });
  // « Le studio » et « Contact » ferment le menu puis descendent à leur section
  menu.addEventListener('click', e => { if (e.target.closest('a[href^="#"]')) fermer(false); });
  // retour à la mise en page ordinateur : le menu n'a plus lieu d'être
  matchMedia('(min-width: 768px)').addEventListener('change', e => { if (e.matches) fermer(false); });
  // retour arrière depuis une autre page : le menu ne doit pas rester ouvert
  addEventListener('pageshow', e => { if (e.persisted) fermer(false); });

  // focus gardé dans le menu et la barre pendant qu'il est ouvert
  document.addEventListener('focusin', e => {
    if (menu.dataset.etat === 'ouvert' && !menu.contains(e.target) && !e.target.closest('.barre')) menu.querySelector('a').focus();
  });
})();
