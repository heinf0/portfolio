# Portfolio de Yoan Guillemot

Portfolio de Yoan Guillemot, étudiant en web design à Digital Campus Paris, mis en page comme un magazine : maquettes UX/UI, affiches, photographie, le média (hein)fo, la chaîne reCUL, le beatmaking et trois concepts de sites.

En ligne : https://yoanguillemot.fr/

## Structure

```
index.html                      le magazine, page unique avec données structurées JSON-LD
mentions-legales.html           mentions légales
politique-confidentialite.html  politique de confidentialité (RGPD)
404.html                        page d'erreur servie par GitHub Pages
assets/css/                     mag.css (magazine), pages.css (pages annexes)
assets/js/mag.js                ouverture et fermeture du magazine, sommaire, vidéos, agrandissement
assets/img/                     visuels AVIF avec repli JPEG ou PNG
assets/video/                   présentations vidéo des concepts
assets/fonts/                   polices auto hébergées
assets/docs/                    CV et dossier de stratégie reCUL
sitemap.xml, robots.txt, CNAME
```

Ce dépôt contient la version publiée, générée à partir des sources de travail. Aucune dépendance, aucun cookie, aucun service tiers chargé.

## Lancer en local

```
python3 -m http.server 8000
```

Puis ouvrir http://localhost:8000.

## Sécurité

Chaque page déclare une Content Security Policy stricte (ressources du site uniquement, Trusted Types, aucune connexion sortante) et une politique de referrer. GitHub Pages sert le site en HTTPS. Les images publiées ne contiennent ni métadonnées EXIF ni géolocalisation.

## Droits

Les textes, visuels, photographies et morceaux présentés appartiennent à Yoan Guillemot ou à leurs auteurs respectifs et ne sont pas réutilisables sans accord.
