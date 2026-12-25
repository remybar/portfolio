# portfolio · Cahier des charges V1

Un espace privé pour ajouter des scans et des dessins numériques, et une galerie publique où le propriétaire choisit ce qu’il montre. La tablette est prioritaire. Sur chaque écran, l’image conserve la première place.

**Périmètre** — 40 décisions validées. Les 10 scénarios de recette, les hypothèses techniques et le découpage en 24 issues sont des propositions de réalisation.

**Première livraison** — Commencer par P01 à P06 pour importer un vrai dessin, suivre sa préparation, consulter sa fiche privée et retrouver son original.

**Hors V1** — Sauvegardes automatiques (V2), lecteur manga dédié, historique de versions, retouche, formats de travail et pièces jointes. Conserver une autre copie des originaux.

## 01 · Accès et publication

Le propriétaire choisit ce que les visiteurs peuvent découvrir. La même règle vaut pour la galerie, une adresse partagée et l’image elle-même.

### Q01 · Deux espaces, un seul compte

Un visiteur anonyme accède à la galerie publique, aux groupes et aux fiches autorisés. Le propriétaire connecté dispose de son espace de gestion et peut ouvrir la vue publique telle que la voit un visiteur. Chaque dessin et chaque groupe a sa propre visibilité.

Issues associées — P03, P08, P09, P21, P24.

### Q02 · Le groupe privé est prioritaire

Un dessin est visible si sa version est prête, si le dessin est public et si son groupe éventuel est public. Un élément à la corbeille est exclu. Avant toute recherche, appliquer ces règles aux images, aux titres, aux suggestions, aux compteurs, aux dates et aux couvertures. Un favori ou un élément épinglé reste soumis aux mêmes conditions.

Le visiteur peut consulter le titre, la description, la date de réalisation, le support, les tags propres et hérités et le groupe public. Garder privés les favoris, le nom, le poids et le format du fichier original, les dates d’ajout et de modification et l’état du traitement. L’épinglage influe uniquement sur l’ordre public.

Issues associées — P08, P24.

### Q18 · Une image de consultation pour les visiteurs

Le visiteur peut agrandir un aperçu limité à 1 920 px sur son plus grand côté. Retirer les EXIF, y compris les coordonnées GPS, de tous les aperçus diffusés. Réserver le fichier original et la version 3 840 px au propriétaire. Omettre le bouton de téléchargement public. Un visiteur peut toujours enregistrer ce que son navigateur affiche.

Issues associées — P05, P08, P09, P20, P24.

### Q33 · Référencement sur demande

L’interrupteur « Autoriser le référencement par les moteurs de recherche » est désactivé à l’installation. Dans cet état, demander la non-indexation des pages et des images. S’il est activé, produire un sitemap limité aux URL publiques et leurs métadonnées. Toujours contrôler les accès, même lorsqu’un lien a déjà circulé.

Issues associées — P09, P22.

**Recette R01** — Une série contient 12 planches dont 9 publiques. Le visiteur en voit 9. Passer le groupe en privé retire les 9 planches de la recherche et bloque les nouvelles requêtes vers leurs anciennes URL, y compris celles des miniatures.

## 02 · Compte et préférences

La galerie occupe le plus d’espace possible. Les commandes de gestion restent accessibles en un geste, même sur tablette.

### Q25 · Connexion par adresse e-mail et mot de passe

Créer le compte unique à l’installation. Une icône discrète mène à /login. Proposer « Se souvenir de moi » pendant 30 jours et la réinitialisation par lien envoyé par e-mail. Permettre de modifier l’adresse et le mot de passe et de déconnecter toutes les sessions. Pour changer d’adresse, demander le mot de passe actuel et envoyer un lien de confirmation à la nouvelle adresse. Jusqu’à confirmation, seule l’ancienne adresse sert à la connexion et à la réinitialisation du mot de passe. Aucun formulaire d’inscription, rôle supplémentaire, pseudonyme, avatar ou compte social.

La déconnexion classique termine la session courante. Le changement d’adresse conserve les sessions. Le changement de mot de passe depuis la gestion termine les autres sessions. La réinitialisation par lien et « Déconnecter tous les appareils » terminent toutes les sessions, y compris la session courante. Appliquer les mêmes règles aux connexions mémorisées.

