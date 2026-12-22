# WRC 2026 en 3D

La saison 2026 du championnat du monde des rallyes sur une seule route en 3D : on traverse les 13 rallyes au scroll, puis on prend le volant.

**Voir le site : https://jeanvand-ops.github.io/wrc-2026/**

## Conduire

| Action | Clavier | Téléphone |
| --- | --- | --- |
| Accélérer | flèche haut ou Z | automatique |
| Tourner | flèches gauche et droite, ou Q et D | côtés de l'écran |
| Freiner | espace, flèche bas ou S | bouton Frein |
| Recommencer | R | |
| Quitter | Échap | bouton Quitter |

Le meilleur chrono de chaque rallye est gardé dans le navigateur.

## Modifier

Aucune installation : ce sont des fichiers HTML, CSS et JavaScript. On peut tout éditer depuis GitHub, le site se met à jour en une ou deux minutes.

- `js/data.js` : textes, résultats, couleurs, végétation et cadrage caméra de chaque rallye
- `js/track.js` : tracé de la route, relief et notes du copilote
- `js/scene.js` : décor, voiture et lettres en 3D
- `js/main.js` : scroll, caméra et conduite
- `js/page.js` : sections de la page
- `css/style.css` : mise en page

Pour le tester sur un ordinateur, il faut un petit serveur local (`python3 -m http.server`), car les modules JavaScript ne s'ouvrent pas en double-cliquant sur le fichier.

## Sources

Résultats : [Wikipedia](https://en.wikipedia.org/wiki/2026_World_Rally_Championship), [Toyota UK](https://mag.toyota.co.uk/wrc-2026-result), [Racer](https://racer.com/2026/10/04/last-gasp-solberg-error-gives-evans-wrc-title-in-dramatic-rally-sardinia-finale), [Autosport](https://www.autosport.com/wrc/results/2026/rally-chile-665422/).
Saison 2027 : [calendrier](https://autosport.com/wrc/news/wrc-expands-2027-calendar-to-15-rounds-as-usa-uk-return/10862961), [équipages Toyota](https://www.autosport.com/wrc/news/toyota-announces-wrc-2027-line-up-with-rovanpera-and-tanak-returning/10871125/), [règlement](https://au.motorsport.com/wrc/news/fia-reveals-final-details-of-wrc-2027-regulations/10783895/).

Site de fan, sans lien avec la FIA, WRC Promoter ou les constructeurs. Voiture, décors et tracés inventés.
Three.js (MIT), polices Anybody et Hanken Grotesk (OFL).
