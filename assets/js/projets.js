// Maquettes fonctionnelles : au survol de la ligne, l'aperçu lance la vidéo du site (muette).
// Ordinateur seulement, jamais avec « réduire les animations ». La vidéo n'est chargée qu'au premier survol.
const pointeurFin = matchMedia('(hover: hover) and (pointer: fine)');
const calme = matchMedia('(prefers-reduced-motion: reduce)');

// Transition vers la page projet : seul le titre cliqué porte le nom partagé avec le h1 d'arrivée
// (deux éléments du même nom sur une page annuleraient la transition).
for (const lien of document.querySelectorAll('a.projet')) {
  lien.addEventListener('click', () => {
    for (const titre of document.querySelectorAll('.projet .titre')) titre.style.viewTransitionName = '';
    lien.querySelector('.titre').style.viewTransitionName = 'titre-projet';
  });
}

for (const projet of document.querySelectorAll('.projet[data-video]')) {
  let video;

  projet.addEventListener('pointerenter', () => {
    if (!pointeurFin.matches || calme.matches) return;
    if (!video) {
      video = document.createElement('video');
      Object.assign(video, { src: projet.dataset.video, muted: true, loop: true, playsInline: true });
      video.setAttribute('aria-hidden', 'true');
      projet.querySelector('.apercu').append(video);
    }
    video.currentTime = 0;
    video.play().then(() => video.classList.add('lit')).catch(() => {});
  });

  projet.addEventListener('pointerleave', () => {
    if (!video) return;
    video.classList.remove('lit');
    video.pause();
  });
}