Issues associées — P03, P10, P21.

### Q26 · Réglages initiaux

Le nom fixe est « portfolio ». Yoru est l’unique thème. Les nouveaux dessins et groupes sont privés par défaut, le support initial est Numérique. Modifier ces valeurs n’altère aucun élément existant. La galerie démarre en mosaïque groupée, du plus récent au plus ancien, avec miniatures moyennes, titres visibles, dates et tags masqués. Le propriétaire définit les valeurs de départ des visiteurs. Chaque navigateur mémorise ensuite ses propres choix. Les préférences du propriétaire sont indépendantes. Les réglages donnent aussi accès au compte, aux tags, à la corbeille et au stockage.

Issues associées — P22.

### Q35 · Navigation compacte

Sur grand écran, mémoriser l’état de la barre latérale rétractable. Prévoir des icônes avec infobulles pour les dessins, groupes, favoris, tags, corbeille, vue publique, paramètres et déconnexion. Garder « Ajouter » accessible. Sur téléphone, utiliser une barre basse et un menu complémentaire. Masquer les outils de gestion en vue publique.

Issues associées — P21.

### Q34 · Adresses stables

Utiliser /dessins/42/dragon-de-feu, /dessins/43 sans titre et /groupes/12/mon-premier-manga. L’identifiant reste stable. Après vérification du droit de lecture, rediriger l’ancien libellé vers l’URL actuelle.

Issues associées — P09.

**Recette R02** — Un visiteur préfère la grille. Au retour, son navigateur retrouve la grille. Un nouveau navigateur voit la mosaïque par défaut. Changer les préférences dans l’espace propriétaire ne modifie aucun de ces deux choix.

## 03 · Dessins et groupes

Un dessin peut exister seul. Un groupe rassemble les planches d’un manga ou les étapes d’une réalisation, dans l’ordre choisi par le propriétaire.

### Q03 · Une seule appartenance

Un dessin appartient à zéro ou un groupe. Il peut être déplacé. Les tags servent à retrouver un même sujet dans plusieurs groupes. Ils ne créent aucune copie du fichier. Garder une identité propre à chaque dessin, même quand sa place dans une série change.

Issues associées — P07, P17.

### Q06 · Une fiche pour chaque groupe

Exiger un titre. Prévoir une description et des tags facultatifs, une visibilité, un favori et une couverture dès qu’un dessin est disponible. Enregistrer création et modification. Le support appartient uniquement aux dessins. Calculer la période à partir des dates extrêmes des dessins visibles par le lecteur. Si elles coïncident, afficher une seule date.

Issues associées — P07, P08, P18.

### Q15 · Les étapes sont des dessins distincts

Un dessin correspond à une image. Pour garder le croquis, l’encrage et le rendu final, créer trois dessins dans un même groupe. Chacun possède ses propres informations et sa visibilité. Le propriétaire peut ainsi publier uniquement le rendu final. La V1 ne gère ni pièces jointes ni fichiers de travail.

Issues associées — P07.

### Q38 · Couverture et compteur

Enregistrer le premier dessin du groupe comme couverture initiale, dès que le groupe contient un dessin. Réorganiser les planches ne change jamais la couverture enregistrée. Tant que ce dessin appartient au groupe, seul le propriétaire peut le remplacer avec « Définir comme couverture ». Si ce dessin est supprimé ou quitte le groupe, enregistrer le premier dessin restant, ou laisser le groupe vide sans couverture. Si elle est privée, montrer au visiteur le premier dessin public prêt sans changer le choix du propriétaire. Un badge de vues superposées indique le nombre de dessins accessibles. Un groupe vide ou sans dessin public prêt reste visible du seul propriétaire.

Issues associées — P07, P08, P11, P18, P24.

**Recette R03** — Un croquis privé du 3 mars sert de couverture à un groupe public. Le seul rendu public date du 16 avril. Un visiteur voit le rendu, un compteur de 1 et la date du 16 avril. Le propriétaire conserve le croquis et la période complète.

## 04 · Ajouter des dessins

Le parcours court consiste à choisir une image, vérifier l’aperçu puis enregistrer. Les options communes et les exceptions par dessin restent disponibles.

### Q39 · Trois points d’entrée

