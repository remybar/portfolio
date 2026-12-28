# portfolio

La galerie publique est accessible à `/`. Le propriétaire se connecte sur `/login` et retrouve ses dessins sur `/gestion`. Sur laptop, mobile ou tablette, utiliser **Ajouter**, choisir les images et enregistrer. Garder la page ouverte jusqu’à la confirmation des transferts. Le worker continue ensuite la préparation des aperçus.

La [préparation du déploiement](docs/v1/exploitation.md) décrit le stockage, le proxy, Resend et la purge. Les [décisions V1](docs/v1/autonomie.md) complètent le cahier des charges. La corbeille conserve les dessins pendant 720 heures. Un groupe supprimé doit être recréé manuellement.

## V1.1

Lire le [plan, la recette et la procédure de migration](docs/v1.1/README.md) avant toute mise à jour. Pour modifier un lot, utiliser **Sélectionner**, Ctrl/Cmd + clic, Maj + clic ou un appui long. Dans **Modifier la sélection**, seuls les champs renseignés changent. **Réglages → Apparence** permet un aperçu privé du thème avant application à tout le portfolio. Yoru reste le thème par défaut. Les autres thèmes sombres sont Kintsugi, Kazan, Shinrin, Denki et Ume. Les thèmes clairs sont Sumi, Sora, Matcha, Koma et Mikan. Chaque propriétaire peut revenir à Yoru avec **Aperçu → Appliquer**. Pour vérifier le sélecteur avec Chrome et des données fictives, lancer `bash tests/persistence.sh gallery`.

Le domaine principal est celui de `APP_URL`. Après avoir installé le premier propriétaire et configuré Resend, ajouter un autre domaine HTTPS au proxy puis inviter son propriétaire avec la commande suivante. La répéter renouvelle une invitation en attente.

```bash
docker compose exec -e OWNER_DOMAIN=second.example.test -e OWNER_EMAIL=second@example.test web node ace owner:invite
```

Configurer `ADMIN_EMAIL` pour activer les alertes à 50, 75, 90 et 100 %. Les valeurs initiales sont `STORAGE_BUDGET_BYTES=30000000000`, `STORAGE_RESERVE_BYTES=5000000000`, `WORKER_MEMORY=768m` sous Compose et `IMAGE_TIMEOUT_SECONDS=120`. Recréer les services après modification.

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

