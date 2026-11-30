// Page projet : la vidéo du site.
// Ordinateur : elle grandit avec le défilement jusqu'au plein écran et se lance, muette.
// Mobile : elle se lance quand elle arrive à l'écran. Animations réduites : seulement le bouton.
const film = document.querySelector('.film');

if (film) {
  const cadre = film.querySelector('.film-cadre');
  const video = film.querySelector('video');
  const lire = film.querySelector('.film-lire');
  const pause = film.querySelector('.film-pause');
  const grandit = matchMedia('(min-width: 761px) and (prefers-reduced-motion: no-preference)');
  const calme = matchMedia('(prefers-reduced-motion: reduce)');
  let arretVoulu = false; // l'utilisateur a mis en pause : on ne relance pas tout seul
  let auto = false;       // lancée par le défilement, donc arrêtée par lui aussi

  const jouer = () => video.play().then(() => { lire.hidden = true; pause.hidden = false; }).catch(() => {});
  const arreter = () => { video.pause(); pause.hidden = true; lire.hidden = false; auto = false; };

  lire.addEventListener('click', () => { arretVoulu = false; auto = false; jouer(); });
  pause.addEventListener('click', () => { arretVoulu = true; arreter(); });

  let enAttente = false;
  const suivre = () => {
    enAttente = false;
    if (!grandit.matches) { cadre.style.removeProperty('--s'); return; }
    const s0 = 1 - 80 / innerWidth; // taille de départ : la largeur de la page moins ses marges
    const p = Math.min(Math.max(-film.getBoundingClientRect().top / innerHeight, 0), 1);
    cadre.style.setProperty('--s', s0 + (1 - s0) * p);
    if (p > 0 && video.paused && !arretVoulu) { auto = true; jouer(); }
    if (p === 0 && auto) arreter();
  };
  addEventListener('scroll', () => { if (!enAttente) { enAttente = true; requestAnimationFrame(suivre); } }, { passive: true });
  addEventListener('resize', suivre);
  suivre();

  new IntersectionObserver(([entree]) => {
    if (!entree.isIntersecting) { if (!video.paused) arreter(); return; }
    if (!grandit.matches && !calme.matches && !arretVoulu) { auto = true; jouer(); }
  }, { threshold: 0.5 }).observe(cadre);
}

// « Projet suivant → » : le titre glisse jusqu'au grand titre de la page suivante.
// Le h1 de cette page cède son nom de transition : un seul élément peut le porter.
const suivant = document.querySelector('.suite-titre');
suivant?.addEventListener('click', () => {
  const titre = document.querySelector('.pp-titre h1');
  if (titre) titre.style.viewTransitionName = 'none';
  suivant.style.viewTransitionName = 'titre-projet';
});