Le sélecteur accepte plusieurs fichiers. Sur ordinateur, déposer des images dans la galerie. Sur mobile et tablette, proposer la prise de photo avec retour au sélecteur si la caméra est indisponible. Tous ces chemins mènent au même aperçu. Aucune retouche, correction de perspective ou découpe automatique en V1.

Issues associées — P13.

### Q04 · Un lot, trois destinations

Créer des dessins indépendants, créer un groupe avec son titre ou choisir un groupe existant. Définir en commun date, tags, description, support et visibilité. Toucher une miniature pour faire une exception sur un ou plusieurs champs. Une modification commune ne change que les champs sans exception sur chaque dessin. Permettre de rétablir les valeurs communes actuelles du lot pour un dessin. Séparer clairement les attributs du groupe et les valeurs appliquées aux dessins. Garder « Enregistrer » accessible. Dans un groupe, conserver l’ordre affiché dans l’aperçu du lot et placer les nouvelles planches après les planches existantes. La réorganisation se fait uniquement dans la sous-galerie après import.

Issues associées — P04, P13, P15, P24.

### Q05 · Une fiche légère

Le fichier est obligatoire. À la sélection du fichier ou du lot, préremplir la date de réalisation avec le jour local de l’appareil dans son fuseau actif. Cette date modifiable reste identique après minuit, une reprise de transfert ou un changement de fuseau. Préremplir le support avec Papier ou Numérique selon les réglages et la visibilité avec la préférence correspondante. Titre, description, tags et groupe sont facultatifs. Favori désactivé par défaut. Enregistrer automatiquement les instants d’ajout et de modification en UTC et les afficher dans le fuseau actif de l’appareil.

Issues associées — P04, P06, P13, P22.

### Q24 · Reprendre un transfert interrompu

Après « Enregistrer », revenir immédiatement à la galerie privée. Afficher un aperçu local si possible, sinon un emplacement provisoire. Montrer discrètement la progression du lot, avec le détail des fichiers en attente à la demande et les erreurs visibles. Pouvoir consulter la galerie pendant le transfert. À la reconnexion, reprendre automatiquement les éléments non confirmés tant que l’application reste ouverte. Relancer les échecs individuellement. Distinguer « Transfert terminé » de « Traitement terminé ». Une fois les originaux confirmés par le serveur, on peut fermer l’onglet.

Issues associées — P06, P14, P24.

**Recette R04** — Importer 15 images dans un groupe, définir « Papier » pour le lot et « Numérique » pour la dernière. Couper la connexion après 8 confirmations puis la rétablir. Retrouver 15 dessins dans le bon ordre et conserver la dérogation.

## 05 · Fichiers et aperçus

Conserver chaque original à l’identique. La galerie sert des copies adaptées à la taille d’affichage et au droit de lecture.

### Q16 · Formats retenus

Accepter JPEG / JPG, PNG, WebP, HEIC / HEIF et TIFF. Écarter les GIF animés, PDF, PSD, KRA et CLIP. Montrer une erreur compréhensible sur le fichier concerné et poursuivre l’import des autres éléments. Les fichiers sources à calques restent hors périmètre.

Issues associées — P04, P05.

### Q40 · Limites et validation

Accepter jusqu’à 100 fichiers par lot et 100 Mo par fichier. Rendre les deux seuils configurables par variables d’environnement. Vérifier le format réel côté serveur. Corriger l’orientation visuelle avant de retirer les EXIF des aperçus. Respecter la transparence des PNG. Un échec de décodage reste local au fichier.

Issues associées — P04, P05, P13, P23, P24.

### Q17 · Quatre tailles de consultation

Générer des WebP limités à 200 px pour les petites vignettes, 600 px pour la galerie, 1 920 px pour une fiche et 3 840 px pour le zoom du propriétaire. Mesurer le plus grand côté, conserver les proportions et ne jamais agrandir. Même pour une petite image, servir au public une copie nettoyée. L’original reste intact et privé.

Issues associées — P05, P06.

### Q23 · Doublons exacts

