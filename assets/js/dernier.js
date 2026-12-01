// « Dernier projet » : les logos suivent le défilement, dans les deux sens.
//   1. why arrive par la gauche et grandit ;
//   2. il se pose au centre, puis y ? arrive par la droite ;
//   3. la version empilée arrive par la gauche.
// Animations réduites : rien ne bouge, la composition finale reste affichée (dernier.css).
const section = document.querySelector('.dp');

if (section) {
  const piste = section.querySelector('.dp-piste');
  const logo = nom => {
    const li = section.querySelector(nom);
    return { image: li.querySelector('img'), legende: li.querySelector('p') };
  };
  const why = logo('.dp-principal');
  const symbole = logo('.dp-symbole');
  const empile = logo('.dp-empile');
  const calme = matchMedia('(prefers-reduced-motion: reduce)');

  // avancement de 0 à 1 entre deux repères, comptés en hauteurs d'écran
  const entre = (s, debut, fin) => Math.min(Math.max((s - debut) / (fin - debut), 0), 1);
  const sortie = k => 1 - (1 - k) ** 3;                                       // arrivée douce
  const allerRetour = k => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2); // déplacement à l'écran

  const poser = ({ image }, x, echelle, opacite) => {
    image.style.transform = `translate3d(${x}px, 0, 0) scale(${echelle})`;
    image.style.opacity = opacite;
  };

  const suivre = () => {
    enAttente = false;
    if (calme.matches) return;
    // 0 quand la scène se colle en haut de l'écran ; négatif pendant qu'elle monte
    const s = -piste.getBoundingClientRect().top / innerHeight;
    const largeur = innerWidth;

    // why : il grandit jusqu'à sa taille de mise en page (échelle 1, jamais au-delà : il reste net),
    // puis se resserre pour laisser la place aux deux autres
    const grandit = sortie(entre(s, -0.55, 0.6));
    const sePose = allerRetour(entre(s, 0.7, 1.05));
    const echelle = 0.26 + 0.74 * grandit - 0.14 * sePose;
    poser(why, -0.3 * largeur * (1 - grandit), echelle, entre(s, -0.55, -0.15));
    why.legende.style.opacity = entre(s, 0.95, 1.1);

    // y ? par la droite, la version empilée par la gauche
    const droite = sortie(entre(s, 0.9, 1.4));
    poser(symbole, 0.6 * largeur * (1 - droite), 1, entre(s, 0.9, 1.1));
    symbole.legende.style.opacity = entre(s, 1.3, 1.45);

    const gauche = sortie(entre(s, 1.35, 1.85));
    poser(empile, -0.6 * largeur * (1 - gauche), 1, entre(s, 1.35, 1.55));
    empile.legende.style.opacity = entre(s, 1.75, 1.9);
  };

  let enAttente = false;
  const demander = () => { if (!enAttente) { enAttente = true; requestAnimationFrame(suivre); } };

  const regler = () => {
    section.classList.toggle('dp-anime', !calme.matches);
    if (calme.matches) {
      for (const { image, legende } of [why, symbole, empile]) {
        image.style.transform = image.style.opacity = legende.style.opacity = '';
      }
    }
    suivre();
  };

  addEventListener('scroll', demander, { passive: true });
  addEventListener('resize', demander, { passive: true });
  calme.addEventListener('change', regler);
  regler();
}
