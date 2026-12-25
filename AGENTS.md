# portfolio · Instructions de travail

Cette application privée de gestion de dessins comporte aussi une galerie publique. Répondre en français. Nom affiché fixe « portfolio ». Priorité à la tablette et à la place disponible pour les œuvres.

## Commencer une tâche

- Déduire le code local P01 à P24 de la demande ou du titre GitHub. Les numéros GitHub sont indépendants de ces codes.
- Lire la fiche correspondante dans `docs/v1/issues/`, les décisions Q associées dans `docs/v1/Portfolio-V1.md` et les prérequis dans `docs/v1/plan.json`. Le Markdown fait référence pour le périmètre validé. Les hypothèses de mise en œuvre restent des propositions.
- Pour P06 à P24, appliquer aussi les décisions et règles de `docs/v1/autonomie.md` et le vocabulaire de `CONTEXT.md`. En cas de divergence avec une ancienne issue GitHub, suivre le Markdown local actualisé.
- Examiner l’état Git et ce qui existe déjà. Préserver les modifications de l’utilisateur, les documents de cadrage et les instructions de dépôt. Pour une tâche ciblée, limiter les changements au périmètre demandé et à ses dépendances techniques nécessaires.
- Pour toute interface, consulter `docs/v1/Yoru-V1.png`. Respecter le thème sombre Yoru. Galerie publique sans commandes privées. Aucun avatar. La V1 ne comporte pas de fonction de sauvegarde intégrée.

## Architecture retenue

- Un projet AdonisJS avec Inertia, React, TypeScript, Tailwind CSS, shadcn/ui et Lucide. Utiliser pnpm avec un seul lockfile et garder le code applicatif à la racine.
- PostgreSQL pour les données et la file de tâches. Une image applicative, deux processus web et worker distincts. Stockage local privé persistant partagé. PostgreSQL dispose de son propre stockage persistant. Sharp pour les dérivés.
- Un seul propriétaire créé à l’installation, sans inscription publique. Contrôler les droits côté serveur avant de calculer les vues publiques et de servir une image. Les originaux et la version 3 840 px sont privés. Les aperçus publics sont limités à 1 920 px et sans EXIF.
- Conserver les secrets dans l’environnement et les originaux hors du répertoire public et du dépôt. Utiliser des données fictives pour les tests. La cible de déploiement ultérieure est le VPS Infomaniak via tenkai.cloud.

## Vérification et livraison

- Vérifier les critères de la fiche et exécuter son scénario sur des données de test isolées. Faire tourner les contrôles du projet pertinents (types, lint, tests, compilation) et donner les commandes réellement exécutées.
- Signaler clairement les vérifications impossibles, les hypothèses et le résultat obtenu. Documenter les commandes locales reproductibles au fur et à mesure dans le README.
- Respecter le mode de livraison demandé. La préparation des fichiers locaux n’implique aucune publication sur GitHub ni aucun déploiement.