Calculer le SHA-256 du fichier reçu. Ignorer un doublon exact, même renommé, dans le lot ou parmi les fichiers déjà importés. Une image modifiée peut être ajoutée. Afficher le nombre de fichiers enregistrés, ignorés et en erreur avec accès au détail. Deux transferts simultanés du même fichier ne doivent créer qu’un dessin. Lors d’un remplacement, refuser tout doublon exact sans modifier le dessin. Signaler si l’image est déjà celle du dessin, sinon proposer un lien vers le dessin existant ou vers la corbeille selon son emplacement.

Issues associées — P04, P12, P14.

**Recette R05** — Envoyer un JPEG orienté avec GPS, sa copie renommée, un PNG transparent et un PDF. Obtenir deux dessins, un doublon et un refus. Vérifier l’orientation, l’absence d’EXIF publics, la transparence et les originaux intacts.

## 06 · Traitement asynchrone

Deux processus utilisent le même code et le même disque persistant. Le serveur web reçoit les originaux. Le worker prépare les images.

### Q29 · Une seule application

AdonisJS, Inertia.js, React, TypeScript, Tailwind CSS, shadcn/ui, Lucide React et Sharp. Un dépôt, PostgreSQL et un déploiement Docker via tenkai.cloud sur le VPS Infomaniak. L’application web et le worker partagent le volume des images. La V1 ne nécessite ni API REST séparée ni Redis.

Issues associées — P01, P23.

### Q30 · Un traitement par fichier

Valider le transfert et l’empreinte, inscrire les métadonnées et enregistrer une tâche durable. Le worker prépare les dérivés hors de la requête web. Afficher « En attente », « En traitement », « Disponible » ou « En erreur ». Dès confirmation de l’original, le propriétaire peut modifier la fiche, récupérer l’original, classer le dessin dans un groupe et le supprimer, même si le traitement initial est en attente, en cours ou en erreur. Seule une version entièrement prête peut être publiée. Autoriser la relance manuelle du traitement initial en erreur.

Issues associées — P02, P05, P14, P23.

### Q31 · File PostgreSQL

Conserver les tâches dans PostgreSQL, reprendre après redémarrage et prévoir trois tentatives automatiques au total pour un import initial. Un remplacement dispose d’une seule tentative (Q37). Régler la concurrence du worker par variable d’environnement. Une reprise ne doit créer ni doublon ni version partielle. L’ordre de fin des tâches ne change pas l’ordre d’import.

Issues associées — P02, P12, P23.

### Q32 · Suivi toutes les trois secondes

Tant que le propriétaire a des tâches actives, demander leur état toutes les trois secondes. Rafraîchir les miniatures prêtes sans recharger la galerie. Arrêter lorsque tous les traitements sont terminés ou en erreur. Reprendre le suivi à la réouverture si des tâches sont toujours en cours. Aucun flux permanent requis.

Issues associées — P06, P14, P24.

**Recette R06** — Arrêter le worker au milieu d’un lot, fermer l’onglet après transfert et redémarrer le processus. Chaque image doit aboutir à un état final unique. Une erreur persistante reste visible et relançable, sans interrogation en boucle.

## 07 · Tags et recherche

La recherche doit retrouver une planche précise à l’intérieur d’une série, même si la couverture représente un autre sujet.

### Q07 · Tags propres et hérités

Un groupe et chaque dessin peuvent recevoir leurs propres tags. À l’import, chaque dessin reçoit comme tags propres ceux du lot, complétés par ses ajouts et diminués de ses retraits individuels. Un dessin hérite dynamiquement des tags de son groupe. Distinguer visuellement les tags hérités. Un changement du groupe se répercute sur ses dessins. Un déplacement retire uniquement les anciens tags hérités et ajoute ceux du groupe de destination.

Issues associées — P15, P16, P17.

### Q09 · Tous les tags ou au moins un

Avec plusieurs tags sélectionnés, montrer deux choix. « Tous les tags » exige chaque terme sur le même dessin, héritage compris. « Au moins un tag » accepte une correspondance. Activer « Tous les tags » par défaut. Masquer le sélecteur avec zéro ou un seul tag.

Issues associées — P16.

### Q10 · Recherche et filtres cumulables

Une correspondance sur le titre, la description ou les tags du groupe vaut pour chaque dessin visible du groupe, sous réserve des autres filtres. Rechercher sans distinction de casse ou d’accents dans les titres, descriptions et tags des dessins et des groupes. Combiner tags, support, période de réalisation et type de résultat (dessins individuels ou groupes). Pour le propriétaire, ajouter favoris, visibilité, absence de tags, de description ou de groupe. Une barre compacte ouvre un panneau rétractable. Montrer les filtres actifs amovibles, le total et une remise à zéro.

