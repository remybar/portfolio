# portfolio · Préparation du batch P06 à P24

D01 à D22 validées en entretien. Les choix suivants ont été délégués pour la première itération. Lire la [fiche](issues/), le [cahier V1](Portfolio-V1.md), le [plan](plan.json) et le [glossaire](../../CONTEXT.md).

## Point de départ

Au commit local `08dcbd4`, P01 à P05 ont des réalisations locales malgré les issues ouvertes. Les fiches P06 à P24 correspondent aux issues #6 à #24. Pour le batch, appliquer les décisions validées ici et le Markdown local actualisé en priorité sur les anciens libellés GitHub et le PDF, notamment pour Q20. L’ordre numérique satisfait tous les prérequis. P10 dépend seulement de P03. P23 réunit les branches P14 et P22 avant P24.

- P04 accepte un fichier brut par requête authentifiée. La date par défaut est celle de PostgreSQL en UTC dans Compose. Une empreinte identique renvoie l’identifiant existant. Aucun nom de fichier n’est enregistré.
- P05 refuse les TIFF multipages dès la réception. Le traitement admet trois essais automatiques au total. La relance manuelle existe côté service. Les routes de lecture restent à créer.

## Décisions validées

### D01 · Confirmer toute mise en ligne

P06 à P09, P11 à P14, P17 et recette P24. Complète Q02, Q19, Q20, Q24 et Q30 ainsi que les commentaires des issues #7, #11 et #17.

Avant toute opération qui rendra des dessins accessibles au public, directement ou indirectement, présenter le nombre et les titres concernés. Permettre d’annuler sans aucune modification. Cette règle vaut aussi pour un seul dessin, un déplacement, un changement de visibilité du groupe et une publication différée après traitement.

Si la liste change entre l’avertissement et la validation, interrompre toute l’opération, actualiser le bilan et demander une nouvelle confirmation. Pour un traitement différé, recueillir la confirmation avant de lancer l’opération. Le traitement ne vaut jamais autorisation de publier un dessin supplémentaire.

**Cas de recette** — Déplacer deux dessins marqués publics d’un groupe privé vers un groupe public. Annuler et vérifier que les deux restent en place. Recommencer en changeant la visibilité d’un dessin dans une autre session avant validation. Vérifier qu’aucun déplacement ne passe avant confirmation du bilan actualisé.

### D02 · Réimport d’un dessin à la corbeille

P06, P11, P13, P14 et recette P24. Complète Q19, Q20 et Q23 ainsi que les commentaires des issues #4 et #11.

Compter le fichier parmi les doublons ignorés, sans créer de copie, restaurer ni republier. Poursuivre le lot. Dans le détail, indiquer que le dessin est à la corbeille et proposer « Voir dans la corbeille ».

Depuis la corbeille, proposer la restauration du dessin concerné, même si son groupe a été supprimé (D03). Le dessin restauré reste privé (D04).

**Cas de recette** — Réimporter une planche renommée d’un groupe supprimé de 12 dessins et un fichier inédit. Vérifier un doublon ignoré, un nouvel enregistrement et aucune restauration. Restaurer cette seule planche et vérifier que les 11 autres restent à la corbeille. Répéter avec un dessin supprimé seul.

### D03 · Supprimer le groupe et récupérer ses dessins séparément

P11 et P24. Révise Q20, R10 et la partie de D02 relative aux groupes. La confirmation indique le nombre de dessins et la perte définitive du groupe. Seuls les dessins ont une entrée dans la corbeille. Restaurer une sélection revient à restaurer chaque dessin indépendamment. Aucun groupe, ordre de série ou choix de couverture à reconstituer. Le propriétaire peut recréer un groupe manuellement. Les tags propres restent attachés au dessin, les tags hérités disparaissent avec le groupe (Q07).

