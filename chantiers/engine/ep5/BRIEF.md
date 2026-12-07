# Épisode 5 — brief commun à tous les agents

**Projet.** Chaîne TikTok « Les Chantiers de Roger », format vertical 1080×1920, 62,5 s, 30 images/s.
Principe : un lieu abandonné est rénové en accéléré, avec des bruitages ASMR très satisfaisants et une fin cosy.
Tout est fait par le code :
- 3D low-poly en flat shading avec Three.js r0.187, rendue image par image dans Chromium sans écran (SwiftShader) ;
- sons synthétisés en Python (numpy + scipy).

Aucun personnage : les outils et les pièces bougent tout seuls (outils qui flottent, objets qui volent et se posent, patins qui glissent seuls).

**Épisode 5 : « UN KIOSQUE ABANDONNÉ → PATINOIRE DE NOËL ».**
- **Avant.** Un kiosque à musique octogonal oublié dans un parc, sur une île flottante, un jour gris de fin d'automne :
  - fonte rouillée et vieille peinture verte écaillée ;
  - toit d'ardoises troué et moussu ;
  - girouette tordue, garde-corps cassé ;
  - devant lui, son vieux bassin à sec, plein de boue, de feuilles et de bric-à-brac.
- **Travaux.**
  1. On vide et on nettoie : la girouette tombe, on dépose la couverture, on sort la boue à la pelle, puis le bric-à-brac, puis un coup de jet haute pression.
  2. On restaure le kiosque : sablage, ardoises neuves en écailles, peinture vert bouteille, feuilles d'or, girouette neuve.
  3. On fait la patinoire : bâche, eau, gel, puis la surfaceuse qui laisse une glace miroir.
  4. On décore pour Noël : plancher, sapin, réverbères, guirlandes, banc et patins.
- **Fin.** Nuit de neige, tout s'allume. Une paire de patins glisse toute seule sur la glace et finit par une pirouette.

C'est l'épisode 5 d'une série : wagon → chalet, piscine → bain nordique, phare → refuge d'hiver, serre → jardin d'hiver.
Soigne ce qui est PROPRE à cet épisode : la FONTE et l'OR, les ÉCAILLES d'ardoise, l'EAU qui gèle, la GLACE miroir, les PATINS.
Les sons sont des bruitages, jamais une musique : les notes accordées varient au hasard dans une gamme, sans mélodie.

**DATE LIMITE STRICTE : 15:10 UTC** (vérifie avec `date -u`).
- À 14:40 UTC, ton module doit être complet, sans erreur, et tous ses beats doivent être visibles.
- Ensuite seulement, peaufine.
- À 15:10 UTC, arrête-toi et rends ton rapport, même s'il reste des détails.
- Le rendu final de l'épisode part juste après : un module en retard bloque toute la vidéo.

Repères visuels :
- épisode 2 (même moteur, même style), une planche de 38 images : `/tmp/claude-0/s/757257815735/scratchpad/chantier/ep2_int/sheet.jpg` ;
- cadrages de l'épisode 5 sur maquette grise du kiosque et de la patinoire FINIS (28 instants, de 0 à 62.4 s) : `/tmp/claude-0/s/757257815735/scratchpad/chantier/wk5_base/sheet.jpg` ;
- 12 cadrages corrigés depuis : `/tmp/claude-0/s/757257815735/scratchpad/chantier/wk5_base/sheet2.jpg`.
  - Depuis, les plans de 11 à 13.6 s et de 17.4 à 21.6 s ont encore reculé.
  - La référence, c'est `SHOTS` dans `scene5.js`.

## Fichiers (dossier `/tmp/claude-0/s/757257815735/scratchpad/chantier`)

