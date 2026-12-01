# Portfolio de Yoan Guillemot

Portfolio de Yoan Guillemot, étudiant en web design à Digital Campus Paris, disponible en alternance et pour des projets : maquettes fonctionnelles de sites, UX UI, identité visuelle, affiches, photographie, le média (hein)fo, la chaîne reCUL et le beatmaking.

En ligne : https://yoanguillemot.fr/

## Structure

```
index.html                      accueil : hero, dernier projet animé au défilement, à propos, contact
projets.html                    liste des 15 projets
projets/                        une page par projet, avec des scènes au défilement (why en page immersive)
mentions-legales.html           mentions légales
politique-confidentialite.html  politique de confidentialité (RGPD)
404.html                        page d'erreur servie par GitHub Pages
assets/css/                     site.css (commun), puis un fichier par section
assets/js/                      scripts natifs : navigation, apparitions, scènes au défilement, vidéos, copie de l'adresse
assets/img/                     visuels AVIF avec repli JPEG ou PNG, logo why en SVG, favicons
assets/video/                   présentations vidéo des concepts de sites
assets/fonts/                   Outfit (SIL Open Font License), auto hébergée
assets/docs/                    CV et dossier de stratégie reCUL
site.webmanifest, sitemap.xml, robots.txt, CNAME
```

Le site suit l'identité visuelle personnelle « why » : noir et blanc, police Outfit.

HTML, CSS et JavaScript sans bibliothèque. Ce dépôt contient la version publiée, générée à partir des sources de travail. Aucune dépendance, aucun cookie, aucun service tiers chargé.

## Lancer en local

```
python3 -m http.server 8000
```

Puis ouvrir http://localhost:8000.

## Sécurité

Chaque page déclare une Content Security Policy stricte (ressources du site uniquement, Trusted Types, aucune connexion sortante), et les pages de contenu une politique de referrer. GitHub Pages sert le site en HTTPS. Les images publiées ne contiennent ni informations d'appareil photo ni géolocalisation.

## Droits

Les textes, visuels, photographies et morceaux présentés appartiennent à Yoan Guillemot ou à leurs auteurs respectifs et ne sont pas réutilisables sans accord.
