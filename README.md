# Portfolio de Yoan Guillemot

why studio, le portfolio de Yoan Guillemot, étudiant en web design à Digital Campus Paris, disponible en alternance et pour des projets : sites, maquettes et identités visuelles.

En ligne : https://yoanguillemot.fr/

## Structure

```
index.html                      accueil : le mot « pourquoi » dans un mur, les roues de projets, le studio, le contact
projets.html                    tous les projets, avec filtres par thème
projets/                        une page par projet ; les anciennes adresses renvoient vers les nouvelles
mentions-legales.html           mentions légales
politique-confidentialite.html  politique de confidentialité (RGPD)
404.html                        page d'erreur servie par GitHub Pages
assets/css/                     site.css (commun) et projet.css (pages projet et annexes)
assets/js/                      scripts natifs : scène d'accueil, roues, studio, menu, liste, pages projet
assets/img/                     visuels WebP, logo why, image de partage, favicons
assets/seq/                     séquences d'images des sites, lues au défilement
assets/fonts/                   Outfit en WOFF2 (SIL Open Font License), auto hébergée
assets/docs/                    CV
site.webmanifest, sitemap.xml, robots.txt, CNAME
```

Le site suit l'identité visuelle personnelle « why » : noir et blanc, police Outfit. Sans JavaScript ou avec les animations réduites, chaque page reste complète, sans les scènes.

Les concepts de sites présentés (non officiels) ne sont pas indexés : `noindex` sur leurs pages, images fermées dans robots.txt, absents du sitemap.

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
