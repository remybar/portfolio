# portfolio V1.1

Décisions du grilling de #25 et retours familiaux. Laptop et mobile prioritaires, tablette compatible. Une seule livraison locale après recette. Aucun déploiement automatique.

## [#26](https://github.com/remybar/portfolio/issues/26) Afficher ou masquer chaque mot de passe

`codex:standard` — Interaction locale commune aux formulaires.

- Connexion, invitation, récupération et réglages utilisent chacun un œil accessible et tactile.
- Chaque champ est masqué initialement. Basculer un champ conserve sa valeur sans soumettre ni révéler un autre champ.

### Prérequis

Aucun

## [#27](https://github.com/remybar/portfolio/issues/27) Sélectionner des dessins sur laptop et mobile

`codex:complex` — Gestes, plages et filtres combinés.

- Survol, Ctrl/Cmd, Maj et appui long complètent le bouton Sélectionner. Le clic ordinaire ouvre la fiche hors sélection.
- Tout sélectionner et Sélectionner les dessins du groupe ajoutent uniquement les résultats filtrés sans doublon.
- Barre fixe, cases cochées, sélection conservée entre recherches, compteur des masqués et Voir la sélection.

### Prérequis

Aucun

## [#28](https://github.com/remybar/portfolio/issues/28) Appliquer plusieurs modifications en une transaction

`codex:critical` — Risque de publication involontaire.

- Changer simultanément support, date, visibilité, favori, groupe, ajouts et retraits de tags propres. Préserver les valeurs non renseignées et les tags hérités.
- Confirmer les publications. Corbeille séparée et confirmée. Tout annuler sur erreur et conserver les saisies. Sortir de sélection après succès.
- Tester dix dessins passés sur Papier et une sélection périmée.

### Prérequis

#27

## [#29](https://github.com/remybar/portfolio/issues/29) Prévisualiser et appliquer un thème de portfolio

`codex:standard` — Réutilise les préférences persistantes.

- Cartes avec nom, miniature et thème actif dans Apparence. Aperçu privé grandeur réelle, annulation et application explicite.
- Même identité en gestion et en public, sans commande visiteur ni mode clair séparé. Yoru par défaut.
- Thèmes complets versionnés dans le dépôt, navigation commune. Documenter l’intégration des futures créations.

### Prérequis

Aucun

## [#30](https://github.com/remybar/portfolio/issues/30) Isoler les portfolios par domaine et inviter le propriétaire

`codex:critical` — Confidentialité des comptes et fichiers.

- Une installation avec domaines distincts et une galerie par compte. Domaine inconnu en 404 neutre. Commande d’invitation par e-mail sans inscription publique.
- Isoler identifiants, sessions mémorisées, liens de compte, préférences, tags, groupes, corbeille, doublons et fichiers. Vérifier les accès directs et les liens publics.
- Migrer en place le premier propriétaire sans changer ses identifiants ni ses liens. Tester deux domaines avec le même fichier.

### Prérequis

#29

## [#31](https://github.com/remybar/portfolio/issues/31) Partager le worker et contrôler le stockage

`codex:complex` — Ordonnancement, reprises, alertes et réservations concurrentes.

- Une image à la fois, alternance par propriétaire, un cœur maximum, mémoire et délai bornés. Trois essais espacés pour un import, relance manuelle, original conservé.
- Budget partagé configurable de 30 Go avec réserve disque. Refuser avant transfert le lot trop grand, réserver les originaux et accepter le dépassement des aperçus.
- Afficher usage personnel avec corbeille et espace global libre. Envoyer via Resend à l’administrateur seul une alerte détaillée par franchissement de 50, 75, 90 et 100 %.

### Prérequis

#30

## [#32](https://github.com/remybar/portfolio/issues/32) Répéter la migration et valider la V1.1 hors production

`codex:critical` — Conservation intégrale du premier portfolio.