| fichier | rôle | droits |
|---|---|---|
| `core.js` | outils, rendu, `anim()`, ciel, `pine()`, `island()`, caméra | **lecture seule** |
| `ep5/layout.js` | CONTRAT : kiosque (`K`, `KIOSK`, `COLS`, `RAIL_BAYS`, `STEPS`, `roofPoint()`, `roofNormal()`), bassin (`RINK`, `rinkOutline()`, `inRink()`, `rinkLoop()`, `rinkShapeGeo()`), repères, horaires `T`, palette `COL`, registre `SH`, aides | **lecture seule** |
| `scene5.js` | intégrateur : île, pelouse (automne → verte à 11 → neige), rochers, touffes, sapins, socle octogonal en pierre, marches, dalle de ciment, margelle et fond du bassin, ciel, caméra (`SHOTS`), compteur, chargement des modules | **lecture seule** |
| `ep5/m1_ruine.js` … `ep5/m5_nuit.js` | un module par acte | **tu ne modifies que le tien** |
| `sfx5.py` | sons de l'épisode 5 | agent son uniquement |

- Ne touche jamais à `scene.js` … `scene4.js`, `ep2/`, `ep3/`, `ep4/`, `sfx.py` … `sfx4.py`, `index.html` ni `render.mjs`.
- D'autres agents travaillent en ce moment sur l'épisode 4 (`ep4/`, `scene4.js`, `sfx4.py`) : ignore-les.
- `ep5/m0_blockout.js` est la maquette grise de contrôle. Elle n'est jamais chargée par défaut : ne t'en sers pas.

**Le contrat prime.** Si une coordonnée de ce brief diffère de `ep5/layout.js` ou de `scene5.js`, suis le code.

## Interface d'un module

```js
export function build() { setSeed(N); /* construit tout, une seule fois, et déclare les sons avec ev() */ }
export function update(t) { /* PURE fonction de t : place, montre, cache, colore */ }
export function link() { /* optionnel : appelé après tous les build(), pour lire SH */ }
```

