// Page why : les scènes suivent le défilement, dans les deux sens (styles : why.css).
// Les trois versions du logo reprennent la scène de l'accueil (dernier.js).
// Animations réduites : rien n'est caché ni déplacé, la page se lit telle quelle.
const page = document.querySelector('.why');

if (page) {
  const $ = s => page.querySelector(s);
  const $$ = s => [...page.querySelectorAll(s)];
  const calme = matchMedia('(prefers-reduced-motion: reduce)');
  const pleinEcran = matchMedia('(min-width: 761px) and (min-aspect-ratio: 6/5)');

  // avancement de 0 à 1 entre deux repères ; s est compté en hauteurs d'écran
  const entre = (s, debut, fin) => Math.min(Math.max((s - debut) / (fin - debut), 0), 1);
  const sortie = k => 1 - (1 - k) ** 3;
  const allerRetour = k => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2);
  const melange = (a, b, k) => a + (b - a) * k;

  const ouverture = $('.wo');
  const titre = $('.wo-titre img');
  const sous = $('.wo-sous');
  const idee = $('.wi');
  const mots = $$('.wi .mot');
  const symbole = $('.wi-symbole');
  const dessin = $('.wd');
  const base = $('.wd-base');
  const logo = $('.wd-logo');
  const planche = $('.wd-planche');
  const etapes = $$('.wd-etapes li');
  const couleurs = $('.wc');
  const bandes = $$('.wc-bandes li');
  const photos = $$('.wm-ecran').map(ecran => ({ ecran, image: ecran.querySelector('img'), cartel: ecran.querySelector('figcaption') }));

  // Contour réel du mot en Outfit Black (taille 100), pour l'étirer exactement jusqu'au cadre du logo
  let contour = null;
  const mesurer = () => {
    const ctx = document.createElement('canvas').getContext('2d');
    ctx.font = '900 100px Outfit';
    const m = ctx.measureText('why');
    contour = { g: m.actualBoundingBoxLeft, d: m.actualBoundingBoxRight, h: m.actualBoundingBoxAscent, b: m.actualBoundingBoxDescent };
  };

  const scenes = {
    ouverture(s) { // le logo recule et s'efface un peu quand on quitte l'ouverture
      const k = entre(s, 0, 0.8);
      titre.style.transform = `translate3d(0, ${-4 * k}vh, 0) scale(${1 - 0.28 * k})`;
      titre.style.opacity = 1 - 0.7 * k;
      sous.style.opacity = 1 - entre(s, 0, 0.35);
    },
    idee(s) { // le symbole arrive par la droite, puis les mots s'éclairent un à un
      const arrive = sortie(entre(s, -0.6, 0.45));
      symbole.style.transform = `translate3d(${0.5 * innerWidth * (1 - arrive)}px, 0, 0)`;
      symbole.style.opacity = entre(s, -0.6, 0);
      const lu = entre(s, -0.15, 1.75) * (mots.length + 1);
      mots.forEach((mot, i) => { mot.style.opacity = 0.16 + 0.84 * entre(lu, i, i + 1.5); });
    },
    dessin(s) { // Outfit Black, étiré, puis le tracé final prend sa place
      const etire = allerRetour(entre(s, 0.45, 1.6));
      const final = entre(s, 1.85, 2.3);
      etapes.forEach((li, i) => li.classList.toggle('actif', i === (s < 0.45 ? 0 : s < 1.85 ? 1 : 2)));
      logo.style.opacity = final;
      base.style.opacity = 1 - final;
      planche.style.filter = final > 0 && final < 1 ? `blur(${3 * Math.sin(final * Math.PI)}px)` : ''; // adoucit le fondu
      if (!contour) return;
      const { g, d, h, b } = contour;
      const naturel = 540 / (g + d); // le mot à ses proportions d'origine, sur 540 de large
      const sx = melange(naturel, 231.35 / (g + d), etire);
      const sy = melange(naturel, 400 / (h + b), etire);
      // le dessin est en SVG : transformé ainsi, il reste net à toutes les étapes
      base.setAttribute('transform', `translate(${300 - ((g + d) * sx) / 2 + g * sx} ${230 - ((h + b) * sy) / 2 + h * sy}) scale(${sx} ${sy})`);
    },
    couleurs(s) { // chaque pan de couleur monte à son tour
      const debuts = [-0.75, 0.05, 0.5, 0.95];
      bandes.forEach((li, i) => { li.style.transform = `translate3d(0, ${101 * (1 - sortie(entre(s, debuts[i], debuts[i] + 0.55)))}%, 0)`; });
    },
  };
  const reperes = { ouverture, idee, dessin, couleurs };

  // Les images s'ouvrent en arrivant : un cadre qui s'élargit (aucun zoom, elles restent nettes)
  const suivrePhotos = () => {
    for (const { ecran, image, cartel } of photos) {
      const haut = ecran.getBoundingClientRect().top;
      if (haut > innerHeight) { cartel.classList.remove('posee'); continue; }
      const k = sortie(entre(1 - haut / innerHeight, 0, pleinEcran.matches ? 1 : 0.6));
      const marge = 7 * (1 - k);
      image.style.clipPath = k < 1 ? `inset(${marge}% ${marge}%)` : '';
      cartel.classList.toggle('posee', k > 0.9);
    }
  };

  let enAttente = false;
  const suivre = () => {
    enAttente = false;
    if (calme.matches) return;
    for (const [nom, scene] of Object.entries(reperes)) {
      const { top, bottom } = scene.getBoundingClientRect();
      // s : 0 quand la scène se colle en haut ; les scènes loin de l'écran sont laissées en l'état
      if (top < innerHeight * 2 && bottom > -innerHeight) scenes[nom](-top / innerHeight);
    }
    suivrePhotos();
  };
  const demander = () => { if (!enAttente) { enAttente = true; requestAnimationFrame(suivre); } };

  const regler = () => {
    page.classList.toggle('anime', !calme.matches);
    if (calme.matches) {
      for (const el of [titre, sous, symbole, logo, base, planche, ...mots, ...bandes, ...photos.map(p => p.image)]) el.removeAttribute('style');
    }
    suivre();
  };

  addEventListener('scroll', demander, { passive: true });
  addEventListener('resize', demander, { passive: true });
  calme.addEventListener('change', regler);
  regler();
  document.fonts.load('900 100px Outfit').then(() => { mesurer(); suivre(); });
}
