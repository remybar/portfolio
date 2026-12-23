# portfolio · Dossier de développement V1

Ce dossier contient le périmètre validé et une proposition de découpage en issues. Il ne contient pas l’application. La sauvegarde automatique est prévue en V2. Conserver une autre copie des fichiers importants.

## Démarrer

1. Lire [le cahier des charges](Portfolio-V1.md) et ouvrir [la maquette Yoru](Yoru-V1.png) pour le rendu de la mosaïque. Le PDF est également inclus.
2. Commencer par [P01](issues/P01.md) à [P06](issues/P06.md). Ce premier parcours se termine par le téléchargement de l’original après import sur la tablette.
3. Vérifier les décisions et les tests associés dans [la table de suivi](decisions.md). Les identifiants P01 à P24 sont des repères locaux, indépendants des futurs numéros GitHub.
4. Traiter les cas signalés dans « Hypothèses de mise en œuvre à vérifier » avant la livraison. L’acceptation des cinq familles d’images fait bien partie de la V1.

| Étape | Issues | Résultat |
|---|---|---|
| 1 | P01 à P06 | Import privé, traitement, fiche et téléchargement |
| 2 | P07 à P12 | Groupes, publication, récupération du compte et cycle de vie |
| 3 | P13 à P18 | Lots, reprise réseau, tags, recherche et classement |
| 4 | P19 à P24 | Galerie complète, visionneuse, réglages, déploiement et recette |

Chaque fiche comporte l’objectif, les prérequis, les critères d’acceptation et un scénario de vérification. La complexité M ou L est une estimation de périmètre. Aucun délai n’est imposé. Le fichier plan.json est exploitable par un outil de suivi.

## Utilisation avec GitHub

Les fichiers du dossier issues sont directement utilisables en Markdown. Le script optionnel requiert Python 3.9 ou ultérieur. Depuis le dossier extrait, prévisualiser le premier lot sans aucun accès réseau.

```bash
python3 importer.py --through 1
```

Pour comparer avec un dépôt existant, utiliser [GitHub CLI](https://cli.github.com/manual/gh_api) déjà connecté à github.com. Remplacer COMPTE/DEPOT par le dépôt choisi.

```bash
python3 importer.py --repo COMPTE/DEPOT --check
```

La commande suivante crée les six premières issues et envoie leurs textes au dépôt indiqué. Les personnes ayant accès au dépôt pourront les lire. Aucun dessin, PDF ou autre fichier local n’est envoyé.

```bash
python3 importer.py --repo COMPTE/DEPOT --through 1 --publish
```

Pour les lots suivants, passer la valeur de --through à 2, 3 puis 4. En son absence, le script prend les quatre étapes. La création requiert toujours --publish. Le script parcourt les issues ouvertes et fermées, ignore les pull requests, retrouve le marqueur invisible de chaque issue ou son titre exact et crée seulement les fiches manquantes. Les dépendances figurent sous forme de références dans le corps des issues. Le script ne modifie aucune issue existante et ne crée ni labels ni jalons.

En cas d’interruption, relancer --check avant de reprendre. Éviter les imports simultanés et garder le marqueur si le titre d’une issue change. Si le titre et le marqueur changent tous les deux, le script ne peut plus reconnaître cette issue.