Issues associées — P16.

### Q22 · Gestion des tags

Suggérer les libellés existants à la saisie. Créer sur Entrée ou virgule, nettoyer les espaces et éviter les doublons de casse. Dans les paramètres, consulter les utilisations, renommer, fusionner et supprimer un tag partout sans supprimer un dessin. La V1 utilise une liste simple, sans hiérarchie ni couleurs configurables.

Issues associées — P15.

**Recette R07** — Deux dessins d’un groupe « manga » portent respectivement « dragon » et « paysage ». En mode Tous, « manga + dragon » renvoie le premier et « dragon + paysage » ne renvoie rien. En mode Au moins un, les deux derniers tags renvoient les deux dessins.

## 08 · Parcourir la galerie

Choisir ce que la galerie regroupe indépendamment de la disposition des images. Les deux commandes restent accessibles dans la barre d’outils.

### Q08 · Vue groupée ou à plat

En vue groupée, un groupe occupe une seule place. En cas de filtrage, utiliser temporairement le premier dessin correspondant et afficher le nombre de correspondances sur le total visible. Ouvrir sur les seuls résultats avec une action pour tout voir. À plat, montrer chaque dessin et signaler son appartenance à un groupe.

Issues associées — P16, P19, P24.

### Q11 · Quatre dispositions

La grille aligne des miniatures uniformes et peut recadrer les aperçus. La mosaïque conserve les proportions. Le carrousel met un dessin au centre avec voisins et bandeau de miniatures. La chronologie sépare les mois et les années. Proposer quatre icônes, une taille réglable lorsque pertinente et des commandes pour les titres, dates et tags. Mémoriser les choix.

Issues associées — P19, P21.

### Q14 · Tri et épinglage

Trier par réalisation, ajout, modification ou titre, dans les deux sens. La galerie démarre par les réalisations récentes. Un groupe se classe selon le dessin visible le plus récent. La sous-galerie suit par défaut l’ordre d’import modifiable par glisser-déposer tactile. Épingler des dessins ou groupes en tête de galerie, en respectant les filtres et la visibilité.

Issues associées — P18.

### Q36 · Défilement continu

Charger par lots de 30, réserver la place des miniatures et différer le téléchargement des images éloignées. Proposer de remonter en tête. Dans le carrousel, anticiper les voisins. Rétablir exactement la position, les filtres et le tri lorsqu’on revient d’un groupe ou d’un dessin.

Issues associées — P19, P20.

**Recette R08** — Filtrer sur « dragon » dans une série de 15 dessins visibles dont 3 correspondent. Vérifier la couverture temporaire et le compteur 3/15. La vue à plat montre trois dessins. Retirer le filtre rétablit la couverture enregistrée.

## 09 · Consulter et modifier

Sur tablette, l’image est prioritaire. L’accès à la fiche, au plein écran et aux outils de modification reste prévisible.

### Q12 · Fiche puis plein écran

Ouvrir une fiche avec environ 70 % de la largeur pour le dessin et 30 % pour les informations. Un clic ou un toucher agrandit l’image. Échap ou Fermer revient à la fiche. Conserver le mode pendant la navigation. Prévoir flèches, balayage, compteur, zoom à la molette, pincement, double-clic ou double toucher, déplacement et masquage des commandes inactives. Réserver les actions de gestion au propriétaire.

Issues associées — P06, P20, P24.

### Q13 · Sous-galerie

Ouvrir le groupe sur un bandeau compact avec titre, description et tags, puis ses dessins. Proposer les quatre dispositions, respecter l’ordre personnalisé par défaut et garder le contexte des résultats. L’ouverture d’une planche rejoint la fiche classique. Aucun lecteur manga dédié en V1.

Issues associées — P07, P19, P20.

### Q21 · Sélection multiple

« Sélectionner » affiche une barre contextuelle. Ajouter ou retirer des tags, changer le support, la date ou la visibilité, créer ou rejoindre un groupe, déplacer, ajouter ou retirer des favoris et envoyer à la corbeille. Masquer les commandes à la sortie du mode. Protéger les tags hérités des modifications directes.

