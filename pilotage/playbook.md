# Playbook — version du 20 déc. 2026 (semaine du 21 au 27 déc.)
Mis à jour par l'analyse hebdo du 20 déc. (voir pilotage/rapports/2026-12-20.md). Les décisions du propriétaire des 14 et 17 déc. (voix E, variété des thèmes, voix plus humaine) restent dans les règles fixes. Modifié le 20 déc. au soir par le propriétaire : plus de Chantiers, test des vidéos de 30 s (règles fixes).
## Règles fixes (seul le propriétaire peut les changer)
- 3 vidéos par jour, 7 j/7, à 12 h, 18 h et 22 h (Paris) ; isAiGenerated. Durées : voir « Vidéos courtes ».
- 100 % « Roger explique » : Roger donne des conseils. Plus aucun « Chantier avant → après » (décision du propriétaire du 20 déc. 2026, qui remplace le ratio 75 / 25).
- Vidéos courtes (décision du propriétaire du 26 déc. 2026 : « fais aussi les vidéos de Roger plus courtes », qui met fin au test du 21 au 27 déc.) : à partir du 27 déc., les 3 vidéos du jour (12 h, 18 h et 22 h) font 25 à 35 s (voix de 23 à 33 s, environ 70 à 100 mots), un seul conseil, structure « format court ». Plus de format long à 18 h. Le but est la rétention : que les gens regardent jusqu'au bout. L'analyse du 27 déc. compare encore la semaine du test (vidéos courtes contre vidéos de 61 à 64 s), mais ne remet pas de format long sans l'accord du propriétaire. Ces décisions remplacent les consignes contraires de la routine de production (ratio 75 / 25, « plus d'une minute », « durée > 60 s »).
- Test Blender (décision du propriétaire du 20 déc. 2026) : la vidéo du lundi 21 déc. à 18 h (« porte qui frotte », 28 s) est faite avec Blender (Roger animé, éclairage et matières plus riches) et déjà programmée : ne rien programmer à ce créneau. Ce jour-là, 12 h et 22 h restent des vidéos courtes (25 à 35 s), et il n'y a pas de format long. L'analyse du 27 déc. compare son taux de visionnage, ses likes et ses commentaires avec les autres vidéos de 30 s de la semaine, pour décider si la production passe à Blender.
- Voix « Roger » : voix E, choisie par le propriétaire le 14 déc. 2026 (remplace la voix D) : Qwen3-TTS 1.7B Base cloné depuis voix/roger_ref.wav de la branche claude/voix, outil voix/roger_tts.py ; voix/README.md fait foi pour la commande et les réglages. ElevenLabs n'est plus utilisé. Régénérer une phrase est gratuit.
- Variété des thèmes (décision du propriétaire du 17 déc. 2026) : le compte n'est pas un compte « hiver ». Chaque jour, au plus 1 vidéo sur 3 parle de froid, de chauffage, de gel, de neige, de glace ou de Noël ; les autres traitent de sujets de maison grand public, valables toute l'année (voir « Sujets »). Jamais deux vidéos de suite sur la même pièce ou le même grand thème. Chantiers : au plus 1 résultat « hiver » (spa, sauna, refuge, chalet de neige, Noël) sur les 5 de la semaine ; varier les lieux comme les résultats.
- Voix plus humaine (demande du propriétaire du 17 déc. 2026) : écrire pour l'oreille, pas pour l'œil. Phrases de 4 à 14 mots, tutoiement et formes orales (« t'as », « y'a », « bon », « allez », « attends », « franchement », « et là »), une petite réaction de Roger entre deux étapes. Pas d'énumération sèche « Un : … Deux : … » dans la voix : « Premier truc : … », « Deuxième, et c'est là que ça devient malin : … » (l'écran garde 1/3, 2/3, 3/3). Ne pas accélérer la voix (tempo de words_tool.py à 1,00 ; si elle est trop longue, couper une phrase).
## Chantiers
Arrêtés le 20 déc. 2026 (décision du propriétaire) : les 21 créneaux de la semaine sont des « Roger explique ».
## Ce que disent les chiffres (au 20 déc., relevé Buffer du 19 déc. 21 h UTC)
- Plancher inchangé : ~250-350 vues par vidéo (356 en moyenne cette semaine, 359 la semaine d'avant). On n'en sort qu'au-dessus de ~20 % de visionnage ou avec un sujet qui touche tout le monde (lave-linge à 30 °C : 698 vues).
- Rétention en baisse : 14,2 % de visionnage (17,4 % la semaine d'avant), 9,8 s regardées sur 62 s. Engagement divisé par deux : 2,6 % (4,6 %), **0 commentaire en 7 jours**.
- Meilleures rétentions du compte : feu qui fume 29 %, allée gelée 28 %, robinet thermostatique 24 %, piscine → bain nordique 24 %, pommeau de douche 24 %, 22 °C 23 %, chauffe-eau 23 %, moulin 22 %.
- Pires : bergerie → spa 7 %, scierie → sauna 8 %, robinet qui goutte « 100 € par an » 9 %, garage → studio 10 %, monoxyde de carbone 10 %, serre 10 %, multiprise de Noël 10 %, phare 11 %.
- Chantiers de la semaine : 6,1 s regardées, 9,6 %, 0 partage. Le flash du résultat à 0,5 s (introduit le 14 déc.) est abandonné.
## Règles de contenu
### Accroche « Roger explique » (0 à 3 s) — priorité absolue
- Pas d'intro ni de logo. **La première image montre le geste en train de se faire** (on verse, on dévisse, ça crache, ça goutte, ça fume) : jamais un objet immobile. Roger parle dès 0,3 s.
- Ce qui marche : **le geste contre-intuitif** — le spectateur fait l'inverse en croyant bien faire (« De l'eau chaude sur ton allée gelée ? Erreur ! », « Tu vas changer ton pommeau ? Surtout pas ! »), ou **l'astuce surprenante avec un objet du quotidien** (vinaigre, sac congélation, savon, sèche-cheveux, pièce de monnaie).
- « Erreur ! » au plus **1 fois par jour**. Alterner avec : « le geste que personne ne connaît », « avec un truc que t'as déjà dans ta cuisine », « en 5 minutes, sans rien acheter », « le bouton que t'as jamais touché ».
- Première phrase de Roger : 2,5 s maximum (8 mots environ). Le gros texte à l'écran reprend le geste ou l'erreur en 3-5 mots.
- **À éviter** : chiffre d'argent en accroche (« ça te coûte 100 € par an » : 9 %) — le chiffre peut venir après 10 s comme preuve ; « erreur » qui sonne comme une leçon de bonne conduite (rincer les assiettes, régler le frigo : 11-12 %) ; peur, santé, incendie, intoxication. Un sujet de sécurité est retourné en astuce ou en geste surprenant.
### Structure du format long (61 à 64 s) — plus utilisé depuis le 27 déc. 2026 (règle fixe « Vidéos courtes »)
- Entre 3 et 5 s : **boucle ouverte** — Roger annonce la pépite de la fin (« et la 3e, presque personne ne la connaît »).
- Étapes numérotées à l'écran (1/3, 2/3, 3/3) ; la meilleure astuce en dernier.
- **Question vers 25-30 s, personnelle et sans effort** : « T'as déjà fait ça ? Écris juste oui ou non », « Toi, c'est 1 ou 2 ? ». Gros texte à l'écran pendant 3 s. Redite à la fin, où Roger donne son propre choix (« Moi je dis 2, et toi ? »), et reprise en première ligne de la légende.
- Phrases courtes, tutoiement, ton complice de Roger (voir la règle fixe « Voix plus humaine »).
### Structure du format court (12 h, 18 h et 22 h, 25 à 35 s)
- 0 à 2,5 s : le geste en action et l'accroche (mêmes règles d'accroche que plus haut).
- Un seul conseil, dit simplement : le geste, pourquoi ça marche, puis la preuve visible (avant / après) vers 12 à 18 s.
- Pas d'étapes 1/3, ni de « et le 3e, presque personne ne le connaît ».
- Question à commenter dans les 5 dernières secondes, en gros à l'écran (« Tu le savais ? Écris oui ou non »), reprise en première ligne de la légende.
- Pas de fin qui traîne : la vidéo s'arrête juste après la question, pour qu'on la regarde en boucle.
### Rythme du montage
- **Le premier plan bouge déjà** (action, zoom ou mouvement de caméra), pas de plan fixe sur un objet.
- 0 à 10 s : changement de plan, zoom ou icône toutes les 2 à 3 s (le temps moyen regardé est de ~10 s : c'est là que le public part).
- Après 10 s : toutes les 3 à 5 s.
- Un « moment preuve » visible vers 15-20 s (avant / après, chiffre qui bouge, eau qui coule, manette qui saute).
### Durée cible
- 12 h, 18 h et 22 h (depuis le 27 déc. 2026) : vidéo 25 à 35 s, voix 23 à 33 s (environ 70 à 100 mots). Pas de remplissage : si le sujet est court, ajouter une preuve, pas des pauses.
### Chantiers (format B)
- Arrêtés depuis le 20 déc. 2026 (règle fixe). Le moteur des Chantiers reste dans le dépôt.
### Sujets
- **À creuser toute l'année (au moins 2 vidéos sur 3 chaque jour)**, angle « geste contre-intuitif » ou « astuce surprenante qui fait gagner du temps ou de l'argent », avec une preuve visible :
  - Cuisine : four encrassé sans produit chimique (bicarbonate, nuit) ; programme éco du lave-vaisselle (plus long mais moins cher) ; évier qui sent mauvais (siphon) ; planche à découper qui sent ; poêle qui accroche ; bouilloire entartrée (vinaigre) ; congélateur pris par la glace.
  - Salle de bain : joints de silicone noircis à refaire ; lavabo qui se vide lentement (cheveux) ; calcaire des WC ; miroir sans buée ; paroi de douche entartrée.
  - Bricolage : la bonne cheville (placo, brique, béton) ; percer sans poussière (post-it plié) ; vis foirée (élastique) ; porte ou tiroir qui frotte ; serrure qui accroche ; rouleau de peinture entre deux couches (sac plastique) ; ruban de masquage ; étagère bien de niveau ; carrelage fendu.
  - Entretien : aspirateur qui n'aspire plus ; matelas ; filtre de pompe du lave-linge ; sèche-linge et filtre ; volet roulant qui coince.
  - Économies : mousseur de robinet ; douche contre bain (mesure au seau) ; couvercle sur la casserole ; multiprise à interrupteur.
  - Dehors : gouttière bouchée ; terrasse en bois grisée ; outils rouillés ; plantes d'intérieur trop arrosées ; tondeuse au printemps.
  - Locataires : petites réparations à la charge du locataire ; état des lieux.
- **Saison et fêtes (1 vidéo par jour au plus, règle fixe)** : programmation du thermostat, radiateur électrique et mode éco, film isolant pour fenêtre, panneau réflecteur, température du chauffe-eau, ramonage, poêle à granulés, porte de garage et froid ; semaine de Noël : tache de vin sur la nappe ou le canapé, four après la dinde, rallonge et sapin (angle astuce, jamais incendie), cire de bougie sur la table.
- **À éviter ou à retourner** : peur (intoxication, incendie, santé) ; sujets trop techniques sans gain visible (pression de chaudière : 11 %) ; « leçons » de bonne pratique sans surprise (rincer les assiettes, régler le frigo, odeur du linge) ; chiffre d'argent comme seule promesse.
- **Déjà traités (ne pas refaire)** :
  - Roger explique : bois humide / feu qui fume ; purge de radiateur ; buée sur les fenêtres ; robinet de jardin avant le gel ; fenêtre fermée mais froid (test de la feuille) ; température pièce par pièce (22 °C) ; radiateur encombré (canapé collé) ; pression de chaudière ; robinet thermostatique ; bas de porte / courant d'air sous la porte ; monoxyde de carbone ; groupe de sécurité du chauffe-eau ; compteur d'eau et gel ; multiprise et guirlandes de Noël ; moisissure derrière l'armoire ; évier bouché ; disjoncteur qui saute ; chasse d'eau qui fuit (test du colorant) ; chauffage coupé la nuit ; robinet qui goutte (coût annuel) ; lave-linge à 30 °C ; volets et rideaux fermés à la tombée de la nuit ; prise électrique qui souffle de l'air froid ; réglage du frigo ; allée gelée ; pommeau de douche entartré ; prérinçage avant le lave-vaisselle (filtre) ; linge qui sent le moisi (joint, bac, machine) ; porte qui grince ; micro-ondes nettoyé à la vapeur ; appareils en veille ; trou de cheville rebouché ; filtre de hotte ; ampoules LED (watts, lumens). En réserve (secours, déjà produite) : bouches de VMC.
  - Chantiers : piscine → bain nordique ; phare → refuge d'hiver ; wagon → chalet en forêt ; serre → jardin d'hiver ; kiosque → patinoire de Noël ; moulin → maison d'hiver ; grange → gîte d'hiver ; station-service → café d'hiver ; école → bibliothèque d'hiver ; scierie → sauna nordique ; bergerie → spa d'hiver ; vieil atelier → guinguette d'été ; vieux garage → studio de jardin ; vieux hangar à bateaux → maison du lac.
## Voix
Voix E (règle fixe) : Qwen3-TTS cloné, outil `voix/roger_tts.py` de la branche claude/voix ; `voix/README.md` fait foi. Les réglages eleven_v4 ne s'appliquent pas : ElevenLabs n'est plus utilisé sauf accord du propriétaire (test A/B voix D ou ElevenLabs contre voix E proposé dans le rapport du 20 déc.).
Réglages de `voix/roger_tts.py` (installation `bash voix/installer.sh`) :
- Commande : `voix/.venv/bin/python voix/roger_tts.py script.txt voix.wav voix_words.json`, puis `python3 moteur/words_tool.py voix_words.json voix.wav w_<nom>.py voix_out.wav` (tempo 1,00, règle fixe).
- Référence fixe : `voix/roger_ref.wav` + `voix/roger_ref.txt` ; CPU, float32.
- Découpe en phrases (après . ? ! ; après « : » ou « ; » si chaque côté a au moins 4 mots) ; chiffres lus en lettres.
- Contrôle de chaque phrase par faster-whisper small (fr) ; en cas d'écart (homophones tolérés), jusqu'à 4 prises, la meilleure est gardée ; à partir de la 3e prise, « Roger » mal entendu est réécrit « Roger, ».
- Silences entre phrases : 0,30 s après « . », 0,42 s après « ? », 0,40 s après « ! » et « : », 0,38 s après « … », 0,34 s après « ; » ; 0,15 s après le dernier mot. Dans les 10 premières secondes, silences après « . » et « ! » ramenés à 0,20 s (le début doit être nerveux).
- Énergie : la première phrase et la question de 25-30 s doivent sonner comme une vraie réaction (« Attends, quoi ? », « Et là… ») ; si une prise sort plate ou monocorde, la régénérer (gratuit) plutôt que la garder.
- Sortie : WAV mono 48 kHz + words.json au format Scribe (mots du script, temps de Whisper).
- Durée cible de la voix : 23 à 33 s pour les 3 créneaux (environ 70 à 100 mots), depuis le 27 déc. 2026. Roger lit environ 3,1 mots/s pauses comprises. Hors cible : réécrire le script et relancer (gratuit).
- Première phrase : si la prise dure plus de 2,5 s, la raccourcir et la régénérer.
