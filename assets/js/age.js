// Âge calculé automatiquement : le texte reste juste d'une année sur l'autre.
// La page ne contient que le mois et l'année (jamais le jour) : l'âge augmente au début du mois
// suivant, ce qui évite de publier la date de naissance. Sans JavaScript, la valeur écrite s'affiche.
for (const el of document.querySelectorAll('[data-naissance]')) {
  const [annee, mois] = el.dataset.naissance.split('-').map(Number);
  const auj = new Date();
  el.textContent = auj.getFullYear() - annee - (auj.getMonth() + 1 > mois ? 0 : 1);
}
