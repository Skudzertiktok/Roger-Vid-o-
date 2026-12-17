# Playbook — version du 13 déc. 2026 (semaine du 14 au 20 déc.)
Mis à jour par l'analyse hebdo du 13 déc. (voir pilotage/rapports/2026-12-13.md). Modifié le 17 déc. à la demande du propriétaire : variété des thèmes, voix E.
## Règles fixes (seul le propriétaire peut les changer)
- 3 vidéos par jour, 7 j/7, à 12 h, 18 h et 22 h (Paris) ; plus de 60 s ; isAiGenerated.
- 75 % « Roger explique », 25 % « Chantier avant → après ».
- Voix « Roger » : voix E, choisie par le propriétaire le 14 déc. 2026 (remplace la voix D) : Qwen3-TTS 1.7B Base cloné depuis voix/roger_ref.wav de la branche claude/voix, outil voix/roger_tts.py ; voix/README.md fait foi pour la commande et les réglages. ElevenLabs n'est plus utilisé. Régénérer une phrase est gratuit.
- Variété des thèmes (décision du propriétaire du 17 déc. 2026) : le compte n'est pas un compte « hiver ». Chaque jour, au plus 1 vidéo sur 3 parle de froid, de chauffage, de gel, de neige, de glace ou de Noël ; les autres traitent de sujets de maison grand public, valables toute l'année (voir « Sujets »). Jamais deux vidéos de suite sur la même pièce ou le même grand thème. Chantiers : au plus 1 résultat « hiver » (spa, sauna, refuge, chalet de neige, Noël) sur les 5 de la semaine ; varier les lieux comme les résultats.
- Voix plus humaine (demande du propriétaire du 17 déc. 2026) : écrire pour l'oreille, pas pour l'œil. Phrases de 4 à 14 mots, tutoiement et formes orales (« t'as », « y'a », « bon », « allez », « attends », « franchement », « et là »), une petite réaction de Roger entre deux étapes. Pas d'énumération sèche « Un : … Deux : … » dans la voix : « Premier truc : … », « Deuxième, et c'est là que ça devient malin : … » (l'écran garde 1/3, 2/3, 3/3). Ne pas accélérer la voix (tempo de words_tool.py à 1,00 ; si elle est trop longue, couper une phrase).
## Calendrier des Chantiers (semaine du 14 déc.)
lundi 14 à 18 h, mardi 15 à 12 h, jeudi 17 à 18 h, vendredi 18 à 12 h, dimanche 20 à 18 h.
Pas de Chantier à 22 h cette semaine (créneau qui retient le moins : 15 % de visionnage contre 18-20 %). Les 16 autres créneaux sont des « Roger explique ».
## Ce que disent les chiffres (au 13 déc.)
- Plancher actuel : ~200-250 vues par vidéo ; on n'en sort qu'au-dessus de ~20 % de taux de visionnage (temps moyen / durée). Moyenne de la semaine : 15 %, soit ~10 s regardées sur 62 s.
- Meilleures rétentions : feu qui fume 32 %, robinet thermostatique « Erreur ! » 28 %, piscine → bain nordique 26 %, chauffe-eau 25 %, 22 °C 25 %, moulin 24 %.
- Pires : monoxyde de carbone 10 %, multiprise de Noël 10 %, moisissure 10 %, serre 11 %, phare 12 %, grange / kiosque / chaudière 13 %.
- 1 commentaire en 7 jours : la question finale ne marche pas.
## Règles de contenu
### Accroche (0 à 3 s) — priorité absolue
- Pas d'intro ni de logo : la première image montre déjà le problème ou l'objet, et Roger parle dès 0,3 s.
- Format qui marche : **« l'erreur que tout le monde fait » ou idée reçue contredite** (« Ton radiateur sur 5 ? Erreur ! », « 22 °C dans ta chambre ? »), ou **problème du quotidien + gain concret** (« ça te coûte des centaines d'euros », « en 5 minutes », « sans plombier », « à 0 € »).
- Première phrase de Roger : 2,5 s maximum (8 mots environ). Le gros texte à l'écran reprend l'erreur ou le chiffre, pas une phrase entière.
- **À éviter** : accroche sur la peur, la santé, l'incendie ou l'intoxication (« mal de tête, nausées », « c'est comme ça que les sapins prennent feu »). Un sujet de sécurité est retourné en astuce ou en erreur (« le bouton que personne ne teste », « le réglage oublié »).
### Structure (3 à 62 s)
- Entre 3 et 5 s : **boucle ouverte** — Roger annonce la pépite de la fin (« et la 3e, presque personne ne la connaît »).
- Étapes numérotées à l'écran (1/3, 2/3, 3/3) ; la meilleure astuce en dernier.
- **Question à commenter vers 25-30 s**, sous forme de choix simple (« Toi, c'est 1 ou 2 ? écris-le »), redite en une phrase à la fin et reprise en première ligne de la légende.
- Phrases courtes, tutoiement, ton complice de Roger.
### Rythme du montage
- 0 à 10 s : changement de plan, zoom ou icône toutes les 2 à 3 s (c'est là que le public part).
- Après 10 s : toutes les 3 à 5 s.
- Un « moment preuve » visible vers 15-20 s (avant / après, chiffre qui bouge, eau qui coule, manette qui saute).
### Durée cible
- Vidéo 61 à 64 s (règle > 60 s) ; voix 58 à 63 s. Pas de remplissage : si le sujet est court, ajouter une astuce bonus, pas des pauses.
### Chantiers (format B)
- Choisir des transformations désirables « j'aimerais y vivre / y passer l'après-midi », et variées : cabane dans les arbres, maison de plage, roulotte ou péniche habitée, loft dans un atelier, studio de jardin, tiny house, guinguette au bord de l'eau, café de quartier, boutique de fleurs, piscine d'été, cinéma en plein air, potager sur le toit, salle de jeux. Au plus 1 résultat « hiver » par semaine (règle fixe). Moins de bâtiments « utilitaires » (grange, kiosque, phare, serre ont plafonné à 11-13 %).
- Flash de 0,5 s sur le résultat final avant l'« avant » qui s'écrase, puis le chantier ; durée du chantier et coût affichés tôt.
- Question à choix au milieu (« Tu dors dedans : oui ou non ? »).
### Sujets
- **À creuser toute l'année (au moins 2 vidéos sur 3 chaque jour)**, angle « erreur » ou « astuce qui fait gagner du temps ou de l'argent » :
  - Cuisine : four encrassé sans produit chimique ; filtre de hotte plein de graisse ; lave-vaisselle qui lave mal (filtre) ; programme éco du lave-vaisselle ; micro-ondes nettoyé en 5 min ; évier qui sent mauvais (siphon).
  - Salle de bain : pommeau de douche entartré ; joints de silicone noircis à refaire ; lavabo qui se vide lentement (cheveux) ; calcaire des WC.
  - Bricolage : la bonne cheville (placo, brique, béton) ; percer sans poussière ; reboucher un trou ; vis foirée ; porte qui grince ; porte ou tiroir qui frotte ; serrure qui accroche ; rouleau de peinture entre deux couches ; ruban de masquage ; étagère bien de niveau.
  - Entretien : lave-linge qui sent mauvais (joint, bac à lessive, filtre de pompe) ; aspirateur qui n'aspire plus ; matelas.
  - Économies : appareils en veille ; mousseur de robinet ; chasse d'eau ; ampoules LED (lumens, culot, teinte).
  - Dehors : gouttière bouchée ; terrasse en bois grisée ; outils rouillés ; plantes d'intérieur trop arrosées.
  - Locataires : trous dans les murs et état des lieux ; petites réparations à la charge du locataire.
- **Saison (1 vidéo par jour au plus)** : programmation du thermostat, radiateur électrique et mode éco, film isolant pour fenêtre, panneau réflecteur, température du chauffe-eau, sèche-linge et humidité, ramonage, poêle à granulés, porte de garage et froid.
- **À éviter ou à retourner** : sujets présentés par la peur (intoxication, incendie, santé) ; sujets trop techniques sans gain visible (pression de chaudière : 13 %).
- **Déjà traités (ne pas refaire)** :
  - Roger explique : bois humide / feu qui fume ; purge de radiateur ; buée sur les fenêtres ; robinet de jardin avant le gel ; fenêtre fermée mais froid (test de la feuille) ; température pièce par pièce (22 °C) ; radiateur encombré (canapé collé) ; pression de chaudière ; robinet thermostatique ; bas de porte / courant d'air sous la porte ; monoxyde de carbone ; groupe de sécurité du chauffe-eau ; compteur d'eau et gel ; multiprise et guirlandes de Noël ; moisissure derrière l'armoire ; évier bouché ; disjoncteur qui saute ; chasse d'eau qui fuit (test du colorant) ; chauffage coupé la nuit ; robinet qui goutte (coût annuel) ; lave-linge à 30 °C ; volets et rideaux fermés à la tombée de la nuit ; prise électrique qui souffle de l'air froid ; réglage du frigo ; allée gelée. En réserve (secours, déjà produite) : bouches de VMC.
  - Chantiers : piscine → bain nordique ; phare → refuge d'hiver ; wagon → chalet en forêt ; serre → jardin d'hiver ; kiosque → patinoire de Noël ; moulin → maison d'hiver ; grange → gîte d'hiver ; station-service → café d'hiver ; école → bibliothèque d'hiver ; scierie → sauna nordique ; bergerie → spa d'hiver.
## Voix
Voix D (règle fixe). Les réglages eleven_v4 ne s'appliquent pas : ElevenLabs n'est plus utilisé sauf accord du propriétaire (test A/B proposé dans le rapport du 13 déc.).
Réglages de `voix/roger_tts.py` (branche claude/voix ; installation `bash voix/installer.sh`) :
- Commande : `voix/.venv/bin/python voix/roger_tts.py script.txt voix.wav voix_words.json`, puis `python3 moteur/words_tool.py voix_words.json voix.wav w_<nom>.py voix_out.wav`.
- Référence fixe : `voix/roger_ref.wav` (12,9 s extraites de la voix D) + `voix/roger_ref.txt` ; CPU, float32.
- Découpe en phrases (après . ? ! ; après « : » ou « ; » si chaque côté a au moins 4 mots) ; chiffres lus en lettres.
- Contrôle de chaque phrase par faster-whisper small (fr) ; en cas d'écart (homophones tolérés), jusqu'à 4 prises, la meilleure est gardée ; à partir de la 3e prise, « Roger » mal entendu est réécrit « Roger, ».
- Silences entre phrases : 0,30 s après « . », 0,42 s après « ? », 0,40 s après « ! » et « : », 0,38 s après « … », 0,34 s après « ; » ; 0,15 s après le dernier mot. **Nouveau** : dans les 10 premières secondes, ramener les silences après « . » et « ! » à 0,20 s (le début doit être nerveux).
- Sortie : WAV mono 48 kHz + words.json au format Scribe (mots du script, temps de Whisper).
- Durée cible de la voix : 58 à 63 s. Roger lit environ 3 mots/s pauses comprises : viser 170 à 185 mots. Hors cible : réécrire le script et relancer (gratuit).
- Première phrase : si la prise dure plus de 2,5 s, la raccourcir et la régénérer.
