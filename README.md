# portfolio

P01 fournit une page de contrôle locale, un serveur web et un worker. La file durable relève de P02. Il n’y a encore ni galerie, ni inscription, ni traitement d’image.

## Premier lancement sur Mac

Démarrer Docker Desktop avec Compose v2. À la racine du dépôt, utiliser Node.js 24 et pnpm 11.22.0. Avec nvm et Corepack, exécuter les commandes suivantes.

```bash
nvm install
nvm use
corepack enable
pnpm install --frozen-lockfile
if [ ! -e .env ]; then
  (umask 077; sed -e "s/^APP_KEY=$/APP_KEY=$(openssl rand -hex 32)/" \
    -e "s/^DB_PASSWORD=$/DB_PASSWORD=$(openssl rand -hex 24)/" .env.example > .env)
fi
docker compose build web
docker compose up -d --wait
docker compose ps
curl -fsS http://127.0.0.1:3344/ready
```

Ouvrir [portfolio](http://127.0.0.1:3344/). Si le port est occupé, adapter `WEB_PORT` dans `.env`. Conserver les deux secrets lors des lancements suivants. PostgreSQL initialise son mot de passe à la création du volume.

Compose fournit les autres variables validées dans `start/env.ts`. Seul le web est publié sur la boucle locale. PostgreSQL utilise le volume `postgres`. Le service ponctuel `migrate` exécute `node ace migration:run --force` avant le démarrage des deux processus issus de la même image.

- Le web (`node bin/server.js`) vérifie le stockage et la table de suivi. `GET /ready` renvoie 200 si le web est prêt, 503 sinon.
- Le worker (`node ace worker`) vérifie le répertoire partagé et signale sa présence dans PostgreSQL toutes les cinq secondes. Après quinze secondes sans signal, actualiser la page pour voir son indisponibilité. Docker vérifie aussi le signal local du conteneur.
- Les deux processus montent le volume `private` dans `/data/private`, hors de `public`. Ne jamais placer d’original dans les ressources statiques.

Pour consulter les journaux, utiliser `docker compose logs web worker migrate`. Pour arrêter les services en conservant les volumes, utiliser `docker compose down`. Après modification du code, reconstruire avec `docker compose build web`, puis relancer avec `docker compose up -d --wait`.

## Vérifier P01

```bash
pnpm typecheck
pnpm lint
pnpm build
pnpm test
```

Le test utilise un projet Compose aléatoire avec ses propres secrets, un port dynamique et deux volumes neufs. Il écrit un témoin SQL et un fichier privé, recrée les conteneurs, vérifie les données et la lecture du fichier depuis les deux services, puis supprime les volumes de test.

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
