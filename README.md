# Portfolio de Yoan Guillemot

Portfolio de Yoan Guillemot, étudiant en web design à Digital Campus Paris, disponible en alternance et pour des projets : maquettes fonctionnelles de sites, UX UI, identité visuelle, affiches, photographie, le média (hein)fo, la chaîne reCUL et le beatmaking.

En ligne : https://yoanguillemot.fr/

## Structure

```
index.html                      accueil : hero, liste des 14 projets, à propos, contact
projets/                        une page par projet
mentions-legales.html           mentions légales
politique-confidentialite.html  politique de confidentialité (RGPD)
404.html                        page d'erreur servie par GitHub Pages
assets/css/                     site.css (commun), puis un fichier par section
assets/js/                      scripts natifs : navigation, apparitions, vidéos, copie de l'adresse
assets/img/                     visuels AVIF avec repli JPEG ou PNG
assets/video/                   présentations vidéo des concepts de sites
assets/fonts/                   Archivo, auto hébergée
assets/docs/                    CV et dossier de stratégie reCUL
sitemap.xml, robots.txt, CNAME
```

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