**Cas de recette** — Suivre [R10](Portfolio-V1.md#10--conservation-et-suppression). Un dessin déjà à la corbeille conserve sa propre échéance.

### D04 · Toujours restaurer en privé

P11 et P24, Q19 et R10. Pour chaque dessin restauré, seul ou en sélection, fixer la visibilité choisie à « privé », même si le dessin était public avant sa suppression. La restauration ne demande donc aucune confirmation de publication. Seule une action ultérieure explicite peut republier le dessin, selon D01.

**Cas de recette** — En complément de R10, restaurer un dessin public supprimé seul. Vérifier que la fiche et les aperçus restent inaccessibles aux visiteurs, y compris si un traitement se termine après la restauration.

### D05 · Retrouver le groupe d’origine s’il existe encore

P07, P11, P15 et P24. À la restauration, rattacher chaque dessin en privé à son groupe d’origine si ce groupe existe encore. Il hérite alors des tags actuels du groupe (Q07). Si le groupe a disparu, restaurer le dessin sans groupe, même si un autre groupe porte le même titre. D03 reste applicable à la suppression du groupe entier.

**Cas de recette** — Supprimer une planche seule, puis la restaurer dans sa série publique. Vérifier son rattachement et son absence du compteur public. Répéter après suppression de la série et création d’une série homonyme. Vérifier que la planche revient sans groupe.

### D06 · Ajouter les dessins restaurés en fin de groupe

P07, P11, P18 et P24. Quand D05 rétablit une appartenance, ajouter le dessin après les planches présentes. Conserver leur ordre et la couverture actuelle. Si le groupe était vide, appliquer Q38. Le propriétaire peut ensuite réordonner les planches.

**Cas de recette** — Supprimer la planche de couverture, réordonner la série et choisir une autre couverture. Restaurer la planche. Vérifier sa dernière position, le maintien du nouvel ordre et de la nouvelle couverture.

### D07 · Bloquer la suppression pendant un remplacement

P11, P12, P17 et P24. Complète Q37. Dès le début du remplacement et jusqu’à son succès ou son échec, empêcher la suppression du dessin. Conserver la possibilité de le rendre privé. Le traitement initial après import reste couvert par le scénario de suppression de P11.

**Application au batch** — Introduire le verrou avec P12. Désactiver la commande avec une explication et vérifier aussi côté serveur, y compris depuis un autre onglet. Si une suppression de groupe ou de sélection touche ce dessin, refuser toute la suppression et indiquer le blocage. Ne supprimer aucun autre dessin de cette opération.

**Cas de recette** — Pendant un remplacement, tenter une suppression directe, via le groupe puis via une sélection. Vérifier que rien ne disparaît et que le remplacement continue. Tester la mise en privé, puis vérifier que la suppression redevient possible après succès comme après échec.

### D08 · Un seul remplacement actif par dessin

P12 et P24. Complète Q37. Désactiver « Remplacer » pour le dessin concerné pendant toute l’opération, comme pour la suppression (D07). Refuser toute demande concurrente côté serveur sans interrompre le premier remplacement. Les autres dessins restent indépendants. Réactiver la commande au succès ou à l’échec final.

**Cas de recette** — Depuis deux onglets, envoyer simultanément deux fichiers distincts pour le même dessin. Vérifier qu’un seul remplacement démarre. Pendant ce temps, vérifier qu’un autre dessin accepte un remplacement.

### D09 · Une seule tentative par remplacement

P12 et P24. Exception à Q31 pour Q37. Si la préparation réussit, basculer l’original et les quatre aperçus ensemble. Sinon, conserver la version disponible sans modifier la fiche ni annuler les changements du propriétaire intervenus entre-temps. Écarter le candidat et les copies partielles, lever les blocages D07 et D08. Seul un nouvel envoi explicite démarre un autre remplacement.

**Application au batch** — Conserver les trois essais et la relance manuelle pour l’import initial. Selon la convention de P02, une tentative interrompue après réservation compte. À la reprise, nettoyer un remplacement interrompu avant bascule sans le réexécuter. Après bascule, conserver la nouvelle version et terminer le nettoyage de l’ancienne.

**Cas de recette** — Provoquer un échec puis redémarrer le worker. Vérifier une seule tentative, l’original et les aperçus précédents intacts, la fiche toujours disponible et les commandes réactivées. Répéter avec une interruption en cours de préparation.

### D10 · Refuser un doublon lors du remplacement

P12 et P24. Complète Q23 et Q37. Comparer les octets reçus selon la règle de dédoublonnage de P04, même si le fichier a changé de nom. Dans les trois cas, laisser le dessin intact et ne lancer aucun traitement.

| Fichier proposé | Résultat attendu |
|---|---|
| Image actuelle du dessin | « Cette image est déjà utilisée pour ce dessin. » |
| Image d’un autre dessin actif | Refuser et proposer un lien vers cet autre dessin dans la gestion privée. |
| Image d’un dessin à la corbeille | Refuser et proposer « Voir dans la corbeille » selon D02. |

**Cas de recette** — Essayer successivement les trois fichiers renommés. Vérifier le message ou la destination du lien, les originaux et aperçus inchangés, et l’absence de restauration ou de nouvelle tâche.

### D11 · Date de réalisation locale à la sélection

P06, P13, P14, P16, P18, P19 et P24. Complète Q05. Pour chaque nouvelle sélection simple ou multiple, prendre le jour civil dans le fuseau actif de l’appareil à cet instant. Ne fixer aucun fuseau géographique. Conserver la date proposée ou corrigée, y compris les exceptions du lot, durant le transfert et les reprises. Afficher, filtrer, trier et regrouper les dessins selon cette même date dans tous les fuseaux.

**Application au batch** — Transmettre la date choisie avec le dépôt et conserver le type date de `drawn_on`. Le défaut UTC de P04 ne doit pas décider du jour du formulaire. Distinguer cette date des instants d’ajout et de modification.

**Cas de recette** — À l’instant simulé `2026-07-02T05:30:00Z`, une sélection à Los Angeles donne le 1er juillet. Reprendre le lot à Montréal et vérifier que le 1er juillet et les exceptions restent intacts. Une nouvelle sélection à Montréal au même instant donne le 2 juillet. Vérifier les dates des dessins depuis Bruxelles.

### D12 · Horodatages et délai de restauration

P06, P07, P11, P18 et P24. Complète Q05, Q06 et Q19. Enregistrer en UTC les instants d’ajout et de modification des dessins et groupes. Les afficher dans le fuseau courant de l’appareil et les trier chronologiquement. La date de réalisation reste un jour civil selon D11.

Le délai de restauration est de 720 heures écoulées depuis la suppression. Comparer les instants côté serveur. À l’échéance exacte, la restauration est fermée, même si la purge physique doit être reprise après une panne.

**Cas de recette** — Simuler une suppression le 1er mars 2026 à 18 h UTC et un changement de fuseau entre Montréal et Bruxelles. Vérifier la restauration possible le 31 mars à 17 h 59 min 59 s UTC et refusée dès 18 h UTC, même si le worker est arrêté. Vérifier la purge à sa reprise.

### D13 · Gérer un dessin dès confirmation de son original

P06 à P08, P11 et P24. Complète Q05, Q17 et Q30. Après confirmation du transfert, le propriétaire peut ouvrir et corriger la fiche et télécharger son original (P06), le classer dans un groupe (P07) et le supprimer (P11). Ces actions restent accessibles en attente, en traitement initial et en erreur. Seul un traitement initial en erreur peut être relancé manuellement. D07 et D09 restent propres au remplacement.

**Cas de recette** — Suspendre le worker, importer un dessin et modifier sa fiche. Comparer les octets de l’original téléchargé. Classer le dessin dans un groupe public et vérifier son absence de la vue publique jusqu’à disponibilité, même si sa visibilité choisie est publique. Provoquer une erreur, vérifier les mêmes actions et la relance. Sur un autre dessin, vérifier qu’une fin de traitement tardive ne le fait pas sortir de la corbeille.

### D14 · Conserver la couverture initiale après réorganisation

P07, P08, P11, P13, P16 et P18. Précise Q38. Le premier dessin dans l’ordre du groupe devient sa couverture initiale. Pour un lot, respecter l’ordre d’import indépendamment de la fin des traitements. La couverture initiale et celle choisie ensuite par le propriétaire suivent la même règle. Tant que le dessin reste dans le groupe, seule l’action « Définir comme couverture » change le choix enregistré.

Si le dessin quitte le groupe, appliquer le repli de Q38 au premier dessin restant dans l’ordre des planches. Un groupe vide attend son prochain dessin. Les substitutions liées aux droits ou au filtrage restent temporaires (Q38 et Q08).

**Cas de recette** — Créer A, B, C puis déplacer C en tête. Après rechargement, A représente toujours le groupe. Choisir B et réordonner à nouveau. B reste la couverture. Vérifier que la vue publique et la recherche ne modifient pas ce choix.

### D15 · Import asynchrone discret et V1 par étapes

Conserver le worker et la file PostgreSQL (Q29 à Q32). Concevoir le parcours courant pour un à dix dessins sur tablette. Ce volume décrit l’usage attendu. Le plafond configurable de Q40 reste inchangé.

- **P06** — Après « Enregistrer », revenir à la galerie privée avec une vignette locale si possible, sinon un emplacement indiquant la progression. Afficher clairement les erreurs et permettre la relance prévue. Attendre la confirmation du serveur avant de présenter l’original comme enregistré (D13).
- **P13** — Étendre ce parcours aux lots, sans imposer de renseigner les champs facultatifs.
- **P14** — Conserver les transferts pendant la navigation interne, afficher une progression compacte et rendre le détail accessible à la demande. Indiquer quand les originaux sont confirmés et que l’onglet peut être fermé. Aucun écran de gestion de la file à ajouter.

**Cas de recette** — Importer un dessin puis un petit lot, dont un fichier sans aperçu local. Vérifier que la galerie reste utilisable, que les aperçus du serveur remplacent les vignettes provisoires sans doublon et que la fermeture après confirmation des originaux ne compromet pas le traitement.

### D16 · Informations de la galerie publique

P08, P09, P15, P16, P18 à P20 et P24. Complète Q02, Q10, Q14 et Q33. Après contrôle de visibilité, appliquer la même règle aux visiteurs et au propriétaire en vue publique.

| Informations | Règle |
|---|---|
| Titre, description, date de réalisation, support, tags propres et hérités, groupe public | Consultables même si les préférences d’affichage les masquent dans la galerie |
| Favoris, nom, poids et format de l’original, dates d’ajout et de modification, état du traitement | Réservés au propriétaire en gestion |
| Épinglage | Effet sur l’ordre uniquement, sans indicateur public |

**Application au batch** — Conserver les tris de Q14 côté serveur. Exclure les champs privés des données envoyées, y compris les curseurs de pagination lisibles, les métadonnées et le sitemap. Conserver les identifiants publics, les liens et les dimensions nécessaires à la présentation des aperçus.

**Cas de recette** — Ouvrir un dessin public favori et épinglé, avec un tag propre et un tag hérité. Comparer les réponses en navigation anonyme et en prévisualisation publique. Vérifier les deux tags et l’absence des champs privés dans les fiches, recherches, pages suivantes et métadonnées.

### D17 · Confirmer la nouvelle adresse du propriétaire

P10 et P24. Complète Q25. Demander la nouvelle adresse et le mot de passe actuel. Après vérification du mot de passe, envoyer un lien de confirmation à la nouvelle adresse. Tant que le propriétaire ne la confirme pas, seule l’adresse actuelle permet de se connecter et de recevoir un lien de réinitialisation. Après confirmation, ces deux usages passent à la nouvelle adresse.

**Cas de recette** — Avec le transport de test, vérifier qu’un mot de passe incorrect ne déclenche aucun envoi. Simuler une adresse mal saisie et vérifier que l’ancien accès fonctionne toujours. Confirmer ensuite une adresse correcte et tester les deux adresses pour la connexion et la récupération, avec une réponse publique de récupération identique.

### D18 · Déconnexion et connexions mémorisées

P10, P21 et P24. Complète Q25. Appliquer chaque règle aux sessions actives et aux connexions mémorisées pendant 30 jours.

| Action | Sessions à révoquer |
|---|---|
| Déconnexion classique | Session courante uniquement |
| Changement d’adresse confirmé | Aucune |
| Changement de mot de passe depuis la gestion | Toutes sauf la session courante |
| Réinitialisation réussie par lien | Toutes, y compris la session courante |
| « Déconnecter tous les appareils » | Toutes, y compris la session courante |

**Cas de recette** — Ouvrir deux navigateurs A et B avec mémorisation. Pour chaque ligne, repartir de cet état et effectuer l’action depuis A. Vérifier les accès à la gestion dans A et B, puis répéter sans les cookies de session en conservant ceux de mémorisation. Une connexion révoquée ne doit pas se rétablir automatiquement.

### D19 · Ordre des planches à l’import

P13, P14, P18 et P24. Complète Q04, Q14 et Q31. L’ordre affiché dans l’aperçu du lot fait foi. Dans un groupe existant, ajouter les nouveaux dessins après les planches déjà présentes. Conserver cet ordre malgré les reprises et les différences de durée de traitement. La réorganisation intervient après import dans la sous-galerie (P18). L’écran d’import ne propose aucun réordonnancement.

**Cas de recette** — Dans une série X, Y, importer A, B, C dans cet ordre. Simuler une coupure sur B et terminer le traitement de C avant celui de B. Vérifier après reprise et rechargement l’ordre X, Y, A, B, C et la couverture inchangée. Répéter dans un nouveau groupe et vérifier que A est la couverture initiale (D14).

### D20 · Exceptions par champ dans un lot

P13 à P15 et P24. Complète Q04 et R04. La date de réalisation, les tags, la description, le support et la visibilité suivent chacun la valeur commune tant que le dessin ne déroge pas à ce champ. Modifier le lot préserve les exceptions. Rétablir les valeurs communes sur un dessin retire ses exceptions et lui applique les valeurs actuelles du lot. Il suit à nouveau les modifications communes. Les autres dessins et les attributs du groupe restent inchangés.

**Cas de recette** — Sur cinq dessins « Papier », passer le troisième en « Numérique » et lui attribuer une description particulière. Modifier la date et la description communes. Vérifier la nouvelle date sur les cinq dessins et les deux exceptions sur le troisième, y compris après reprise. Dans un second essai, rétablir les valeurs communes du troisième avant enregistrement puis modifier le lot et vérifier que les cinq dessins suivent.

### D21 · Ajouter ou retirer des tags par dessin dans un lot

P13 à P15, P17 et P24. Précise D20 pour Q04 et Q07. Chaque dessin suit les tags communs avec ses ajouts et retraits individuels. Une exception porte sur le tag concerné. Les autres tags continuent de suivre le lot. Rétablir les valeurs communes efface aussi ces ajouts et retraits. À l’enregistrement, la liste résultante devient celle des tags propres du dessin.

Les tags hérités du groupe restent indépendants. Si un tag est à la fois commun au lot et hérité du groupe, le retirer du lot pour un dessin enlève uniquement sa provenance propre. Il reste visible comme tag hérité tant que le groupe le fournit.

**Cas de recette** — Importer cinq dessins avec « manga » et « personnage » dans un groupe portant « personnage ». Sur le troisième, ajouter « dragon » et retirer « personnage ». Après import, déplacer ce dessin dans un groupe sans tags. Vérifier qu’il conserve « manga » et « dragon » et perd « personnage ». Les quatre autres conservent leurs deux tags propres.

### D22 · Recherche dans les groupes

P16. Une correspondance sur le titre, la description ou les tags du groupe s’étend à chacun de ses dessins autorisés. Pour « Voyage au Japon », rechercher « Japon » retourne les 15 planches visibles à plat et une série 15/15 en vue groupée. Les critères complémentaires doivent tous correspondre sur la même planche.

## Arbitrages délégués pour la première itération

- **P06 à P09** — Métadonnées modifiables dès le premier import, texte brut, titres facultatifs affichés « Sans titre ». URL publiques canoniques après contrôle, 404 uniforme si invisible. Pas de cache partagé. Indexation désactivée par défaut.
- **P10** — Lien à usage unique de 30 minutes. SMTP configurable et boîte locale isolée pour les essais. Lien le plus récent par opération.
- **P11 et P12** — Purge reprise par le worker. Isoler les candidats et réserver leur empreinte. Les URL de versions obsolètes cessent de fonctionner. Ne jamais rendre visible un dessin supprimé par une fin de travail tardive.
- **P13 et P14** — Refuser le lot trop grand avant envoi. Un groupe créé explicitement peut rester vide si tout échoue. Reprendre par fichier entier dans le même onglet avec identifiant stable. Conserver les refus et doublons dans le bilan.
- **P15 à P17** — Compter les attributions directes, fusionner explicitement, inclure la corbeille dans les modifications globales. « Sans tag » inclut l’héritage dans le calcul. Sélection de dessins uniquement, sans sélectionner implicitement une série entière.
- **P18 à P20** — Épingles en tête de galerie, ordre narratif par défaut dans la série. Départager par identifiant. Chronologie par réalisation, mois puis année. Navigation dans les dessins du contexte courant sans bouclage.
- **P21 et P22** — Retour depuis la vue publique via le navigateur. Préférences visiteur locales séparées de la gestion. Stockage des images incluant les dessins à la corbeille, précisé à l’écran.
- **P23 et P24** — Limiter les essais au Docker local isolé. Consigner ce qui reste à vérifier sur l’hôte et sur tablette physique avant toute ouverture.

## Règles d’autonomie pour une V1 simple

- Traiter le ticket courant et son scénario. Livrer un parcours utilisable à chaque étape et laisser les fonctionnalités des tickets suivants à ces tickets.
- Pour un détail réversible non spécifié, reprendre les conventions existantes et choisir la solution la plus simple à utiliser sur tablette. Consigner le choix dans le bilan du ticket.
- Reporter les options supplémentaires et les cas particuliers hors périmètre. Conserver les critères validés, les contrôles d’accès, la protection des originaux et les tests de reprise prévus.
- Si une ambiguïté restante change les droits, risque une perte irréversible ou impose un changement de périmètre, isoler la décision et poursuivre le travail indépendant.

## Mesures locales pour Q29 à Q32

Observation sur P05 au commit `08dcbd4`. Image construite avec `docker build -t portfolio-measure-p05 .`, exécution isolée avec `docker run --rm -i --network none --cpus=2`. Trois appels successifs à `generatePreviews` par fichier fictif (motifs avec ou sans grain), lecture et écriture des quatre WebP incluses. Le HEIC inclut le décodage par `heif-convert`. Durées en secondes hors fabrication des fichiers, transfert, base, file et rafraîchissement de l’écran.

| Fichier | Dimensions | Mo | Essais (s) |
|---|---|---:|---|
| PNG | 1 600 × 1 200 | 0,41 | 0,65 / 1,64 / 0,71 |
| JPEG | 4 000 × 3 000 | 5,63 | 2,52 / 2,81 / 2,97 |
| JPEG avec grain | 4 000 × 3 000 | 6,78 | 3,60 / 3,29 / 3,16 |
| PNG avec grain | 4 000 × 3 000 | 17,70 | 3,00 / 3,02 / 3,48 |
| TIFF | 6 000 × 4 000 | 9,52 | 3,02 / 4,34 / 4,08 |
| HEIC | 4 000 × 3 000 | 9,14 | 8,73 / 8,24 / 8,11 |

Ces mesures locales ne prédisent ni les délais du VPS ni ceux des fichiers proches des plafonds. Elles ne modifient pas les décisions d’architecture.