Ouvrir [portfolio](http://localhost:3344/) sur le domaine défini par `APP_URL`. Si le port est occupé, adapter `WEB_PORT` et `APP_URL` dans `.env`. Conserver les deux secrets lors des lancements suivants. PostgreSQL initialise son mot de passe à la création du volume.

Compose fournit les autres variables validées dans `start/env.ts`. Seul le web est publié sur la boucle locale. PostgreSQL utilise le volume `postgres`. Le service ponctuel `migrate` exécute `node ace migration:run --force` avant le démarrage des deux processus issus de la même image.

- Le web (`node bin/server.js`) vérifie le stockage et la table de suivi. `GET /ready` renvoie 200 si le web est prêt, 503 sinon.
- Le worker (`node ace worker`) vérifie le répertoire partagé et signale sa présence dans PostgreSQL toutes les cinq secondes. Après quinze secondes sans signal, `/ready` indique son indisponibilité. Docker vérifie aussi le signal local du conteneur.
- Les deux processus montent le volume `private` dans `/data/private`, hors de `public`. Ne jamais placer d’original dans les ressources statiques.

Pour consulter les journaux, utiliser `docker compose logs web worker migrate`. Pour arrêter les services en conservant les volumes, utiliser `docker compose down`. Après modification du code, reconstruire avec `docker compose build web`, puis relancer avec `docker compose up -d --wait`.

## File de fichiers (P02)

Le worker utilise l’adaptateur PostgreSQL de Lucid. La V1.1 impose un seul traitement à la fois sur toute l’installation. Le worker alterne entre les comptes ayant des fichiers en attente.

Chaque ligne de `file_jobs` porte un identifiant numérique unique. L’import appelle `enqueueFile(id, trx)` dans sa transaction. Le worker lit `$PRIVATE_STORAGE/originals/<id>` et enregistre sa taille une fois les quatre aperçus prêts.

Pour un fichier privé déjà présent, par exemple l’identifiant 42, utiliser ces commandes locales.

```bash
docker compose exec web node ace file:job enqueue 42
docker compose exec postgres psql -U portfolio -c 'SELECT * FROM file_jobs WHERE file_id = 42'
docker compose exec web node ace file:job retry 42
```

Les états sont `pending` (En attente), `processing` (En traitement), `available` (Disponible) et `failed` (En erreur). Une réservation compte pour un essai, même en cas d’arrêt brutal. Le verrou PostgreSQL protège les lectures longues. Une réservation sans verrou est récupérable cinq secondes après son début. Après trois essais infructueux, seule la relance manuelle remet le compteur à zéro. Un nouvel envoi du même identifiant reste sans effet.

## Installer le propriétaire (P03)

Après le démarrage de Compose, exécuter une fois la commande suivante. Saisir une adresse e-mail et un mot de passe de 10 à 256 caractères. La saisie du mot de passe reste masquée. Les deux variables ne sont transmises qu’à la commande d’installation.

```bash
(
  printf 'Adresse e-mail : '
  read -r OWNER_EMAIL
  printf 'Mot de passe : '
  IFS= read -rs OWNER_PASSWORD
  printf '\n'
  export OWNER_EMAIL OWNER_PASSWORD
  docker compose exec -T -e OWNER_EMAIL -e OWNER_PASSWORD web node ace owner:create
)
```

La commande ne remplace jamais le compte existant, même avec d’autres identifiants. Il n’y a pas d’inscription publique. Utiliser l’icône de connexion sur la page de contrôle ou ouvrir [/login](http://localhost:3344/login). La page [/gestion](http://localhost:3344/gestion) reprend l’état des services avec une commande de déconnexion.

La session expire après deux heures d’inactivité. Son cookie est limité à la session du navigateur. « Se souvenir de moi » ajoute un jeton de 30 jours, renouvelé lors d’une reconnexion automatique. La déconnexion invalide la session et le jeton de ce navigateur. Hors de la boucle locale, servir le site en HTTPS pour les cookies sécurisés.

Après cinq échecs en une minute depuis la même adresse IP, attendre la fin de la minute avant de réessayer. Une connexion réussie remet le compteur à zéro. L’adresse est celle que voit le serveur web. Derrière un proxy, vérifier cette identification avant le déploiement.

## Déposer un dessin privé

Depuis une session propriétaire, envoyer les octets d’un seul fichier à `POST /gestion/dessins` avec `Content-Type: application/octet-stream` et le cookie `XSRF-TOKEN` recopié dans l’en-tête `X-XSRF-TOKEN`. Avec un objet `File` nommé `fichier` en mémoire, exécuter cet exemple dans la console du navigateur sur `/gestion`.

```js
await fetch('/gestion/dessins', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/octet-stream',
    'X-XSRF-TOKEN': document.cookie.split('; ').find(c => c.startsWith('XSRF-TOKEN=')).slice(11),
  },
  body: fichier,
}).then(response => response.json())
```

Le serveur renvoie `201` avec `{ "status": "created", "id": "1" }` après confirmation de l’original, de la fiche et du travail. Une empreinte SHA-256 déjà présente donne `200` et `duplicate` avec l’identifiant existant. En cas de coupure ou de réponse `503`, renvoyer le fichier entier. La fiche commence privée, sur support Numérique, à la date du serveur PostgreSQL (UTC dans Compose), sans favori, groupe, titre, description ni tags.

`UPLOAD_MAX_BYTES` fixe le plafond inclusif par fichier à 100 000 000 octets par défaut (413 au-delà). Sharp vérifie les en-têtes et les dimensions à la réception. Le serveur refuse les images illisibles à cette étape, les formats hors JPEG, PNG, WebP, HEIC/HEIF compressé en HEVC et TIFF, les images signalées multipages et celles dépassant 100 millions de pixels (422). La confirmation de réception précède le décodage complet des pixels. Pour un TIFF multipage, exporter chaque page séparément.

Sur le même volume privé, `incoming/<id>` et `originals/<id>` utilisent des liens physiques. Le worker vérifie au démarrage puis chaque minute les dépôts sans écriture depuis une heure. Il retire le lien temporaire et ne supprime l’original que si les deux liens désignent le même fichier et qu’aucune fiche ne le référence.

## Aperçus privés (P05)

La migration remet en attente les travaux autrefois marqués disponibles après simple lecture. Chaque tentative écrit dans un répertoire privé distinct. La transaction PostgreSQL enregistre ensemble l’état `available` et la clé `preview_key` après les quatre conversions. Seul ce couple permet de sélectionner les fichiers `$PRIVATE_STORAGE/previews/<id>/<preview_key>/<taille>.webp`. Le worker efface les fichiers incomplets en cas d’erreur et récupère les répertoires abandonnés à la reprise, y compris après un arrêt au dernier essai.

L’image Docker inclut `heif-convert` (paquet Debian `libheif-examples`) pour décoder le HEVC en PNG temporaire privé. Sharp corrige l’orientation et produit quatre WebP sans EXIF, sans agrandissement, en conservant les proportions et la transparence. Les limites sur le grand côté sont 200, 600, 1 920 et 3 840 px. Le zoom à 3 840 px et l’original restent réservés au propriétaire. La gestion donne accès aux originaux et aux quatre aperçus. Les visiteurs peuvent consulter uniquement les aperçus autorisés de 1 920 px ou moins.

## Vérifier la galerie

Avec Docker Desktop, Node 24, pnpm et Google Chrome installés, exécuter les contrôles à la racine. Chaque suite Docker crée un projet et des volumes éphémères avec des données fictives.

```bash
pnpm build
pnpm typecheck
pnpm lint
pnpm test
bash tests/persistence.sh gallery
```

La dernière commande utilise Playwright avec Chrome en mode sans interface et un transport local pour les liens du compte. Aucune clé Resend ni mise en production requise. Consulter le [compte rendu de recette](docs/v1/recette.md).

## Vérifier P01 à P05

```bash
pnpm typecheck
pnpm lint
pnpm build
pnpm test
```

Le test utilise un projet Compose aléatoire avec ses propres secrets, un port dynamique et deux volumes neufs. Il écrit un témoin SQL et un fichier privé, recrée les conteneurs, vérifie les données et la lecture du fichier depuis les deux services, puis supprime les volumes de test.

Pour cibler P02, lancer `bash tests/persistence.sh queue`. Le scénario interrompt le worker en pleine lecture, vérifie la reprise, puis provoque trois erreurs sur un autre fichier et vérifie la relance sans doublon.

Pour cibler P03, lancer `bash tests/persistence.sh auth`. Le test crée deux fois le propriétaire avec des identifiants fictifs différents puis vérifie par HTTP les accès, la protection CSRF, la mémorisation, la déconnexion et la limite des essais.

Pour cibler P04, lancer `bash tests/persistence.sh upload` (plafond de test de 1 Mo) ou `UPLOAD_MAX_BYTES=100000000 bash tests/persistence.sh upload` pour le plafond de production. Le scénario vérifie aussi la concurrence, la panne d’écriture et la récupération après redémarrage. Le fichier `tests/oriented.heif` contient deux bandes rouge et bleue de 40 × 40 px encodées avec `heif-enc` depuis un JPEG, avec la marque principale `mif1` et une orientation EXIF 6 sans rotation du conteneur. Le petit fichier HEIC de test est un carré bleu synthétique généré avec `magick -size 12x12 xc:blue tests/sample.heic`.

Pour P05, `bash tests/persistence.sh upload` vérifie dans l’image finale le décodage JPEG, PNG, WebP, TIFF, HEIC et HEIF (deux flux HEVC), le refus du TIFF multipage, les dimensions, l’orientation, la transparence, l’absence d’EXIF et les empreintes des originaux. `bash tests/persistence.sh queue` couvre aussi un fichier tronqué et le nettoyage après interruption.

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

## Image Tenkai

Exécuter `bash tests/tenkai.sh` avec Docker Compose pour tester deux installations temporaires. La [procédure Tenkai](docs/v1/exploitation.md#déploiement-tenkai-depuis-github-actions) décrit la CI, les secrets et la création manuelle des propriétaires.

## E-mails de compte

L’application utilise l’API HTTPS de Resend par défaut. Définir `MAIL_FROM` et le secret `RESEND_API_KEY` dans chaque instance. Sans configuration, la galerie et la connexion restent accessibles. Le mode `MAIL_TRANSPORT=test` est réservé aux installations de test isolées.

Exécuter `node --test tests/resend.mjs` pour vérifier les requêtes simulées et `bash tests/persistence.sh gallery` pour les parcours de récupération et de changement d’adresse.