- Sur données fictives, vérifier les empreintes des originaux, liens, droits, fiches, préférences et la restauration. Le second compte démarre vide par invitation.
- Préparer maintenance, drainage, sauvegarde des deux installations, contrôles et retour arrière. Conserver temporairement la seconde installation.
- Comparer repos et charge, grande image et lots simultanés. Recette laptop et mobile. Aucune intervention sur les données réelles.

### Prérequis

#26, #28, #29, #30, #31

## Règles d’exploitation

Le domaine principal reste celui de `APP_URL`. Le premier compte conserve son identifiant, ses sessions si la clé est conservée, ses adresses de fiches et les chemins de ses fichiers. Les identifiants de fichiers sont globalement uniques. Deux comptes peuvent déposer les mêmes octets. Chaque requête applicative résout son propriétaire avant de consulter les données. Le proxy doit préserver Host et rejeter tout domaine non déclaré. Seules la sonde de santé et les ressources statiques sont communes.

Un second domaine donne accès à son propre compte. Un lien d’invitation, de récupération ou de changement d’adresse est lié au propriétaire, utilisable une seule fois pendant 30 minutes. Une adresse peut être utilisée sur deux domaines. Un échec de connexion donne une erreur générique. Il n’existe aucune page d’inscription.

Le worker traite une image à la fois. Après chaque prise il passe au propriétaire suivant ayant du travail, dans l’ordre circulaire des identifiants. Une conversion dispose par défaut de 120 secondes. Un import initial dispose de trois essais, espacés de deux puis quatre secondes. Un remplacement dispose d’un seul essai. Les fichiers d’origine restent accessibles selon les droits V1. La limite Compose est de 1 CPU et 768 Mio pour le worker. Sur Tenkai, le web et le worker partagent le conteneur. Dimensionner explicitement sa limite pour les deux processus et mesurer avant de rouvrir les accès.

Le budget est commun. Le volume comptabilisé inclut les originaux, les quatre aperçus, les remplacements en attente et les dessins en corbeille. Les réservations des originaux expirent après une heure sans renouvellement. Après une coupure, la reprise réserve uniquement les fichiers manquants. Les aperçus déjà acceptés peuvent faire dépasser le budget. La marge disque de 5 Go est un choix initial configurable pour les admissions. Elle ne constitue pas de l’espace physiquement préalloué. Les autres applications du VPS peuvent le consommer.

Le worker contrôle les seuils toutes les 15 secondes si ADMIN_EMAIL est défini. Une alerte est réarmée après un passage sous le seuil. Contrôler les erreurs de livraison dans les journaux. Afficher au propriétaire son usage, corbeille comprise, et la capacité globale encore disponible. Seul le destinataire administratif voit la ventilation par domaine.

## Procédure de migration en maintenance

1. Répéter d’abord la migration et la restauration sur une copie isolée. Interdire les envois réels. Relever les versions de l’image, la configuration et les montages. Préserver la clé applicative, la base et le volume du premier portfolio. Vérifier les inodes et l’espace libre.
2. Mettre les deux domaines en maintenance, empêcher les écritures et laisser finir les traitements. Vérifier qu’aucun travail n’est en attente ou en traitement. Arrêter les anciens processus avant les copies. Éviter la superposition de deux versions sur la même base.
3. Sauvegarder séparément chaque base avec pg_dump au format personnalisé et chaque volume privé avec les permissions et liens physiques. Placer les copies hors du VPS. Comparer les empreintes SHA-256 de chaque original avec les fiches et le manifeste de sauvegarde. Restaurer les copies dans deux espaces vides pour en vérifier la lisibilité.
4. Utiliser uniquement la première installation pour la V1.1. Garder la seconde arrêtée, intacte et récupérable. Monter le stockage privé avant les migrations car la reprise calcule la taille des aperçus sur disque. Un aperçu manquant doit interrompre la migration. Ne pas supprimer de fiche pour contourner cette erreur.
5. Contrôler comptes, réglages, groupes, couvertures, ordre, tags, corbeille, visibilités, liens et empreintes avant et après. Vérifier chaque ancien lien public, l’inaccessibilité des originaux et des 3 840 px en public et la connexion sur le domaine d’origine. Vérifier l’espace disponible et les limites de ressources.
6. Rattacher le second domaine au même service, vérifier TLS et le routage puis inviter le second propriétaire. Son portfolio démarre vide. Tester le cloisonnement des sessions et des images sur les deux hôtes. Lever la maintenance uniquement après validation complète.
7. Si une vérification échoue, rester en maintenance. Arrêter les nouveaux processus, restaurer chaque sauvegarde dans une base et un volume vides, remettre les anciennes images avec leurs clés et leurs domaines. Vérifier à nouveau les manifestes, les liens et les comptes avant réouverture. Après reprise des écritures, ne jamais restaurer une copie ancienne sans réconcilier les ajouts.

