# Playbook « Claude et Léo » (TikTok @claudeetleo)

Règles de la routine quotidienne. Le propriétaire du compte les a validées ; la routine les applique sans poser de question.

## 1. Le compte

- Série « L'IA au travail » : Léo, jeune entrepreneur (pull violet), panique devant un vrai problème de site web ou de
  petite entreprise ; Claude, robot orange, calme, pince-sans-rire et bienveillant, lui fait régler le problème en
  deux ou trois gestes. Humour d'abord, astuce vraie et utile ensuite.
- Public : commerçants, artisans, indépendants et petites boutiques en ligne, en France. Vocabulaire simple, pas de
  jargon sans explication.
- Chaque vidéo : environ 30 s (28 à 32 s), un seul problème, une fin qui fait sourire. Format choisi par le
  propriétaire le 21 déc. 2026 (« Garder 30 s »), pour la rétention. Les vidéos de moins de 60 s ne comptent pas pour
  Creator Rewards.
- Le but de chaque épisode, d'après le propriétaire (20 déc. 2026) : la rétention, que ceux qui regardent restent
  jusqu'au bout. Une image forte dès la première seconde, quelque chose qui change à l'écran toutes les 2 à 3 s, une
  chute visuelle, une fin courte.

## 2. Calendrier et quotas

- Trois créneaux par jour, heure de Paris : 12 h 30, 18 h 30 et 22 h 00. Jamais deux vidéos claudeetleo à moins de
  3 h d'écart.
- Buffer, organisation « My organization » (6b11fb7567c82ad315d91267), forfait gratuit : 10 posts programmés au plus,
  tous canaux confondus. Le compte Roger (canal 6b13fd228541f09ecb54ed27, routine de 6 h, créneaux 12 h, 18 h, 22 h)
  passe d'abord : avant chaque programmation, garde la place de ses créneaux encore libres du jour même.
- Un créneau est pris s'il porte déjà un post claudeetleo programmé, ou s'il est le créneau d'origine d'un brouillon en
  attente (journal, section « Brouillons en attente », et journal de Roger, section « claudeetleo en attente »).
- Ne modifie, ne supprime et ne reprogramme jamais un post existant : seule la routine de Roger reprogramme les
  brouillons.

## 3. Choisir le sujet

1. D'abord le stock du journal (épisodes déjà écrits), dans l'ordre.
2. Ensuite un sujet neuf : un problème que vit vraiment un petit commerce (site, Google, mails, paiement, sécurité,
   réseaux, devis, factures, clients), avec une solution vérifiable en deux ou trois gestes. Jamais un sujet du journal, ni
   un sujet trop proche (même cause, même remède).
   Le propriétaire veut (21 déc. 2026) des sujets « cohérents, compréhensibles, précis », « un truc simple, qui règle
   un problème », rien de « tiré par les cheveux » : un seul problème que le spectateur reconnaît tout de suite, un gag
   qui montre exactement ce problème. Les astuces pour bien utiliser Claude sont bienvenues (limites et tokens, skills,
   projets…), à côté des problèmes de petit commerce.
3. Alterne les thèmes d'un créneau à l'autre : Panne, Sécurité, Être trouvé, Vendre, et de temps en temps une astuce
   Claude (Claude Code, Claude dans Chrome, projets, artefacts…). Une vidéo sur trois au moins en format Humour.
4. Idées à piocher (vérifie d'abord qu'elles ne sont pas dans le journal) : faux avis négatifs sur Google ; répondre
   à un avis furieux ; faux mail de la banque ou de l'hébergeur (hameçonnage) ; mot de passe « 123456 » et double
   authentification ; boîte mail piratée qui envoie du spam ; formulaire qui reçoit 200 spams par jour ; prix
   périmé affiché à cause du cache ; images trop lourdes ; logo flou (SVG) ; favicon absent ; mauvais titre dans
   Google (balise title) ; avis clients jamais demandés ; panier abandonné ; frais de port qui font fuir ; pas de
   moyen de paiement mobile ; litige bancaire (rétrofacturation) ; newsletter sans consentement ; fichier client
   dans un Excel partagé ; ordinateur volé sans sauvegarde ; WiFi du magasin ouvert ; QR code mort sur la vitrine ;
   horaires différents partout (site, Google, Facebook) ; devis illisible ; conditions générales copiées ailleurs ;
   photos prises sur Google Images (droits d'auteur) ; traduction automatique ratée ; site inaccessible aux
   malvoyants ; lien « mentions légales » mort ; agence qui garde les accès du site.
5. Vérifie chaque fait sur une source officielle ou de référence (CNIL, service-public.fr, entreprendre.service-public.fr,
   economie.gouv.fr, ANSSI, cybermalveillance.gouv.fr, Google Search Central, aide officielle de WordPress, Shopify,
   Stripe…). Pour Claude, uniquement ce que disent docs.claude.com, support.claude.com ou anthropic.com : n'invente
   jamais une fonction. Chiffres, lois et prix : seulement s'ils sont vérifiés, sinon dis-le sans chiffre.

## 4. Écrire l'épisode

Nouveau dossier `moteur/videos/epNN-slug/` (NN = numéro suivant, voir le journal et `moteur/videos/`), avec
`script.json` et `ecran.html`. Lis d'abord `moteur/README.md` (tous les champs), puis deux épisodes récents comme
modèles (ep20 à ep24).

- Structure (modèle : ep31 à ep33) : (1) accroche dès la première image, `hook` avec le problème en gros et le plan
  d'ouverture du décor sur la première réplique de Léo, qui panique au milieu du gag ; (2) bandeau « LE PROBLÈME » ;
  (3) Claude explique la cause en une phrase, avec le bandeau `{ "kicker": "COMMENTE “PROMPT”", "title": "LE GUIDE
  COMPLET" }` ; (4) deux gestes, bandeaux « 1/2 » et « 2/2 », chacun avec sa ligne sur la carte (`card`) ou l'écran
  du problème (`site`, jamais les deux en même temps) ; (5) « RÉSOLU », avec un changement visible du décor ; (6) une
  chute drôle et visuelle ; (7) la dernière réplique de Claude : « Commente “PROMPT” et je t'envoie le guide. » avec
  le bandeau « COMMENTE / “PROMPT” », et toujours ce `tts` : « Commente : “prompt”, et je t'envoie le guide. » (sans
  la pause après « commente », la voix de Claude dit « commande »).
