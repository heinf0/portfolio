// Révélation au défilement, une seule fois par élément (styles dans site.css) :
//   data-revele="titre"   : chaque .masque monte derrière son masque, comme le nom du hero
//   data-revele="cascade" : les enfants arrivent l'un après l'autre (liste de projets, compétences…)
//   data-revele="etape"   : le texte d'une étape, puis son image
// Ce qui est déjà à l'écran au chargement n'est jamais caché ; sans JavaScript, tout reste visible.
const cibles = [...document.querySelectorAll('[data-revele]')];

if ('IntersectionObserver' in window && cibles.length) {
  const observateur = new IntersectionObserver(entrees => {
    for (const entree of entrees) {
      if (!entree.isIntersecting) continue;
      entree.target.classList.remove('attente');
      observateur.unobserve(entree.target);
    }
  }, { rootMargin: '0px 0px -12% 0px' });

  for (const el of cibles) {
    if (el.getBoundingClientRect().top < innerHeight * 0.88) continue;
    const enfants = el.dataset.revele === 'titre' ? el.querySelectorAll('.masque') : el.children;
    // rang de chaque enfant pour l'écart entre eux, plafonné : les suivants arrivent ensemble
    [...enfants].forEach((enfant, i) => enfant.style.setProperty('--i', Math.min(i, 5)));
    el.classList.add('attente');
    observateur.observe(el);
  }
}
