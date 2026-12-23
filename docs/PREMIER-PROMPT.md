Implémente uniquement P01 dans ce dépôt. Lis AGENTS.md, docs/v1/issues/P01.md, les décisions Q27 et Q29 de docs/v1/Portfolio-V1.md et le périmètre de P02 pour délimiter le travail.

Vérifie Git, Node.js, npm, pnpm et Docker Compose. Donne un plan très court, puis réalise le travail. Initialise AdonisJS avec le kit React/Inertia et TypeScript à la racine. Si le générateur exige un répertoire vide, génère dans un répertoire temporaire puis intègre les fichiers sans écraser les documents, les instructions, les règles Git existantes ni imbriquer un dépôt. Utilise pnpm. N’expose aucune inscription publique du kit.

Prépare une configuration locale reproductible avec Docker Compose, une image applicative commune, une commande web et une commande worker distinctes, PostgreSQL, les migrations et le stockage privé persistant partagé. Fournis un .env.example sans secret. Vérifie séparément la disponibilité des deux processus, sans simuler un traitement qui n’existe pas. La file durable et la gestion des tentatives relèvent de P02.

Teste les critères de P01. Sur un environnement local de test isolé, écris un témoin en base et un autre dans le volume privé, recrée les conteneurs en conservant les volumes puis vérifie la persistance des deux témoins et la lecture du fichier par les deux services. Documente l’installation et la vérification dans le README. N’utilise aucune base distante.

À la fin, indique les fichiers modifiés, les tests réellement exécutés, tout blocage et les commandes exactes pour lancer le projet sur mon Mac. Laisse les changements locaux pour ma revue. Ne crée ni commit, ni push, ni déploiement pour cette première tâche. Arrête-toi après P01.