- 9 à 11 répliques courtes, 85 à 100 mots en tout (une idée chacune, 12 mots au plus pour Léo). Un plan qui change
  toutes les 2 à 3 s. Léo : vif, familier, inquiet puis ravi. Claude : posé, précis, une pointe d'humour sec
  (`mood: "blase"`). Tutoiement. Français correct, ponctuation qui donne le rythme.
- `hook.kicker` = « ÉPISODE NN » ; `outro` = `{ "kicker": "L'IA AU TRAVAIL · ÉPISODE NN", "title": "…", "next": "" }` ;
  `minDuration` 25 ; `gap` 0,2 ; `musique` "comique" ; `theme` et `format` (Humour ou Technique) renseignés. Si la
  voix dépasse 32 s, raccourcis une réplique et refais seulement celle-là.
- Voix locale (gratuite) : les balises d'émotion entre crochets ne sont pas lues, l'intonation vient de la ponctuation.
  Mets un champ `tts` seulement pour écrire les nombres en lettres ou une prononciation difficile (« I.A. »), pas pour
  jouer une émotion. Garde le champ `voices` tel qu'il est dans les épisodes récents (il ne sert plus avec la voix
  locale, mais le moteur le lit).
- `ecran.html` : l'écran du problème (voir `moteur/videos/ep24-erreur-404/ecran.html`), gros caractères lisibles sur
  un téléphone, éléments qui apparaissent avec `data-step`.

## 5. Le décor

Chaque épisode a son image forte : un lieu et un gag visuel qui résument le problème (les portes en briques de la
404, Léo pompier qui arrose son ordinateur, les robots qui mangent les pages…).

- Crée un décor neuf pour chaque épisode : `moteur/scene/decors/<nom>.js`, sur le modèle d'un décor récent
  (chocolaterie, cafe, foodtruck) et avec les pièces de `_outils.js` ; une pièce, quelques objets, un à trois états
  (`decor`) pour le gag. Commentaire d'en-tête : lieu, épisode, états. Le propriétaire ne veut pas d'un ancien décor
  ressorti, même inutilisé depuis 7 jours (20 déc. 2026).
- Contrôle toujours des images avant le rendu complet (`--preview`, `--cadrage`) : Léo et Claude entiers et
  reconnaissables, rien d'important sous le titre en haut ni sous les boutons TikTok à droite et en bas.

## 6. Sons

Musique et bruitages sont fabriqués par le code (`scripts/sons.mjs`, `music.mjs`) : ambiance (`ambiance`), bruitages
(`sfx`) sur les gags, `badoumtss` sur la chute. Un bruitage nouveau s'ajoute dans `scripts/sons.mjs` (synthèse, jamais
un fichier téléchargé).

## 7. Publication

- Fichier final : copie « téléphone » (moins de 25 Mo), nommée `CEL_<AAAAMMJJ>_<slug>.mp4` dans `mp4/`.
- Buffer : canal 6b11fe1c8541f09ecb395058, `schedulingType` automatic, `mode` customScheduled, `dueAt` avec le décalage
  de Paris, vidéo = URL raw de la branche, `metadata.tiktok.isAiGenerated` = true. Créneau au moins 20 min dans le futur.
- Légende (modèle du compte) :

  ```
  <accroche courte, le problème vu par le client> <emoji>
  Commente PROMPT, je t'envoie le guide complet.

  <deux ou trois phrases : la cause, puis les gestes>. Abonne-toi pour la prochaine astuce Claude.

  <question simple qui appelle les commentaires>

  #<3 hashtags du sujet> #ia #claude
  ```

- Après la programmation : une ligne au tableau « Publiées ou programmées » du journal, et le guide du §8.

## 8. Le guide « PROMPT »

Ceux qui commentent PROMPT reçoivent du propriétaire le guide de l'épisode : écris-le dans
`pilotage/guides/<epNN-slug>.md` avant de programmer la vidéo. Contenu : le problème en deux phrases ; les trois
gestes (deux ou trois) détaillés pas à pas (menus, réglages exacts) ; un prompt prêt à copier-coller dans Claude, qui fait faire le
travail ou guide l'utilisateur, avec ce qu'il doit remplacer entre crochets ; les précautions ; les sources (liens).
Moins de 400 mots, tutoiement.

## 9. Secours

Si un épisode ne peut pas être fini à temps, programme à sa place une vidéo de `mp4/secours/` (et note-le). Quand les
créneaux du jour sont pleins et qu'il n'en reste aucune, fabrique un épisode de secours intemporel, sans le programmer.