Issues associées — P17.

### Q37 · Remplacer une image

Après confirmation, préparer le nouveau fichier en arrière-plan. Autoriser un seul remplacement à la fois par dessin. Bloquer la suppression du dessin pendant le remplacement, y compris via son groupe ou une sélection. La visibilité reste modifiable. L’ancienne version reste utilisable jusqu’au succès. Conserver identifiant, adresse, titre, description, tags, date de réalisation, groupe, visibilité, favori et épinglage. Effectuer une seule tentative de traitement. En cas d’échec, écarter le nouveau fichier et ses aperçus sans modifier le dessin ni relancer le traitement. Après succès, remplacer le fichier et tous ses aperçus ensemble, sans historique.

Issues associées — P12, P24.

**Recette R09** — Ouvrir le troisième résultat en plein écran, passer au quatrième, revenir à sa fiche puis à la galerie. Conserver le contexte. Simuler ensuite un remplacement en erreur et contrôler que l’ancienne image fonctionne encore.

## 10 · Conservation et suppression

La corbeille permet d’annuler une erreur de manipulation. La sauvegarde indépendante est reportée en V2.

### Q19 · Corbeille pendant 30 jours

Retirer immédiatement les dessins supprimés de la galerie. Toute restauration remet le dessin en privé, quelle que soit sa visibilité précédente. Si son groupe d’origine existe encore, le dessin restauré rejoint la fin du groupe sans remplacer une couverture existante. Sinon, il revient sans groupe. Le propriétaire peut restaurer ses dessins avec leurs autres métadonnées jusqu’à la fin du délai, les supprimer définitivement ou vider la corbeille après confirmation. Le délai expire exactement 720 heures après la mise à la corbeille, indépendamment du fuseau et des changements d’heure. À cet instant, refuser toute restauration et purger automatiquement les originaux, copies, métadonnées et associations correspondantes.

Issues associées — P11, P24.

### Q20 · Seuls les dessins vont à la corbeille

Annoncer le nombre de dessins concernés avant confirmation. Avertir que le groupe disparaît définitivement. Envoyer chacun de ses dessins séparément à la corbeille. Restaurer un ou plusieurs dessins sans groupe. Le propriétaire doit recréer le groupe manuellement s’il le souhaite. Aucune action « Dissocier » en V1. Pour conserver un dessin, le déplacer avant de supprimer son groupe.

Issues associées — P11, P24.

### Q27 · Disque local extensible

Utiliser le disque du VPS et un volume persistant indépendant du cycle de vie des conteneurs. Augmenter l’espace au besoin, sans quota applicatif. Dans les paramètres, présenter l’espace utilisé, le nombre de dessins et la répartition des volumes entre originaux et dérivés.

Issues associées — P01, P22, P23.

### Q28 · Sauvegardes en V2

La première version ne comprend ni tâche de sauvegarde intégrée, ni dépôt distant, ni section « Sauvegardes ». Conserver une copie indépendante des fichiers importants en attendant la V2. Une panne du disque peut toucher à la fois la galerie et la corbeille.

Issues associées — P22, P23, P24.

**Recette R10** — Supprimer une série publique de 12 planches publiques. Vérifier 12 dessins distincts dans la corbeille. À J+29, en restaurer un puis deux autres ensemble. Vérifier trois dessins privés sans groupe, leurs anciennes URL inaccessibles aux visiteurs et neuf dessins encore à la corbeille. À J+30, purger les neuf restants sans fichier orphelin et vérifier que les trois restaurés sont intacts.

## Hypothèses de mise en œuvre à vérifier

Ces précisions complètent les décisions sans modifier le périmètre validé.

**Transfert et traitement** — La reprise réseau concerne les fichiers non confirmés tant que l’application reste ouverte. Recommencer au besoin le fichier interrompu. La reprise octet par octet et le stockage local après fermeture ne font pas partie des exigences.

**Visibilité après déplacement** — Afficher un avertissement avant une opération qui rendra des dessins publics, notamment en déplaçant un dessin public hors d’un groupe privé. N’exposer aucun nom de fichier ou tag privé par l’autocomplétion.

