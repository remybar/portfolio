# portfolio · Recette locale de la première itération

Le 25 décembre 2026, sur Mac avec Docker Desktop, Node.js 24, PostgreSQL 18 et Chrome piloté par Playwright. Les essais utilisent des identifiants fictifs et des volumes dédiés. Le web et le worker exécutent la même image de production locale. Aucun dessin personnel ni serveur distant utilisé.

## Reproduire

Depuis la racine, avec Docker et Chrome disponibles, exécuter `pnpm install --frozen-lockfile`, puis les commandes suivantes.

```bash
pnpm build
pnpm typecheck
pnpm lint
pnpm test
bash tests/persistence.sh gallery
git diff --check
```

La suite historique couvre le redémarrage, la file, la persistance, la connexion et les formats. La suite [gallery](../../tests/gallery.mjs) couvre les actions HTTP, les recherches et les parcours dans Chrome. Les tests de purge utilisent des échéances simulées en base dans un projet Compose aléatoire.

Les contrôles listés ci-dessus ont réussi. Les vérifications supplémentaires de la démo locale portent sur les dimensions d’écran, les préférences de deux navigateurs isolés, le stockage et la limite du sélecteur.

## Preuves par parcours

| Cas | Observation locale | Limite |
|---|---|---|
| R01 | Les planches privées restent absentes des réponses. Après privatisation du groupe, les anciennes URL de fiche et de miniature renvoient 404. La remise en ligne demande confirmation. | Série de 15 dont 12 visibles au lieu de 12 dont 9. |
| R02 | Le navigateur retrouve sa grille après rechargement. Un autre contexte Chrome vierge ouvre la mosaïque. La gestion dispose de réglages séparés. | Les préférences du visiteur sont enregistrées localement. |
| R03 | La couverture privée reste en gestion. Le premier dessin public la remplace chez le visiteur. Ni le titre privé ni les dates techniques ne sont transmis. | Contrôles sur une série fictive. |
| R04 | Sur 15 images, la réponse du neuvième envoi est perdue après écriture. La reconnexion simulée produit un seul groupe de 15 dessins après 16 requêtes. Le dernier conserve le support Numérique. | Simulation réseau en navigateur, onglet ouvert. |
| R05 | Les tests de dépôt et de conversion vérifient les formats JPEG, PNG, WebP, TIFF et HEIC/HEIF, les doublons, les refus, la rotation, les EXIF, la transparence et les originaux. | Images synthétiques dans le conteneur local. |
| R06 | Le worker interrompu reprend la réservation. Après trois échecs initiaux, la relance manuelle fonctionne. Les conversions partielles sont nettoyées. | L’arrêt du processus est provoqué dans Docker. |
| R07 | Les tags propres et hérités correspondent sur la même planche. La fusion élimine les doublons. | Vérifications HTTP et fonction de filtrage. |
| R08 | « dragon » correspond à trois planches sur quinze. La vue à plat en retourne trois. La recherche du titre du groupe retrouve ses quinze planches. | Les images et les cartes sont présentées par lots de 30. Le catalogue des métadonnées autorisées est chargé en entier pour la recherche locale. |
| R09 | Le plein écran passe au dessin suivant, Échap retrouve la fiche. Un remplacement en échec conserve l’image précédente. La réussite invalide l’ancienne URL d’image. | Les gestes réels restent à essayer sur tablette. |
| R10 | La suppression retire le groupe. Trois dessins restaurés à J+29 reviennent privés, sans groupe. La purge à 720 heures conserve exactement les originaux attendus. | Variante de 15 planches avec un dessin indépendant témoin. |

## Vérifications complémentaires

- **P10** — Expiration et usage unique des liens, changement d’adresse confirmé, maintien de la session courante lors du changement de mot de passe, fermeture de toutes les sessions et refus des anciens accès. Transport local isolé.
- **P13** — Sur la démo locale, 100 fichiers sélectionnés donnent 100 vignettes. Une sélection de 101 fichiers déclenche le refus avant envoi.
- **P12, P15, P17, P18** — Refus de la suppression et du second remplacement pendant un remplacement, échec de conversion simulé, fusion de tags, modification d’une sélection, réorganisation et restauration en dernière position.
- **P19 à P21** — 61 dessins fictifs, vérification des quatre dispositions et des deux regroupements sur les résultats. Dans Chrome, défilement en grille, ouverture et retour au 42e élément puis dernier lot sans doublons. Contrôles sur écrans simulés de 390 × 844, 1 024 × 768 et 1 440 × 900.
- **P22 et P23** — Vérifier les préférences sur plusieurs appareils réels, la comptabilisation du stockage pendant les opérations et le transport Resend cible avant ouverture. La démo locale de contrôle emploie onze illustrations fictives et une base dédiée. Après recréation des deux processus, la gestion retrouve neuf cartes, dont une série de trois dessins. Le visiteur voit huit cartes. Les mesures de stockage séparent originaux et dérivés. Les captures Chrome de 390 × 844, 820 × 1 180 et 1 180 × 820 ne montrent aucun débordement horizontal.

## Avant ouverture

- Vérifier les gestes, la prise de photo et son refus sur les appareils de la famille. Les dimensions simulées et les événements de souris ne couvrent pas les claviers virtuels et sélecteurs natifs.
- Suivre le [guide d’exploitation](exploitation.md) sur un environnement d’essai autorisé pour le proxy, l’envoi réel via Resend, le disque saturé, le redéploiement et les limites du VPS. La simulation d’une écriture refusée en local ne constitue pas un essai de saturation du disque.
- Le stockage local partagé reste un point de perte possible. Conserver une copie indépendante. Les sauvegardes intégrées sont reportées à la V2.
