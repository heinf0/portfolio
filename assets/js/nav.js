// Header fixe, commun à toutes les pages.
// Il se cache quand on descend, revient dès qu'on remonte. Une fois le haut de page passé, c'est une
// matière translucide et floutée de la couleur de ce qu'il recouvre (noir, papier, aplat gris…) :
// le contenu passe dessous sans gêner la lecture. Transparent tout en haut.
// Le lien de la section en cours est marqué (aria-current) : on sait toujours où l'on est.
const nav = document.querySelector('.nav');

if (nav) {
  const menu = nav.querySelector('.nav-menu');
  const SEUIL = 8; // px de défilement avant de réagir : évite les tremblements
  let repere = scrollY;

  // Couleur sous le header : premier élément opaque (ou image) sous son milieu
  const ton = () => {
    const pile = document.elementsFromPoint(innerWidth / 2, nav.offsetHeight / 2);
    for (const el of pile) {
      if (nav.contains(el)) continue;
      if (el.matches('img, video')) return ['sombre', null];
      const [r, g, b, a = 1] = (getComputedStyle(el).backgroundColor.match(/[\d.]+/g) || []).map(Number);
      if (r === undefined || a < 0.5) continue;
      return [0.2126 * r + 0.7152 * g + 0.0722 * b > 140 ? 'clair' : 'sombre', [r, g, b]];
    }
    return ['sombre', null];
  };

  let dernierTon = -Infinity;
  const maj = (force = false) => {
    force = force === true; // appelé par un évènement : l'argument est l'évènement, pas un forçage
    const y = scrollY;
    const ecart = y - repere;
    const enHaut = y < 10;
    nav.classList.toggle('nav-fixe', !enHaut);
    if (enHaut || ecart < -SEUIL) {
      nav.classList.remove('nav-cachee');
    } else if (ecart > SEUIL && y > nav.offsetHeight && !nav.contains(document.activeElement) && !menu?.open) {
      nav.classList.add('nav-cachee');
    }
    if (enHaut || Math.abs(ecart) > SEUIL) repere = y;
    // la couleur recouverte ne change qu'en passant d'une section à l'autre : inutile de la relire à chaque image
    if (!force && Math.abs(y - dernierTon) < 24) return;
    dernierTon = y;
    const [t, rgb] = ton();
    nav.dataset.ton = t;
    if (rgb) {
      nav.style.setProperty('--nav-fond', `rgb(${rgb.join(' ')} / 0.72)`); // matière translucide
      nav.style.setProperty('--nav-fond-plein', `rgb(${rgb.join(' ')})`);  // menu ouvert, transparence réduite
    } else {
      nav.style.removeProperty('--nav-fond');
      nav.style.removeProperty('--nav-fond-plein');
    }
  };

  // Repérage : le lien de la section affichée au milieu de l'écran est marqué
  const liens = [...nav.querySelectorAll('a[href*="#"]')];
  const marquer = id => liens.forEach(lien => {
    if (id && lien.hash === '#' + id) lien.setAttribute('aria-current', 'location');
    else lien.removeAttribute('aria-current');
  });
  const sections = ['projets', 'a-propos', 'contact'].map(id => document.getElementById(id)).filter(Boolean);
  if (sections.length && 'IntersectionObserver' in window) {
    const visibles = new Set();
    const observateur = new IntersectionObserver(entrees => {
      for (const e of entrees) e.isIntersecting ? visibles.add(e.target.id) : visibles.delete(e.target.id);
      marquer(sections.map(s => s.id).filter(id => visibles.has(id)).pop());
    }, { rootMargin: '-45% 0px -50% 0px' }); // une bande au milieu de l'écran
    sections.forEach(s => observateur.observe(s));
  } else if (location.pathname.includes('/projets/')) {
    marquer('projets'); // page projet : on est dans « Projets »
  }

  addEventListener('scroll', maj, { passive: true }); // le navigateur l'envoie au plus une fois par image
  addEventListener('resize', () => maj(true), { passive: true });
  nav.addEventListener('focusin', () => nav.classList.remove('nav-cachee')); // au clavier, toujours visible
  // Menu mobile : le panneau s'ouvre depuis le bouton « Menu » (180 ms) et se referme quand on choisit une destination
  if (menu) {
    const panneau = menu.querySelector('nav');
    const calme = matchMedia('(prefers-reduced-motion: reduce)');
    menu.addEventListener('toggle', () => {
      if (!menu.open) return;
      const images = calme.matches ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, transform: 'scale(0.96)' }, { opacity: 1, transform: 'none' }];
      panneau.animate(images, { duration: calme.matches ? 150 : 180, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' });
    });
    menu.querySelectorAll('a').forEach(lien => lien.addEventListener('click', () => { menu.open = false; }));
  }
  maj(true);
}