## Ajouter une identité graphique

Déclarer un identifiant stable, un nom et un mode (`dark` ou `light`) dans `app/services/themes.ts`. Livrer la miniature au format 320 × 144 dans `public/themes/<identifiant>.svg`. Placer les licences des polices dans `public/themes/`, les fichiers de polices, emblèmes et motifs dans `inertia/themes/` et les variables dans `inertia/themes/themes.css`. Cibler `html[data-theme="identifiant"]`, y compris les dialogues et les pages de compte. Les thèmes partagent les mêmes composants et parcours. Chaque identité définit son contraste. Aucun commutateur clair/sombre ni installation à la volée. Vérifier sur laptop et mobile la lisibilité, le focus, les fiches, le plein écran et le retour à Yoru. Le sélecteur reflète le registre au prochain build.

### Adaptation des maquettes Portfolio-themes

Le bandeau comparatif du PDF devient une grille de miniatures dans **Réglages → Apparence**. Les dessins gardent leurs dimensions et leurs commandes habituelles. Le nombre de résultats et le tri restent à côté du titre. Le réglage de taille reste dans **Affichage**. Le motif central apparaît au-delà de 1 280 px. Sur téléphone et en vue publique, l’emblème rejoint le nom du portfolio. Les titres utilisent les polices du kit avec des ornements simplifiés selon la place disponible.

Pour obtenir les captures des aperçus sur laptop et mobile ainsi que celle du sélecteur dans `tmp/`, lancer `THEME_SHOTS=1 bash tests/persistence.sh gallery` avec Chrome et Docker. Les dessins de test sont des aplats de couleur.

## Recette reproductible

Utiliser des données fictives et Chrome local. Les scripts isolent chaque exécution dans un projet Docker aléatoire. La comparaison de ressources nécessite le commit V1 a71e1ef dans l’historique. Elle compare deux installations V1 et une V1.1 sur des JPEG synthétiques de 6 000 × 4 000 pixels. Les mesures dépendent de la machine locale.

```bash
pnpm typecheck
pnpm lint
pnpm build
pnpm test
bash tests/persistence.sh gallery
bash tests/persistence.sh portfolios
bash tests/persistence.sh migration
bash tests/resources.sh
bash tests/tenkai.sh
```

### Mesure locale du 28 décembre 2026

Sur Docker Desktop, au repos, les deux piles V1 cumulaient environ 397 Mio contre 221 Mio pour la pile mutualisée, PostgreSQL inclus. Sur une grande image seule, le worker partagé a été observé à 194 Mio et 67 % d’un cœur. Pendant l’échantillon des deux lots de trois images, les deux piles cumulaient 489 Mio contre 327 Mio. Le pic mémoire du conteneur worker partagé était de 251 Mio sur ce corpus. L’ordre observé était 1, 2, 1, 2, 1, 2, 1 en incluant la première image seule. Ces chiffres sont des observations locales sur images synthétiques, sans garantie pour des images HEIC très lourdes ou pour le VPS. Sous Tenkai le worker et ses enfants sont affectés à un seul des CPU autorisés par le conteneur.
