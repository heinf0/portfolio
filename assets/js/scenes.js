// Scènes au défilement des pages projet (styles : scenes.css). Elles suivent le défilement dans les deux sens.
// Animations réduites : .sc-on n'est pas posée, les scènes restent des mises en page fixes.
const scenes = [...document.querySelectorAll('[data-scene]')];

if (scenes.length) {
  const racine = document.documentElement;
  const calme = matchMedia('(prefers-reduced-motion: reduce)');
  const large = matchMedia('(min-width: 761px)');
  const paysage = matchMedia('(min-width: 761px) and (min-aspect-ratio: 6/5)');

  const entre = (s, debut, fin) => Math.min(Math.max((s - debut) / (fin - debut), 0), 1);
  const sortie = k => 1 - (1 - k) ** 3;
  const allerRetour = k => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2);
  const $$ = (el, s) => [...el.querySelectorAll(s)];

  // s : 0 quand la scène se colle en haut de l'écran, compté en hauteurs d'écran
  const position = el => -(el.querySelector('.sc-piste') ?? el).getBoundingClientRect().top / innerHeight;
  // une image qui s'ouvre en arrivant : un cadre qui s'élargit, sans zoom (elle reste nette)
  const ouvrir = (image, haut, portee) => {
    const k = sortie(entre(1 - haut / innerHeight, 0, portee));
    image.style.clipPath = k < 1 ? `inset(${6 * (1 - k)}% ${6 * (1 - k)}%)` : '';
    return k;
  };

  const effets = {
    bandes(el, s) {
      const bandes = $$(el, '.sc-bandes-liste li');
      const pas = Math.min(0.45, 1.85 / bandes.length);
      bandes.forEach((li, i) => {
        li.style.transform = `translate3d(0, ${101 * (1 - sortie(entre(s, -0.6 + i * pas, -0.05 + i * pas)))}%, 0)`;
      });
    },
    phrase(el, s) {
      const mots = $$(el, '.mot');
      const lu = entre(s, -0.45, 1) * (mots.length + 1);
      mots.forEach((mot, i) => { mot.style.opacity = 0.18 + 0.82 * entre(lu, i, i + 1.5); });
    },
    rangee(el, s) {
      const ecrans = $$(el, '.sc-ecrans li');
      const legendes = $$(el, '.sc-legendes li');
      if (!large.matches) { ecrans.forEach(li => li.removeAttribute('style')); legendes.forEach(li => li.classList.remove('actif')); return; }
      let actif = 0;
      ecrans.forEach((li, i) => {
        const k = sortie(entre(s, -0.5 + i * 0.7, 0 + i * 0.7));
        li.style.transform = `translate3d(0, ${(1 - k) * 100}vh, 0)`;
        li.style.opacity = 0.2 + 0.8 * k;
        if (k > 0.5) actif = i;
      });
      legendes.forEach((li, i) => li.classList.toggle('actif', i === actif));
    },
    zoom(el, s) { // le cadre du dessin glisse du détail à l'ensemble ; la taille varie de façon régulière
      const dessin = el.querySelector('.sc-dessin');
      dessin.fin ??= dessin.getAttribute('viewBox').split(' ').map(Number);
      const depart = dessin.dataset.depart.split(' ').map(Number);
      const k = allerRetour(entre(s, 0.15, 1.45));
      const fin = dessin.fin;
      const c = i => depart[i] + depart[i + 2] / 2 + (fin[i] + fin[i + 2] / 2 - depart[i] - depart[i + 2] / 2) * k; // centre
      const t = i => depart[i] * (fin[i] / depart[i]) ** k; // taille
      const w = t(2), h = t(3);
      dessin.setAttribute('viewBox', `${c(0) - w / 2} ${c(1) - h / 2} ${w} ${h}`);
      for (const partie of $$(dessin, '[data-apparait]')) {
        const [debut, finK] = partie.dataset.apparait.split(' ').map(Number);
        const a = sortie(entre(k, debut, finK));
        partie.style.opacity = a;
        partie.style.transform = `translateX(${Number(partie.dataset.glisse) * (1 - a)}px)`; // en unités du dessin
      }
      $$(el, '.sc-legendes li').forEach((li, i) => li.classList.toggle('actif', i === (k < 0.5 ? 0 : 1)));
    },
    'avant-apres'(el, s) {
      const k = allerRetour(entre(s, 0.25, 1.35));
      const cadre = el.querySelector('.sc-aa-cadre');
      el.querySelector('.sc-aa-dessus').style.clipPath = `inset(0 ${100 * (1 - k)}% 0 0)`;
      const trait = el.querySelector('.sc-aa-trait');
      trait.style.transform = `translateX(${k * cadre.offsetWidth}px)`;
      trait.style.opacity = k > 0 && k < 1 ? 1 : 0;
      el.classList.toggle('apres', k > 0.5);
    },
    cartes(el) {
      const panneaux = $$(el, '.sc-panneau');
      panneaux.forEach((panneau, i) => {
        const suivant = panneaux[i + 1];
        const k = suivant ? entre(1 - suivant.getBoundingClientRect().top / innerHeight, 0, 1) : 0;
        panneau.style.transform = k ? `scale(${1 - 0.07 * k})` : '';
        for (const enfant of panneau.children) enfant.style.opacity = 1 - 0.55 * k;
      });
    },
    pile(el) {
      for (const panneau of $$(el, '.sc-panneau')) {
        const haut = panneau.getBoundingClientRect().top;
        const cartel = panneau.querySelector('.sc-cartel');
        if (haut > innerHeight) { cartel?.classList.remove('posee'); continue; }
        const k = ouvrir(panneau.querySelector('img'), haut, paysage.matches ? 1 : 0.6);
        cartel?.classList.toggle('posee', k > 0.9);
      }
    },
    galerie(el) {
      const piste = el.querySelector('.sc-piste');
      const mur = el.querySelector('.sc-mur');
      const distance = Math.max(mur.scrollWidth - innerWidth, 0);
      const hauteur = `${distance + innerHeight}px`;
      if (piste.style.height !== hauteur) piste.style.height = hauteur; // la piste dure autant que le mur est long
      mur.style.transform = `translate3d(${-entre(-piste.getBoundingClientRect().top, 0, distance) * distance}px, 0, 0)`;
    },
  };

  let enAttente = false;
  const suivre = () => {
    enAttente = false;
    if (calme.matches) return;
    for (const el of scenes) {
      const { top, bottom } = el.getBoundingClientRect();
      if (top < innerHeight * 2 && bottom > -innerHeight) effets[el.dataset.scene](el, position(el));
    }
  };
  const demander = () => { if (!enAttente) { enAttente = true; requestAnimationFrame(suivre); } };

  const regler = () => {
    racine.classList.toggle('sc-on', !calme.matches);
    if (calme.matches) for (const el of scenes) {
      for (const n of el.querySelectorAll('[style]')) n.removeAttribute('style');
      const dessin = el.querySelector('.sc-dessin');
      if (dessin?.fin) dessin.setAttribute('viewBox', dessin.fin.join(' '));
    }
    suivre();
  };

  addEventListener('scroll', demander, { passive: true });
  addEventListener('resize', demander, { passive: true });
  addEventListener('load', demander); // les images chargées changent la longueur des galeries
  calme.addEventListener('change', regler);
  regler();
}
