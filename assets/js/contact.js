// « Copier l'adresse » : affiché seulement si le presse-papiers est disponible.
// Au clic, le bouton dit « Adresse copiée » pendant 2 s (fondu court), puis revient.
const bouton = document.querySelector('[data-copier]');

if (bouton && navigator.clipboard) {
  const texte = bouton.querySelector('.ct-texte');
  const annonce = document.querySelector('.ct-annonce');
  const depart = texte.textContent;
  const calme = matchMedia('(prefers-reduced-motion: reduce)');
  let minuteur;

  const afficher = mot => {
    texte.textContent = mot;
    // un léger flou fond l'ancien et le nouveau mot en un seul changement, au lieu de deux textes qui se croisent
    const images = calme.matches ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, filter: 'blur(2px)' }, { opacity: 1, filter: 'blur(0)' }];
    texte.animate(images, { duration: 180, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' });
  };

  bouton.hidden = false;
  bouton.addEventListener('click', async () => {
    bouton.style.minWidth = `${bouton.offsetWidth}px`; // largeur figée : les boutons voisins ne bougent pas
    try {
      await navigator.clipboard.writeText(bouton.dataset.copier);
    } catch {
      return; // copie refusée : le lien mail reste là
    }
    clearTimeout(minuteur);
    afficher('Adresse copiée');
    annonce.textContent = 'Adresse copiée';
    minuteur = setTimeout(() => { afficher(depart); annonce.textContent = ''; }, 2000);
  });
}