**TIFF et images multiples** — Tester un TIFF simple et un fichier multipage. Pour la V1, proposer de refuser explicitement un TIFF multipage en invitant à exporter chaque feuille séparément. Ne jamais ignorer silencieusement les pages suivantes.

**Doublons dans la corbeille** — Signaler le doublon et proposer d’ouvrir la corbeille pour restaurer le dessin. Ne pas le restaurer ou le republier sans action du propriétaire.

**Délimitation des essais** — Pour un import initial uniquement, interpréter les trois tentatives comme trois exécutions automatiques au total, puis permettre une relance manuelle. Régler la concurrence après un essai sur le VPS.

**Navigation et accessibilité** — Sur un écran étroit, placer les informations sous le dessin. Sur tablette et ordinateur, viser le partage 70/30. Tester les contrôles au clavier et au toucher.

### Vérifications techniques

Tester un vrai HEIC compressé en HEVC dans l’image Docker finale. La prise en charge dépend de la compilation de libvips et des codecs installés. Vérifier également l’adaptateur PostgreSQL de la file AdonisJS avec la version retenue. Pour les fichiers non HTML, tester l’en-tête X-Robots-Tag.

- [Sharp · formats précompilés](https://sharp.pixelplumbing.com/install/)
- [Sharp · HEIC et HEVC](https://sharp.pixelplumbing.com/api-output/#heif)
- [Sharp · entrées multipages](https://sharp.pixelplumbing.com/api-constructor/)
- [AdonisJS · file en base](https://docs.adonisjs.com/guides/digging-deeper/queues)
- [Google · directives d’indexation](https://developers.google.com/search/docs/crawling-indexing/robots-meta-tag)

## Plan proposé

Les identifiants P01 à P24 sont internes au projet. La taille relative M indique une issue ciblée, L une intégration qui touche plusieurs composants. Les dépendances déterminent l’ordre de réalisation.

### Étape 1 · Un premier dessin privé

| Issue | Objectif | Taille | Prérequis |
|---|---|---|---|
| P01 | Démarrer l’application et ses deux processus | M | Aucun |
| P02 | Exécuter des tâches durables dans PostgreSQL | L | P01 |
| P03 | Créer le compte unique et protéger la gestion | M | P01 |
| P04 | Accepter un premier dessin privé et détecter les doublons | L | P02, P03 |
| P05 | Générer les quatre aperçus et vérifier les formats réels | L | P04 |
| P06 | Consulter le premier dessin et suivre son traitement | M | P05 |

### Étape 2 · Une galerie publique maîtrisée

| Issue | Objectif | Taille | Prérequis |
|---|---|---|---|
| P07 | Organiser une série et choisir sa couverture | M | P06 |
| P08 | Appliquer les droits à toutes les images et données publiques | L | P07 |
| P09 | Publier une galerie avec des liens stables et un référencement facultatif | M | P08 |
| P10 | Gérer le compte et les sessions | M | P03 |
| P11 | Mettre à la corbeille, restaurer et purger à 30 jours | L | P08 |
| P12 | Remplacer une image sans perdre sa fiche | L | P08, P11 |

### Étape 3 · Des collections faciles à classer

| Issue | Objectif | Taille | Prérequis |
|---|---|---|---|
| P13 | Importer un lot depuis la tablette ou l’ordinateur | L | P07 |
| P14 | Reprendre les transferts après une coupure | L | P13 |
| P15 | Saisir, hériter et administrer les tags | M | P07, P13 |
| P16 | Filtrer et rechercher dans les deux vues | L | P09, P15 |
| P17 | Modifier plusieurs dessins par sélection | M | P11, P15 |
| P18 | Trier, épingler et ordonner les planches | M | P16 |

### Étape 4 · Une V1 prête à déployer

| Issue | Objectif | Taille | Prérequis |
|---|---|---|---|
| P19 | Afficher la grille, la mosaïque, le carrousel et la chronologie | L | P18 |
| P20 | Naviguer de la fiche au plein écran | M | P19, P12 |
| P21 | Finaliser la navigation Yoru sur les trois formats d’écran | M | P10, P17, P20 |
| P22 | Enregistrer les préférences et présenter le stockage | M | P21 |
| P23 | Préparer le déploiement sur le VPS Infomaniak | M | P22, P14 |
| P24 | Exécuter la recette transversale de V1 | M | P23 |
