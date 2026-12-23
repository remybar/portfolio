# portfolio

Dossier de départ pour développer la V1 avec Codex. L’application sera initialisée par la tâche P01. Le dossier contient le cadrage, les issues, les instructions et le prompt de départ.

## Premier lancement sur Mac

Ouvrir un terminal à la racine du dossier extrait. Prévoir Git, Codex CLI, Node.js 24 avec npm 11 ou plus récent, pnpm et Docker avec Compose. Démarrer Docker Desktop si c’est le moteur utilisé. Avec nvm déjà installé, exécuter `nvm install` puis `nvm use` dans ce dossier.

Les commandes ci-dessous sont destinées à un nouveau dossier sans historique Git. Pour un projet déjà suivi, conserver son historique et l’état de travail existant.

```bash
git init -b main
git add -- .gitignore .nvmrc AGENTS.md README.md docs
git commit -m "docs: cadrer la V1 de portfolio"
git switch -c feat/p01-socle
codex "$(cat docs/PREMIER-PROMPT.md)"
```

Avec l’interface graphique, ouvrir le dossier contenant AGENTS.md et envoyer le message « Exécute la demande décrite dans docs/PREMIER-PROMPT.md ». Une seconde session CLI est inutile dans ce cas.

## Vérifier P01

- Le service web et le worker démarrent séparément avec la même image.
- La base et le fichier de test survivent à la recréation des conteneurs.
- Les commandes de lancement et de test ont été ajoutées ici.
- Vérifier les modifications et les résultats des tests avant de valider le travail. P01 ne livre pas encore une galerie fonctionnelle.

Une fois la branche P01 validée et intégrée, démarrer P02 puis P03. Le premier parcours complet d’import privé se termine avec P06.

## Repères

- [Cahier des charges](docs/v1/Portfolio-V1.md) et [version PDF](docs/v1/Portfolio-V1.pdf)
- [Maquette Yoru](docs/v1/Yoru-V1.png)
- [Première issue](docs/v1/issues/P01.md) et [correspondance des 40 décisions](docs/v1/decisions.md)
- [Procédure d’import facultative](docs/v1/README.md) et [plan de développement](docs/v1/plan.json)

## GitHub facultatif

Pour un nouveau dépôt privé, exécuter ces commandes seulement si tu souhaites envoyer sur GitHub le commit de cadrage et sa maquette de démonstration. Depuis la racine, avec GitHub CLI connecté, après le commit initial sur main et avant de changer de branche, utiliser ce qui suit. Si le dépôt existe déjà, conserver sa configuration.

```bash
gh repo create portfolio --private --source=. --remote=origin --push
```

Pour afficher les six premières issues sans accès réseau, depuis la racine du projet, exécuter la commande suivante.

```bash
python3 docs/v1/importer.py --through 1
```

Pour les publier, remplacer COMPTE par le nom du propriétaire sur GitHub. La première commande vérifie l’existant. La seconde crée les fiches manquantes.

```bash
python3 docs/v1/importer.py --repo COMPTE/portfolio --through 1 --check
python3 docs/v1/importer.py --repo COMPTE/portfolio --through 1 --publish
```

Les identifiants P01 à P24 figurent dans les titres. Pour un outil qui prend un numéro GitHub, utiliser le numéro réellement attribué à l’issue.

## Références

- [Codex CLI](https://developers.openai.com/codex/cli/)
- [Instructions de projet](https://developers.openai.com/codex/guides/agents-md/)
- [Installation d’AdonisJS](https://docs.adonisjs.com/installation)
- [Création d’un dépôt avec GitHub CLI](https://cli.github.com/manual/gh_repo_create)