À chaque image, `scene5.js` :
1. règle le ciel, le soleil, la pelouse et les touffes ;
2. appelle `update(t)` de chaque module (dans l'ordre m1 → m5) ;
3. appelle `updItems(t)` (registre `anim()`) ;
4. place la caméra.

## Règles impératives

1. **Déterminisme.** Les 4 onglets du navigateur rendent les images dans le désordre.
   - `update(t)` ne garde aucun état d'une image à l'autre : pas d'intégration image par image, uniquement des formules fermées en t.
   - Le hasard vient uniquement de `R()` au build (après `setSeed(N)` en tête de `build()`) ou de `hr(i,j,k)` dans `update(t)`.
   - Jamais de `Math.random`, `Date` ni `performance.now`.
2. **`anim()`** réinitialise position, rotation et échelle de l'objet à chaque image, avant d'appliquer son effet.
   - Un objet est piloté soit par `anim()`, soit par ton `update(t)`, jamais par les deux.
   - `updItems` cache un objet avant son temps `in`. Un objet présent dès le départ puis animé utilise `kind: "custom"` avec `in: 0`, ou il est piloté directement dans `update(t)`.
   - Si tu poses un objet par quaternion, fais-le AVANT d'appeler `anim()`.
3. **Sons.** Appelle `ev(t, nom, champs)` au build uniquement, avec les noms de ton module (tableau plus bas).
   - Champs possibles : `v` (gain, 1 par défaut), `d` (durée en s d'un son continu), `f` (hauteur en Hz d'un coup accordé), `n` (nombre).
   - Si un nom te manque vraiment, invente-le et décris sa synthèse dans ton rapport.
4. **Performance (SwiftShader).** Le budget est d'environ 1 s par image pour toute la scène.
   - Particules en `InstancedMesh` (aides `instanced()` et `dummy` de core). Mets à jour les matrices seulement pendant tes fenêtres actives ; sinon fige-les ou mets `count = 0`.
   - Budget de `PointLight` : m5 = 4 ; tous les autres = 0. Crée-les au build à intensité 0 avec `pointLight()` de layout, jamais avec `castShadow`.
   - Pas d'ombres portées pour les petits objets ni les particules (`castShadow = false`).
   - Les matériaux à plans de coupe (`clippingPlanes`) se créent au build, jamais en cours de rendu.
   - Ne crée jamais de géométrie ni de matériau dans `update(t)`.
5. **Style.** Low-poly en flat shading : utilise `M()` de core (MeshStandardMaterial) et des formes simples avec un peu de `jit()`.
   - Couleurs de la palette `COL`.
   - Ordre des transparents (`renderOrder`) : 1 eau et glace, 2 embruns / vapeur / poussière / sable, 3 neige.
   - Évite le z-fighting : toute couche posée sur une autre en est décalée d'au moins .004 (ou utilise `polygonOffset`).
6. **Caméra.** Elle appartient à l'intégrateur : lis `SHOTS` dans `scene5.js` pour savoir ce qui est cadré pendant ta fenêtre.
   - Ce qui est filmé : surtout l'avant du kiosque (θ de -45° à +90° autour de K, entrée à θ = 0) et le bassin devant lui. L'arrière du kiosque (θ autour de 180°) est presque toujours caché : traite-le en lot, vite et sans détail.
   - L'image est décalée vers le bas (`setViewOffset`) : la cible de la caméra apparaît à environ 61 % de la hauteur.
   - Le titre et la pastille « JOUR n » couvrent environ les 25 % du haut.
   - Chaque action doit se voir et se comprendre en taille téléphone dans le plan qui la couvre. Sinon, déplace ou retarde ton objet dans ta fenêtre, et propose un réglage de caméra dans ton rapport.
7. **Objets présents dès le départ.** Ceux de ton module (état « avant », ruine) doivent être réussis dès l'image 0 : c'est l'accroche.
8. **Horaires.** Les instants de `T` (layout) sont FIXES : la caméra, la voix off et le son en dépendent. Tu peux placer librement tout le reste à l'intérieur de ta fenêtre.

## Répartition et registre `SH`

Déjà fourni par `scene5.js` :
- `SH.lawnMat` (pelouse : automne → verte entre 10.6 et 11.8 → neige 45.5 → 49), `SH.tuftMat`, `SH.tufts` (groupes) ;
- `SH.rimRocks` : tableau `{x, y, z, r, mesh}`, où `y` est le dessus ;
- `SH.pines` (groupes ; `userData.cones` = les 3 cônes ; constantes dans `PINE_CONES`) ;
- `SH.plinthMat` (socle et marches) et `SH.curbMat` (margelle) : couleur sale `COL.stoneDirty`. **m1** les nettoie au jet vers `COL.stone` / `COL.curb`.
- `SH.basinMat` : fond du bassin, couleur boue `COL.mud`. **m1** le passe à un ciment clair (0x9c968a) quand la boue est partie.
- `SH.deckMat` (dalle de ciment du kiosque), `SH.jointMat`, `SH.steps`, `SH.curb`, `SH.basinFloor` ;
- `SH.SHOTS`.

| module | fenêtre | contenu |
|---|---|---|
| **m1_ruine** | 0 → 11 | Vieille couverture du toit (ardoises grises trouées, mousse), vieille girouette tordue, boue + feuilles + bric-à-brac dans le bassin, mauvaises herbes, benne. Tous les beats de 0 à 11 : girouette, dépose de la couverture, pelle et brouette, bric-à-brac, haute pression. |
| **m2_kiosque** | 11 → 23 | Toute la fonte (8 colonnes avec base et chapiteau, consoles ajourées sous la ceinture, ceinture, garde-corps en 7 travées) en trois peaux : vieille (rouille + vert écaillé, dès 0, avec 2 travées de garde-corps cassées), sablée, vert bouteille + or. La charpente du toit (8 arêtiers + voliges, visible dès 0 à travers les trous). Les écailles d'ardoise neuves. L'épi et la girouette neuve. |
| **m3_glace** | 23 → 35 | Bâche, tuyau, eau qui monte, givre qui gagne, glace, surfaceuse (HÉROS), glace miroir, éclat. |
| **m4_noel** | 35 → 45 | Plancher en bois, sapin décoré, 4 réverbères, guirlandes (éteintes), banc + plaid + patins + thermos et tasses, couronne, panneau « PATINOIRE ». |
| **m5_nuit** | 45 → 62.5 | Neige qui tombe et qui tient. Allumage (4 PointLight). Les patins glissent seuls et gravent la glace, puis font la pirouette finale. |
| **son (sfx5.py)** | tout | Copie `sfx4.py` s'il existe et marche, sinon `sfx3.py`, en `sfx5.py` ; ajoute les nouveaux noms. Ambiances `META.amb` : `vent`, `corbeaux`, `oiseaux`, `cloches`. |

Clés `SH` que chaque module DOIT déposer au build, pour que les autres puissent les lire :
- **m2** :
  - `SH.ironMat` : vert bouteille final ;
  - `SH.goldMat` ;
  - `SH.roofTiles` (InstancedMesh des écailles) ;
  - `SH.vane` (groupe de la girouette neuve, en pose finale après 22.8) ;
  - `SH.beam` (mesh de la ceinture) : m4 y accroche des guirlandes.
- **m3** :
  - `SH.iceMat` : glace finale, miroir ;
  - `SH.ice` (mesh) ;
  - `SH.scratchY` = `RINK.ice` + .002 : hauteur où m5 grave les traces des patins.
- **m4** :
  - `SH.bulbMats` (tableau, toutes les ampoules des guirlandes, dans l'ordre d'allumage voulu) ;
  - `SH.lampMats` (4 lanternes des réverbères) ;
  - `SH.treeLightMats` (ampoules du sapin) ;
  - `SH.starMat` ;
  - tous ces matériaux sont à émissif 0 au build, et m4 n'y touche plus ensuite ;
  - `SH.skates` (groupe de la paire de patins, posée sur le banc) : m5 la prend en main à partir de 52.0.
- **m5** pilote à chaque image l'`emissiveIntensity` de tous ces matériaux. Personne d'autre ne les modifie en `update`.

## Storyboard détaillé (les instants entre parenthèses sont dans `T`)

Caméra : voir `SHOTS` ; `orbit(θ°, rayon, y, cible)` tourne autour de l'origine, `korbit(θ°, rayon, y, cible)` autour du kiosque K.
Le kiosque est derrière (centre K = (0, -2.4)), le bassin devant (centre (0, 2.55)), le sapin de Noël à droite du kiosque.

### m1_ruine (0 → 11) — plans S1 (0 → 3.4), S2 (3.4 → 7.6), S3 (7.6 → 11)

**Image 0, l'accroche** : tout l'« avant » doit être beau et lisible dès l'image 0.
- **Toit** : vieille couverture d'ardoises grises (facettes un peu cabossées, ardoises en relief) avec 3 ou 4 trous qui montrent la charpente de m2, des plaques de mousse et quelques ardoises de travers.
- **Girouette** : vieille girouette rouillée et penchée au sommet, présente dès 0.
- **Bassin à sec** : couche de boue craquelée (plaques), feuilles mortes (InstancedMesh, environ 150), flaques sombres, et du bric-à-brac :
  - un vieux vélo rouillé couché ;
  - 2 pneus ;
  - des canettes ;
  - un cageot ;
  - un vieux banc cassé.
- **Mauvaises herbes** autour du socle et entre les marches.
- **Benne** bleue `SKIP` à gauche, vide.

**Beats**
- **0.35 → 0.95 : accroche.** La vieille girouette penche, se détache, glisse sur une facette avant du toit, saute de l'égout et frappe le fond du bassin en `HOOK_HIT` (0.95).
  - Gerbe de boue et de feuilles ; une secousse de caméra est déjà prévue.
  - Elle reste là jusqu'au bric-à-brac.
  - Sons : `girouette_tombe` (0.35, grincement puis décrochage), `glisse_toit` (0.55, d .35), `clang` (0.95 : gros choc de fer dans la boue, coup HÉROS de l'accroche).
- **1.4 → 3.4 : dépose de la couverture.** La vieille couverture part en cascade, facette par facette, en commençant par les facettes filmées.
  - Les ardoises glissent par rangées, tombent du bord et éclatent au sol, puis disparaissent.
  - Il reste la charpente de m2 (arêtiers et voliges).
  - Sons : `ardoises` {d} (cascade d'ardoises qui glissent et cliquettent), `ardoise_casse` (quelques chocs).
- **3.5 → 6.0 : boue.** Une pelle plonge dans la boue, en ressort chargée et vide sa pelletée dans une brouette au bord du bassin. Il y a 6 pelletées, une par endroit.
  - À chaque pelletée, une plaque de boue disparaît. Les feuilles partent avec.
  - À 6.0 le fond est propre : `SH.basinMat` passe à 0x9c968a.
  - Sons : `pelle` (pelle qui racle et s'enfonce : « shhk »), `boue` (succion épaisse : « splorch »), `brouette` (pelletée qui tombe dans la brouette).
- **6.0 → 7.5 : bric-à-brac.** Le bric-à-brac s'envole en arc dans la benne, un objet à la fois : vélo, pneus, canettes, cageot, vieux banc, puis la vieille girouette.
  - Sons : `velo` (cliquetis de ferraille et sonnette fatiguée), `pneu` (rebond mou), `canettes`, `bois`, `benne`.
- **7.6 → 10.4 : jet haute pression.** Une lance flotte et nettoie en bandes nettes et satisfaisantes :
  - les marches et la face avant du socle (plan S3A) ;
  - puis la margelle avant du bassin (S3B).
  - **Rendu** : bande propre et nette derrière le jet, avec brume d'eau et gouttelettes. La saleté est un calque sale qui disparaît derrière le jet (plan de coupe ou bandes) ; `SH.plinthMat` et `SH.curbMat` passent au propre à la fin, globalement, pour les faces cachées.
  - Les mauvaises herbes disparaissent au passage du jet.
  - Sons : `karcher` {d} (jet d'eau puissant : souffle aigu + impact), `goutte`.
- **10.6 : départ.** La benne et la brouette glissent jusqu'au bord de l'île et tombent dans le vide (`benne_part`).
- **À 11.0** : il ne reste rien de m1. On voit le kiosque nu (fonte rouillée de m2, charpente sans couverture), un socle propre et un bassin propre et vide.

### m2_kiosque (11 → 23) — plans S4 (11 → 13.6), S5 (13.6 → 17.4), S6 (17.4 → 21.6), S7 (21.6 → 23)

**La fonte.** Construis la fonte en trois peaux :
- **vieille** : présente dès 0 ; rouille `COL.rust` et vieux vert `COL.oldGreen` qui s'écaille ; 2 travées de garde-corps cassées ou de travers ;
- **sablée** : métal nu `COL.bare`, metalness .5 ;
- **vert bouteille** `COL.bottle` + or `COL.gold` (metalness .8, roughness .3) sur les chapiteaux, les bases et les volutes des consoles.

La charpente du toit (8 arêtiers depuis l'égout jusqu'au sommet + voliges en anneaux) est présente dès 0, sous la vieille couverture de m1.
- Garde-corps : barreaux ou panneaux ajourés (volutes simples), main courante.
- Les 2 travées cassées sont remplacées par des neuves vers 12.8, qui s'enclenchent (`clac`).

**Beats**
- **11.0 → 13.6 : sablage.** Une buse de sableuse balaie les colonnes de l'avant (0, 7, 1) puis le garde-corps : un jet de sable (particules) et un nuage de poussière.
  - La peau nue pousse derrière le jet, de haut en bas.
  - Les colonnes et travées cachées sont traitées en lot.
  - Sons : `sablage` {d} (souffle granuleux puissant + grêle de sable sur le métal), `poussiere`.
- **13.6 → 17.4 : écailles d'ardoise.** Elles se posent rang par rang, de l'égout vers le sommet, en tournant autour du toit (la caméra S5 tourne aussi).
  - Écailles arrondies en InstancedMesh, couleurs `COL.slate` et `COL.slate2` variées, rangs qui se chevauchent.
  - Chaque écaille arrive d'au-dessus, avec un petit basculement, et claque. Il y a des centaines d'écailles : groupe les sons par rangée.
  - Bandes de zinc `COL.zinc` sur les 8 arêtiers à la fin (17.0 → 17.4).
  - Sons : `ardoise_pose` {n} (rafale de clacs secs par rangée), `zinc` (pose des bandes).
- **17.4 → 19.6 : peinture coulée.** Pour chaque colonne de l'avant, à tour de rôle : un pot penché verse du vert bouteille brillant sur le chapiteau.
  - La peinture coule et recouvre la colonne de haut en bas : la peau verte descend, avec un bourrelet brillant au front, des gouttes et une petite flaque à la base qui se résorbe.
  - Les colonnes cachées et le garde-corps passent en vert en lot.
  - Sons : `coulee` {d} (peinture épaisse qui coule : « glouglou » gras), `goutte`.
- **19.6 → 21.6 : feuille d'or.** Un pinceau tamponne de la feuille d'or sur les chapiteaux et les volutes des consoles de l'avant : l'or apparaît par tampons, avec des éclats brillants.
  - Sons : `dorure` (froissement doux et scintillement), `brillance`.
- **21.6 → 22.8 : épi et girouette.** Un épi doré se pose au sommet (`epi`). Puis la girouette neuve se pose : silhouette d'une patineuse en fonte dorée, sur une flèche.
  - Elle tourne d'un tour et demi et s'arrête face à la caméra (`girouette` : tintement + rotation qui grince doucement).

### m3_glace (23 → 35) — plans S8 (23 → 30, vue plongeante sur le bassin) et S9 (30 → 35)

- **23.0 → 24.2 : bâche.** Une bâche blanche `COL.liner` se déroule dans le bassin, de l'arrière vers l'avant. Elle épouse le fond et remonte un peu contre la margelle.
  - Sons : `bache` (claquement de bâche et frottement).
- **24.2 → 27.4 : eau.** Un tuyau d'arrosage arrive sur la margelle et verse l'eau, avec une colonne d'eau et des éclaboussures.
  - La surface monte de `RINK.floor` à `RINK.ice` : transparente, bleue `COL.water`, avec des ronds de vagues qui partent du point de chute.
  - Sons : `remplissage` {d} (eau qui coule, gargouillis qui monte en hauteur à mesure que le bassin se remplit).
- **27.4 → 30.0 : gel.** Le givre gagne depuis la margelle vers le centre : fougères de givre blanches en fractale simple, et front de gel qui avance.
  - L'eau devient glace blanc-bleu, un peu rugueuse et mate.
  - Sons : `gel` {d} (craquements cristallins, petits « piou » de glace qui se tend), `craque_glace` (quelques gros craquements).
- **30.0 → 34.2 : HÉROS, la surfaceuse.** Une petite surfaceuse (machine trapue rouge `COL.machine` et blanche, design original, sans marque) fait 2 tours de piste sur `rinkLoop(u)`. Derrière elle, une bande mouillée devient une glace miroir brillante (`SH.iceMat` : roughness .05, metalness .3, reflets).
  - La frontière nette mat → miroir doit être TRÈS lisible depuis la caméra S9.
  - Un tout petit filet de vapeur ou de bruine sort de l'arrière.
  - Sons : `surfaceuse` {d} (moteur électrique feutré, raclage de lame et chuintement d'eau ; c'est le son le plus satisfaisant de la vidéo).
- **34.2** : la surfaceuse sort du bassin et s'éloigne hors champ.
- **34.6** : un éclat de brillance traverse toute la glace (`brillance`).

### m4_noel (35 → 45) — plans S10 (35 → 41 : le kiosque, puis le sapin et un réverbère) et S11 (41 → 47 : vue large)

- **35.0 → 36.6 : plancher.** Le plancher en bois se pose sur le socle, lame par lame, en éventail autour du centre ou en rangées. Couleur `COL.wood` chaleureuse, dessus à y = `KIOSK.floor`.
  - Sons : `planche` {f} (claquements de bois, hauteurs variées).
- **36.6 → 38.6 : sapin.** Le grand sapin `TREE` pousse (3 ou 4 cônes), puis les boules rouges et or apparaissent en rafale, puis l'étoile au sommet.
  - Ampoules du sapin, éteintes.
  - Sons : `sapin` (froissement d'aiguilles), `boule` {f}, `etoile`.
- **38.6 → 40.6 : réverbères.** Les 4 réverbères `LAMPS` sortent du sol l'un après l'autre : fonte vert bouteille, lanterne vitrée à 4 faces en haut à `LAMP_Y`, éteinte.
  - Sons : `reverbere` (fonte qui se plante, sourd et métallique).
- **40.6 → 43.0 : guirlandes.** Toutes les ampoules sont posées éteintes, en chenille rapide :
  - festons d'ampoules qui partent de la ceinture du kiosque vers chaque réverbère (chaînettes, `SH.beam`) ;
  - un tour d'ampoules sous l'égout du toit ;
  - des guirlandes de sapin vert avec nœuds rouges en spirale sur les 8 colonnes.
  - Sons : `guirlande_pose` {n}.
- **43.0 → 45.0 : accessoires.**
  - Banc en bois `BENCH` avec un plaid à carreaux rouges, et une paire de patins blancs à lames argent posée dessus (`SH.skates`) ;
  - un thermos et 2 tasses fumantes (vapeur légère) ;
  - une couronne avec un nœud rouge sur le kiosque, face avant ;
  - un panneau en bois `SIGN` en forme de flèche, avec « PATINOIRE » écrit (CanvasTexture, lettres blanches).
  - Sons : `banc`, `plaid` (étoffe qui se pose), `patins` (cliquetis de lames), `tasse` {f}, `couronne` (grelot), `panneau`.

### m5_nuit (45 → 62.5) — plans S12 (47 → 56 : poussée lente vers la patinoire) et S13 (56 → 62.5 : recul vers le cadre de boucle)

- **Neige.**
  - Flocons (InstancedMesh, renderOrder 3, sans ombre) : 0 → 120 entre 45 et 47, 260 à 50, 420 à 54. Chute lente avec dérive.
  - Elle tient (45.5 → 49), en petits chapeaux blancs qui poussent :
    - bord de l'égout et facettes du toit (couche qui blanchit, `SH.roofTiles`) ;
    - ceinture, margelle, socle, marches, banc ;
    - réverbères (chapeaux sur les lanternes), sapins (`SH.pines`), grand sapin, rochers ;
    - PAS sur la glace : elle reste miroir.
  - 46.0 : `neige` (le monde devient feutré ; une seule fois).
- **50.4 : allumage.**
  - `interrupteur`. Les réverbères s'allument l'un après l'autre (`reverbere_allume` {f} ×4), puis les guirlandes en chenillard du kiosque vers les réverbères (`guirlande_allume` {d}, quelques `ampoule` {f}), puis le sapin et son étoile (`etoile`).
  - Lumière chaude dans le kiosque et halos sur la glace : 4 PointLight au plus (par exemple kiosque, sapin, 2 réverbères avant).
  - Les lumières se reflètent sur la glace : taches lumineuses (sprites additifs posés à plat, très légèrement sous `RINK.ice`) en plus du spéculaire.
  - `bourdon` : ronronnement électrique discret jusqu'à la fin.
  - 51.6 : des cloches lointaines sont déjà dans l'ambiance (`META.amb.cloches`).
- **52.0 → 58.2 : les patins.** La paire de patins (`SH.skates`) quitte le banc, saute sur la glace et glisse seule.
  - Elle fait de grandes courbes sur `rinkLoop` (avec variations), légèrement penchée dans les virages, les deux patins en alternance comme un vrai patineur invisible.
  - Elle grave des traces blanches fines et persistantes (segments à `SH.scratchY`).
  - À 57.4 : pirouette sur place (`toupie` : 3 tours), gerbe de glace pilée (particules). Puis glissade d'arrêt (`arret`) à 58.2.
  - Sons : `patin` {d} (lame qui chuinte, rythmée par les poussées : « shhk… shhk… »), `toupie`, `gerbe`, `arret`.
- **56 → 62.5 : recul.** La caméra recule vers le cadre de boucle. Tout reste allumé et la neige continue.
  - Aucun fondu : la boucle TikTok repasse à l'image 0 (journée grise).

## Tester

```bash
cd /tmp/claude-0/s/757257815735/scratchpad/chantier
rm -rf wk5_m1/preview
SCENE=scene5.js MODS=m1 OUT=wk5_m1 node render.mjs preview 0,0.6,1,2,3,4.5,6.5,8.5,10,10.9
python3 sheet.py wk5_m1/preview wk5_m1/sheet.jpg 5      # planche contact, à regarder avec l'outil Read
```

- `MODS=m1` charge seulement ton module avec le décor commun. Tu peux en charger plusieurs (`MODS=m1,m2`) si tu dépends d'un autre et qu'il fonctionne déjà.
- Les autres agents écrivent leurs modules EN MÊME TEMPS que toi : un module voisin peut être un stub ou cassé. Teste surtout le tien seul.
  - Pour voir le kiosque fini, charge aussi `m0` (`MODS=m0,m4`). C'est la maquette grise : elle montre aussi une glace, un sapin, des réverbères et un banc, ignore-les.
- Utilise ton propre dossier `OUT=wk5_<module>`.
- Les erreurs de la page s'affichent avec `[page]` ou `[page error]` : il en faut zéro.
- Une image prend 1 à 3 s, car la machine (4 cœurs) est partagée entre une douzaine d'agents. Rends peu d'images à la fois (8 à 12), regarde-les et itère jusqu'à ce que ce soit beau, lisible et sans défaut (scintillement, objet qui flotte ou traverse, trou, pièce mal alignée).

## Noms de sons autorisés

Champs entre accolades = paramètres utiles. Un nom sans précision est un coup court.

**m1** :
- `girouette_tombe` ;
- `glisse_toit` {d} ;
- `clang` (coup HÉROS de l'accroche : fer lourd qui frappe, avec résonance et un « splotch » de boue) ;
- `ardoises` {d} ;
- `ardoise_casse` ;
- `pelle` ;
- `boue` ;
- `brouette` ;
- `velo` ;
- `pneu` ;
- `canettes` ;
- `bois` ;
- `benne` ;
- `karcher` {d} ;
- `goutte` ;
- `benne_part` ;
- `toc`.

**m2** :
- `sablage` {d} ;
- `poussiere` ;
- `clac` ;
- `ardoise_pose` {n} ;
- `zinc` ;
- `coulee` {d} ;
- `goutte` ;
- `dorure` ;
- `brillance` ;
- `epi` ;
- `girouette`.

**m3** :
- `bache` ;
- `tuyau` (tuyau qui se pose et robinet qui s'ouvre) ;
- `remplissage` {d} ;
- `gel` {d} ;
- `craque_glace` ;
- `surfaceuse` {d} (coup HÉROS de la satisfaction) ;
- `brillance`.

**m4** :
- `planche` {f} ;
- `sapin` ;
- `boule` {f} ;
- `etoile` ;
- `reverbere` ;
- `guirlande_pose` {n} ;
- `banc` ;
- `plaid` ;
- `patins` ;
- `tasse` {f} ;
- `couronne` ;
- `panneau`.

**m5** :
- `neige` (une seule fois) ;
- `interrupteur` ;
- `reverbere_allume` {f} ;
- `guirlande_allume` {d} ;
- `ampoule` {f} ;
- `etoile` ;
- `bourdon` ;
- `patin` {d} ;
- `toupie` ;
- `gerbe` ;
- `arret` ;
- `neige_pose`.

**Intégrateur** (déjà émis par `scene5.js`, ne pas répéter) : `coupe` (changement de plan, ignoré par le son). Les ambiances sont dans `META.amb` :
- `vent` : courbe [t, gain] ;
- `corbeaux` : instants de croassements, au début (gris) ;
- `oiseaux` : instants de petits chants, le jour ;
- `cloches` : instants de cloches lointaines la nuit (un seul carillon doux de quelques coups, pas une mélodie).
