# Épisode 6 — brief commun à tous les agents

**Projet.** Chaîne TikTok « Les Chantiers de Roger », format vertical 1080×1920, 62,5 s, 30 images/s.
Principe : un lieu abandonné est rénové en accéléré, avec des bruitages ASMR très satisfaisants et une fin cosy.
Tout est fait par le code :
- 3D low-poly en flat shading avec Three.js r0.187, rendue image par image dans Chromium sans écran (SwiftShader) ;
- sons synthétisés en Python (numpy + scipy).

Aucun personnage : les outils et les pièces bougent tout seuls (outils qui flottent, objets qui volent et se posent).

**Épisode 6 : « UN MOULIN ABANDONNÉ → MAISON D'HIVER ».**
- **Avant.** Un moulin à vent en pierre (moulin-tour : tour tronconique, chapeau conique en bois), oublié depuis quarante ans sur une île flottante, un jour gris d'automne :
  - pierre noircie, lierre qui grimpe sur la façade ;
  - chapeau aux bardeaux pourris, troué, moussu ;
  - il ne reste qu'un vieux moyeu avec une aile cassée qui pend, et un moignon d'aile ;
  - porte condamnée par des planches, fenêtres cassées ou clouées ;
  - ronces, vieux sacs de farine, roue de charrette, caisses ; la vieille meule moussue appuyée contre la tour.
- **Travaux.**
  1. On vide et on nettoie : l'aile cassée tombe, on dépose le vieux chapeau, on arrache le lierre, les débris partent dans la benne, puis la haute pression.
  2. On restaure la tour : enduit à la chaux, chapeau en bardeaux neufs, épi, porte en chêne, fenêtres, volets bleus.
  3. On remonte les ailes : arbre moteur, moyeu, 4 ailes, treillis, toiles. Puis on desserre le frein : **les ailes tournent** (moment HÉROS).
  4. On fait le jardin : allée en dalles, clôture, la vieille meule roule et devient une table, banc, guirlandes sur les ailes, couronne, lanterne, deux tasses.
- **Fin.** Neige au crépuscule, les fenêtres s'allument une à une, puis les ailes s'illuminent en tournant sous la neige.

C'est l'épisode 6 d'une série : wagon → chalet, piscine → bain nordique, phare → refuge d'hiver, serre → jardin d'hiver, kiosque → patinoire.
Soigne ce qui est PROPRE à cet épisode : la PIERRE et la CHAUX, le BOIS des bardeaux et de la porte, les AILES (treillis, toiles, rotation), la MEULE qui roule, les AILES ILLUMINÉES.
Les sons sont des bruitages, jamais une musique : les notes accordées varient au hasard dans une gamme, sans mélodie.

**DATE LIMITE STRICTE : 22:15 UTC** (vérifie avec `date -u`).
- À 21:55 UTC, ton module doit être complet, sans erreur, et tous ses beats doivent être visibles.
- Ensuite seulement, peaufine.
- À 22:15 UTC, arrête-toi et rends ton rapport, même s'il reste des détails.
- Le rendu final de l'épisode part juste après : un module en retard bloque toute la vidéo.

Repères visuels :
- épisode 2 (même moteur, même style), une planche de 38 images : `/tmp/claude-0/s/757257815735/scratchpad/chantier/ep2_int/sheet.jpg` ;
- épisode 5 fini (même moteur), une planche : `/tmp/claude-0/s/757257815735/scratchpad/chantier/wk5_final/sheet.jpg` ; ses modules `ep5/m1_ruine.js` … `ep5/m5_nuit.js` sont de bons exemples de code (lecture seule) ;
- cadrages de l'épisode 6 sur la maquette grise `m0` (32 instants de 0 à 62.4 s ; tour en pierre de `scene6.js` + maquette grise qui apparaît à ses horaires) : `/tmp/claude-0/s/757257815735/scratchpad/chantier/wk6_base2/sheet.jpg`. La référence, c'est `SHOTS` dans `scene6.js` (le banc a été déplacé depuis la planche : il est maintenant derrière la table, voir `BENCH`).

## Fichiers (dossier `/tmp/claude-0/s/757257815735/scratchpad/chantier`)

| fichier | rôle | droits |
|---|---|---|
| `core.js` | outils, rendu, `anim()`, ciel, `pine()`, `island()`, caméra | **lecture seule** |
| `ep6/layout.js` | CONTRAT : moulin (`MILL`, `towerR()`, `towerPoint()`, `towerNormal()`, `capPoint()`, `capNormal()`), porte et fenêtres (`DOOR`, `WINDOWS`, `WIN`), ailes (`HUB`, `SAIL`, `sailDir()`, `sailAngle()`, `sailSpeed()`), repères du jardin, horaires `T`, palette `COL`, registre `SH`, aides | **lecture seule** |
| `scene6.js` | intégrateur : île, pelouse (automne → verte à 11 → neige), rochers, touffes, sapins, tour en pierre, joints, socle, ouvertures sombres (porte, fenêtres), ciel, caméra (`SHOTS`), compteur, chargement des modules | **lecture seule** |
| `ep6/m1_ruine.js` … `ep6/m5_nuit.js` | un module par acte | **tu ne modifies que le tien** |
| `sfx6.py` | sons de l'épisode 6 | agent son uniquement |

- Ne touche jamais à `scene.js` … `scene5.js`, `ep2/` … `ep5/`, `sfx.py` … `sfx5.py`, `index.html`, `render.mjs` ni `tools/`.
- `ep6/m0_blockout.js` est la maquette grise de contrôle (enduit, chapeau, ailes qui tournent, jardin). Elle n'est jamais chargée par défaut ; tu peux la charger pour voir le moulin fini (`MODS=m0,m4`). Elle dépose aussi `SH.sailRoot` et `SH.sailArms` (remplacés par ceux de m3 quand m3 est chargé).

**Le contrat prime.** Si une coordonnée de ce brief diffère de `ep6/layout.js` ou de `scene6.js`, suis le code.

## Interface d'un module

```js
export function build() { setSeed(N); /* construit tout, une seule fois, et déclare les sons avec ev() */ }
export function update(t) { /* PURE fonction de t : place, montre, cache, colore */ }
export function link() { /* optionnel : appelé après tous les build(), pour lire SH */ }
```

À chaque image, `scene6.js` :
1. règle le ciel, le soleil, la pelouse et les touffes ;
2. appelle `update(t)` de chaque module (dans l'ordre m1 → m5) ;
3. appelle `updItems(t)` (registre `anim()`) ;
4. place la caméra.

## Règles impératives

1. **Déterminisme.** Les 4 onglets du navigateur rendent les images dans le désordre.
   - `update(t)` ne garde aucun état d'une image à l'autre : pas d'intégration image par image, uniquement des formules fermées en t.
   - Le hasard vient uniquement de `R()` au build (après `setSeed(N)` en tête de `build()`) ou de `hr(i,j,k)` dans `update(t)`.
   - Jamais de `Math.random`, `Date` ni `performance.now`.
   - Les ailes tournent selon `sailAngle(t)` (pure fonction de t) : tout ce qui est accroché aux ailes est enfant de `SH.sailArms[k]`, et une position monde à l'instant t se recalcule sans état.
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
   - Ordre des transparents (`renderOrder`) : 2 poussière / embruns / vapeur, 3 neige.
   - Évite le z-fighting : toute couche posée sur une autre en est décalée d'au moins .004 (ou utilise `polygonOffset`).
6. **Caméra.** Elle appartient à l'intégrateur : lis `SHOTS` dans `scene6.js` pour savoir ce qui est cadré pendant ta fenêtre. Pour connaître la place d'un point à l'écran sans rendu : `node tools/camtool.mjs 12.5,13 epi,porteH` (voir l'en-tête de `tools/camtool.mjs` pour les noms de points).
   - Ce qui est filmé : surtout l'avant du moulin (θ de -60° à +60° autour de l'axe de la tour, porte à θ = 0) et le jardin devant lui. L'arrière de la tour (θ autour de 180°) est presque toujours caché : traite-le en lot, vite et sans détail.
   - L'image est décalée vers le bas (`setViewOffset`) : la cible de la caméra apparaît à environ 61 % de la hauteur.
   - Le titre et la pastille « JOUR n » couvrent environ les 25 % du haut.
   - Chaque action doit se voir et se comprendre en taille téléphone dans le plan qui la couvre. Sinon, déplace ou retarde ton objet dans ta fenêtre, et propose un réglage de caméra dans ton rapport.
7. **Objets présents dès le départ.** Ceux de ton module (état « avant », ruine) doivent être réussis dès l'image 0 : c'est l'accroche.
8. **Horaires.** Les instants de `T` (layout) sont FIXES : la caméra, la voix off et le son en dépendent. Tu peux placer librement tout le reste à l'intérieur de ta fenêtre.

## La géométrie du moulin (dans `layout.js`, à lire)

- **Tour** (construite par `scene6.js`) : tronc de cône d'axe vertical en (`MILL.x`, `MILL.z`) = (0, -1.6), rayon 1.55 au sol, 1.2 en haut (y = 4.4), 16 facettes. `towerR(y)` donne le rayon, `towerPoint(θ, y, off)` un point de la surface décalé de `off` vers l'extérieur, `towerNormal(θ)` la normale (la tour a un fruit).
  - θ se mesure autour de l'axe depuis +z vers +x : θ = 0 regarde la caméra (porte, ailes).
  - Couches, de l'intérieur vers l'extérieur : pierre (`SH.towerMat`) à 0 ; joints à +.008 (anneaux tous les .42 m et joints verticaux, qui dépassent jusqu'à +.015) ; **enduit de m2 à +.03** (il recouvre les joints) ; ouvertures sombres (`SH.doorRecess`, `SH.winRecess[i]`) à +.04 ; tout ce qui se pose sur la façade (planches, cadres, porte, volets, lierre, couronne) à +.05 ou plus.
  - Socle en grosses pierres au pied (`SH.plinth`, `SH.plinthMat`, rayon 1.62 → 1.65, hauteur .16).
- **Porte** : arc en plein cintre à θ = 0, seuil à y = 0, largeur .82, sommet de l'arc à 1.62.
- **Fenêtres** `WINDOWS` (centres, θ en degrés) : `[40°, 1.2]`, `[-36°, 2.2]`, `[0°, 3.15]`, `[64°, 3.55]` ; ouverture `WIN` .46 × .62 en arc. Cet ordre est l'ordre d'allumage la nuit (du bas vers le haut).
- **Chapeau** : cône de rayon 1.38 à y = 4.4 (débord de .18 sur la tour) jusqu'à la pointe y = 6.05 ; boule d'épi centrée à y = 6.3. `capPoint(θ, s, off)` (s = 0 à l'égout, 1 à la pointe) et `capNormal(θ)`. Rampant : `CAP_SLOPE` = 2.18.
- **Arbre moteur et moyeu** : l'arbre sort à l'avant du chapeau (le cône a un rayon d'environ 1.0 à y = 4.85, donc il sort vers z = -0.6) et porte le moyeu centré en `HUB` = (0, 4.85, 0.15).
- **Ailes** : `SH.sailRoot` est un groupe placé en `HUB`, sa `rotation.z` vaut `sailAngle(t)` (m3 l'écrit à chaque image ; sens trigonométrique vu de face, 40°/s en croisière). Ses 4 enfants `SH.sailArms[k]` ont `rotation.z = sailDir(k) - 90°` (aile 0 en haut, 1 à droite, 2 en bas, 3 à gauche quand le groupe est à 0).
  - Repère d'une aile : +y du moyeu vers le bout ; vergue (poutre principale) le long de l'axe y en x = 0, de r = 0 à `SAIL.r1` = 3.05 ; treillis de x = 0 à x = `SAIL.w` = .62 (côté « suiveur » de la rotation), de r = `SAIL.r0` = .5 à 3.05 ; +z vers l'avant (la caméra).
  - Tout reste dans l'épaisseur z ∈ [-0.08, +0.12] du repère d'aile : derrière, il y a la tour (au plus bas, le bout d'une aile passe à y = 1.8, à .34 devant la façade).
  - Arrivée des ailes : l'aile k arrive EN HAUT à `T.arms[k]` (23.6, 24.3, 25.0, 25.7) ; à cet instant, le groupe vaut k·90°, donc l'aile k pointe vers le haut. Après chacune des 3 premières, la croix tourne de +90° (de `T.arms[k] + .12` à `+ .42`) ; après la 4e, de +45° (25.85 → 26.25) : repos en croix de Saint-André (X).
  - Frein desserré à `T.brake` = 32.2, montée en régime jusqu'à `T.spin1` = 34.2, puis rotation continue jusqu'à la fin.
- **Jardin** : allée `PATH` (dalles de z = 0.3 à 5.0 le long de x = 0) ; clôture `FENCE` (arc de rayon 4.9 autour de l'axe de la tour, de θ = -55° à +55°, portail ouvert pour |θ| < 7°, hauteur .6) ; la vieille meule `STONE0` (rayon .55, épaisseur .18) ; table `TABLE` (dessus de la meule à y = .63) ; banc `BENCH` (derrière la table vu de la caméra, long de 1.3 selon x, assise tournée vers +z) ; lanterne `LANTERN` sur un poteau à droite de la porte ; tas de bûches `WOOD` contre la tour à gauche ; repères `HOOK_HIT` (chute de l'aile cassée) et `SKIP` (benne).

## Voix off (Roger) : les mots tombent sur les actions

| début (s) | phrase | mots clés (instant) |
|---|---|---|
| 1.15 | « Un moulin… oublié depuis quarante ans. » | |
| 7.7 | « La haute pression… et la pierre respire. » | |
| 12.0 | « Un enduit à la chaux… bien lisse. » | |
| 15.0 | « Des bardeaux neufs… un par un. » | |
| 18.0 | « Une porte en chêne… et des volets. » | volets 20.04 |
| 23.4 | « Quatre ailes… comme autrefois. » | |
| 31.9 | « Écoute… elles tournent. » | tournent 33.4 |
| 35.3 | « Une allée, une clôture… et la meule devient une table. » | allée 35.6, clôture 36.4, meule 38.0, table 39.0 |
| 43.2 | « Une couronne, une lanterne… et deux tasses. » | couronne 43.4, lanterne 44.7, tasses 46.3 |
| 48.1 | « Il neige… allez, on allume. » | allume 50.2 |
| 51.9 | « Et regarde… les ailes s'illuminent. » | s'illuminent 53.7 |
| 58.7 | « Et toi, tu y passerais l'hiver ? Dis-le en commentaire. » | |

Pendant les phrases, les bruitages sont baissés automatiquement : garde les coups HÉROS hors des phrases quand tu peux.

## Répartition et registre `SH`

Déjà fourni par `scene6.js` :
- `SH.lawnMat` (pelouse : automne → verte entre 10.6 et 11.8 → neige 45.5 → 49), `SH.tuftMat`, `SH.tufts` (groupes) ;
- `SH.rimRocks` : tableau `{x, y, z, r, mesh}`, où `y` est le dessus ;
- `SH.pines` (groupes ; `userData.cones` = les 3 cônes ; constantes dans `PINE_CONES`) ;
- `SH.tower` (mesh), `SH.towerMat` et `SH.plinthMat` : couleur sale `COL.stoneDirty`. **m1** les nettoie au jet vers `COL.stone` ;
- `SH.jointMat`, `SH.joints` (InstancedMesh des joints verticaux) ;
- `SH.recessMat`, `SH.doorRecess`, `SH.winRecess` (tableau de 4, ordre de `WINDOWS`) ;
- `SH.SHOTS`.

| module | fenêtre | contenu |
|---|---|---|
| **m1_ruine** | 0 → 11 | Tout l'« avant » et tous les beats de 0 à 11 : vieux moyeu + aile cassée qui pend + moignon d'aile, vieille couverture du chapeau (bardeaux pourris, trous, mousse), lierre, porte condamnée, fenêtres cassées ou clouées, ronces, débris (sacs de farine, roue de charrette, caisses, planches, seau), benne ; chute de l'aile, dépose du chapeau, lierre arraché, débris dans la benne, haute pression, départ de la benne. |
| **m2_tour** | 11 → 21.6 | Charpente du chapeau (présente dès 0, sous la vieille couverture de m1), anneau d'égout. Enduit à la chaux. Bardeaux neufs rang par rang, épi. Porte en chêne. Cadres et vitres des 4 fenêtres. Volets. |
| **m3_ailes** | 21.6 → 35 | Arbre moteur et moyeu. Les 4 ailes (vergues + longerons), barreaux du treillis, toiles. Frein desserré, les ailes démarrent et tournent jusqu'à la fin (HÉROS). Vent : feuilles et poussière au démarrage. |
| **m4_jardin** | 35 → 46.6 | Allée, clôture, la meule (présente dès 0, appuyée contre la tour) qui roule et devient la table, banc, guirlandes d'ampoules sur les ailes et sur la clôture (éteintes), tas de bûches, couronne sur la porte, lanterne (éteinte), deux tasses fumantes. |
| **m5_nuit** | 45 → 62.5 | Neige qui tombe et qui tient. Allumage : fenêtres une à une, lanterne, guirlande de la clôture (4 PointLight). Les ailes s'illuminent en chenillard. Rafale : la neige s'envole des ailes. |
| **son (sfx6.py)** | tout | Copie `sfx5.py` en `sfx6.py` ; ajoute les nouveaux noms. Ambiances `META.amb` : `vent`, `corbeaux`, `oiseaux`, `chouette` (nouveau). |

Clés `SH` que chaque module DOIT déposer au build, pour que les autres puissent les lire :
- **m2** :
  - `SH.renderMat` (enduit final) ;
  - `SH.capShingles` (InstancedMesh des bardeaux neufs) et `SH.capMat` ;
  - `SH.finial` (mesh de l'épi) ;
  - `SH.door` (groupe de la porte, posée après 18.8) ;
  - `SH.paneMats` : tableau de 4 matériaux de vitres, dans l'ordre de `WINDOWS`, à émissif 0 au build (m5 les allume) ;
  - `SH.sills` : tableau de 4 positions `{x, y, z}` (dessus des appuis de fenêtre, pour la neige de m5).
- **m3** :
  - `SH.sailRoot`, `SH.sailArms` (tableau de 4 groupes), `SH.canvasMat` (toile finale) ;
  - `SH.hub` (mesh ou groupe du moyeu).
- **m4** :
  - `SH.sailBulbMats` : tableau de N matériaux (N = 6 à 10), indice i = rang de l'ampoule depuis le moyeu vers le bout, chaque matériau partagé par les 4 ailes ; les ampoules sont des enfants de `SH.sailArms[k]` ;
  - `SH.fenceBulbMats` : tableau de matériaux, dans l'ordre d'allumage voulu (du portail vers les deux bouts) ;
  - `SH.lanternMat` (verre / flamme de la lanterne) ;
  - tous ces matériaux sont à émissif 0 au build, et m4 n'y touche plus ensuite ;
  - `SH.fence` (groupe), `SH.pathSlabs` (tableau de meshes), `SH.millstone` (mesh de la meule), `SH.bench` (groupe), `SH.mugs` (groupe des 2 tasses), `SH.wreath` (groupe), `SH.woodpile` (groupe).
- **m5** pilote à chaque image l'`emissiveIntensity` de tous ces matériaux à partir de 50. Personne d'autre ne les modifie en `update`.

## Storyboard détaillé (les instants entre parenthèses sont dans `T`)

Caméra : voir `SHOTS` ; `orbit(θ°, rayon, y, cible)` tourne autour de l'origine, `morbit(θ°, rayon, y, cible)` autour de l'axe de la tour, et un plan peut aussi être une paire `[position, cible]`.

### m1_ruine (0 → 11) — plans S1 (0 → 3.4), S2 (3.4 → 7.6), S3 (7.6 → 11)

**Image 0, l'accroche** : tout le moulin en ruine, vu en entier (chapeau vers 30 % de la hauteur, pied vers 83 %). Tout l'« avant » doit être beau et lisible dès l'image 0.
- **Vieux moyeu** au bout d'un moignon d'arbre qui sort du chapeau en `HUB` (bois noirci, ferrures rouillées) ; un moignon d'aile cassé pointe vers le haut-gauche (vergue seule, cassée net à 1 m) ; **l'aile cassée** pend vers le bas-droite (vergue + treillis troué + lambeaux de toile `COL.canvasOld`), de travers.
- **Vieille couverture du chapeau** : bardeaux gris `COL.shingleOld` cabossés, 3 ou 4 trous qui montrent la charpente de m2, plaques de mousse `COL.moss`, quelques bardeaux de travers. L'épi a disparu.
- **Lierre** `COL.ivy` / `COL.ivyDark` : un grand pan sur la façade, de θ ≈ -70° à +25°, du sol jusqu'à environ 3.6 m, en tiges qui grimpent et feuilles (InstancedMesh, 300 à 600 feuilles), plus dense en bas ; il passe au bord de la porte et autour de la fenêtre θ = -36°.
- **Porte condamnée** : 3 ou 4 vieilles planches clouées de travers sur l'ouverture de la porte. **Fenêtres** : 2 clouées (planches en croix), 2 avec des éclats de vitre sale dans un vieux cadre.
- **Débris** au pied de la tour, côté gauche et devant : 2 ou 3 sacs de farine affaissés, une roue de charrette cassée, 2 caisses, des planches, un vieux seau ; **ronces** et herbes hautes autour du socle.
- **Benne** bleue `COL.skip` en `SKIP` à gauche, vide.
- Attention : la vieille meule (`STONE0`, appuyée contre la tour à gauche de la porte) appartient à m4. Ne la jette pas, ne la recouvre pas.

**Beats**
- **0.35 → 0.95 : accroche.** L'aile cassée craque, se décroche du moyeu, bascule et s'écrase au sol en `HOOK_HIT` (0.95), en bas à droite de l'image : elle se brise en 2 ou 3 morceaux, éclats de bois et nuage de poussière. Une secousse de caméra est déjà prévue. Les morceaux restent au sol jusqu'aux débris.
  - Sons : `aile_craque` (0.35 : bois qui grince puis craque), `fracas` (0.95 : coup HÉROS de l'accroche : grosse pièce de bois qui s'écrase et se brise, éclats).
- **1.4 → 3.4 : dépose du vieux chapeau.** La vieille couverture part en cascade, par rangées, en commençant par les rangées filmées : les bardeaux glissent, tombent de l'égout en tournoyant et disparaissent au sol. Le vieux moyeu et le moignon d'aile se détachent et tombent (vers 2.8). Il reste la charpente de m2.
  - Sons : `bardeaux` {d} (cascade de bardeaux de bois qui glissent et claquent), `bardeau_tombe` (quelques chocs), `moyeu_tombe`.
- **3.5 → 6.0 : lierre.** Le lierre est arraché en 4 à 6 longues lanières, l'une après l'autre, du haut vers le bas : chaque lanière se décolle (les feuilles se soulèvent dans l'ordre le long de la tige), puis part en arc vers la benne. Petites feuilles qui volent. À 6.0, la façade est nue (pierre encore sale).
  - Sons : `lierre` (arrachement : déchirure de tiges et froissement de feuilles), un par lanière.
- **6.0 → 7.5 : débris.** Les planches de la porte et des fenêtres sautent (`planches` : clous qui grincent puis claquement), les vieux cadres et les éclats de vitre partent (`vitre_casse`), puis les débris, les morceaux de l'aile, les ronces s'envolent en arc dans la benne, un objet à la fois.
  - Sons : `planches`, `vitre_casse`, `bois`, `sac` (sac de farine mou, petit nuage de farine), `ferraille` (seau, roue), `benne` (à chaque arrivée).
- **7.6 → 10.4 : haute pression.** Une lance flotte et nettoie la pierre en bandes nettes et satisfaisantes : d'abord la façade côté gauche (plan S3A, caméra à gauche), puis le côté droit (S3B), et le socle.
  - **Rendu** : bande propre et nette derrière le jet (calque sale qui disparaît derrière le jet : plan de coupe ou bandes), brume d'eau et gouttelettes, ruissellement sombre qui sèche. `SH.towerMat` et `SH.plinthMat` passent au propre (`COL.stone`) à la fin, globalement, pour les faces cachées.
  - Sons : `karcher` {d} (jet d'eau puissant : souffle aigu + impact sur la pierre), `goutte`.
- **10.6 : départ.** La benne glisse jusqu'au bord de l'île et tombe dans le vide (`benne_part`).
- **À 11.0** : il ne reste rien de m1. On voit la tour en pierre propre, la charpente du chapeau sans couverture, les ouvertures sombres de la porte et des fenêtres.

### m2_tour (11 → 21.6) — plans S4 (11 → 13.6), S5 (13.6 → 17.4), S6 (17.4 → 21.6)

**La charpente du chapeau** (présente dès 0) : chevrons en bois `COL.rafter` de l'égout à la pointe (16 à 24), 3 ou 4 anneaux (liteaux), et un anneau d'égout épais qui pose le chapeau sur la tour. Elle doit se lire à travers les trous de la vieille couverture de m1, puis nue de 3.4 à 13.6.

**Beats**
- **11.0 → 13.6 : enduit à la chaux.** Une taloche (planche à poignée) flotte et lisse l'enduit `COL.render` sur la tour, en bandes horizontales du haut vers le bas : l'enduit frais est un peu plus brillant et grisé, puis il blanchit (sèche) derrière. Les ouvertures sombres restent visibles. Les faces cachées sont traitées en lot.
  - Sons : `taloche` {d} (frottement humide et lisse, « shhhlk », rythmé par les passes), `enduit` (petits « plof » de mortier jeté).
- **13.6 → 17.2 : bardeaux neufs.** Ils se posent rang par rang, de l'égout vers la pointe, en tournant autour du chapeau (la caméra S5 tourne aussi).
  - Bardeaux rectangulaires en bois `COL.shingle` / `COL.shingle2` variés, en InstancedMesh, rangs qui se chevauchent (à décaler d'un demi-bardeau d'un rang à l'autre).
  - Chaque bardeau arrive d'au-dessus avec un petit basculement et claque. Il y en a des centaines : groupe les sons par rangée.
  - Sons : `bardeau_pose` {n} (rafale de « toc » de bois par rangée).
- **17.25 : épi.** Une boule d'épi dorée `COL.tool` sur une petite tige se pose à la pointe (`epi` : tintement clair).
- **17.4 → 18.8 : porte.** Un encadrement en pierre de taille (claveaux de l'arc, un peu plus clairs que l'enduit) se pose, puis la porte en chêne `COL.oak` (planches verticales, pentures en fer `COL.iron`, anneau) arrive et se ferme dans l'arc. Plan S6A (porte en gros plan).
  - Sons : `pierre_pose` (encadrement), `porte` (bois massif qui se pose + gond qui grince doucement + loquet).
- **18.8 → 19.7 : fenêtres.** Cadres en bois clair et petits bois (croisillons), puis les vitres `COL.glass` (légèrement brillantes) qui s'enclenchent, une fenêtre après l'autre, avec un appui de fenêtre.
  - Sons : `cadre` (bois), `vitre` {f} (tintement clair accordé).
- **19.7 → 21.4 : volets.** Une paire de volets bleus `COL.shutter` (planches + écharpe en Z) par fenêtre : ils arrivent fermés, puis s'ouvrent et se rabattent contre le mur, l'un après l'autre. Le mot « volets » tombe à 20.04.
  - Sons : `volet` (claquement de bois + petit grincement).

### m3_ailes (21.6 → 35) — plans S7 (21.6 → 23, gros plan du moyeu), S8 (23 → 31.6, les ailes), S9 (31.6 → 35, contre-plongée HÉROS)

- **21.6 → 23.0 : arbre et moyeu.** L'arbre moteur (gros bois `COL.darkWood` cerclé de fer, section .26) sort du chapeau et avance jusqu'au moyeu ; le moyeu (bloc en fonte `COL.iron` à 4 mortaises, ou croix en fonte) glisse sur le bout de l'arbre et se bloque.
  - Sons : `arbre` {d} (glissement lourd bois et fer), `moyeu` (gros « clonk » de fonte).
- **23.6 / 24.3 / 25.0 / 25.7 : les 4 ailes.** Chaque aile descend d'au-dessus du cadre (elle sort de derrière le titre), s'emboîte dans le moyeu en pointant vers le haut et se bloque. Une aile = la vergue (bois `COL.wood`) + le cadre du treillis (longeron extérieur en x = `SAIL.w`, barreau du bout et barreau du pied). La croix tourne ensuite de 90° pour présenter la suivante, puis de 45° (croix en X) après la dernière.
  - Sons : `aile_pose` (bois lourd qui s'emboîte + fer), `cliquet` {d} (rochet de bois quand la croix tourne : « clac-clac-clac »).
- **26.3 → 29.0 : treillis.** Les 13 barreaux (`SAIL.bars`) de chaque aile s'enclenchent un par un, du moyeu vers le bout, les 4 ailes en même temps ou à tour de rôle (plan S8B, plus serré).
  - Sons : `barreau` {f} (petit « toc » de bois accordé, par barreau ou par groupe).
- **29.0 → 31.6 : toiles.** Sur chaque aile, une toile écrue `COL.canvas` se déroule le long du treillis, du moyeu vers le bout (rouleau qui avance, bord qui ondule un peu), puis se tend avec un petit claquement.
  - Sons : `toile` {d} (tissu qui se déroule et frotte), `toile_claque`.
- **32.2 → 34.2 : HÉROS, les ailes démarrent.** Le frein se desserre (`frein` : grincement de bois et cliquet qui saute), un coup de vent arrive (feuilles et poussière qui traversent l'image de gauche à droite), et les ailes démarrent lentement puis prennent leur régime (40°/s à 34.2) en suivant `sailAngle(t)`. Les toiles se gonflent légèrement (léger bombé vers l'arrière). Le mot « tournent » tombe à 33.4.
  - Sons : `ailes_tournent` {d} (de 32.2 à 62.5 : souffle grave périodique à chaque passage d'aile, grincement doux de l'arbre ; il monte avec `sailSpeed(t)`), `rafale`.
- Après 35, les ailes continuent de tourner jusqu'à la fin : m3 écrit `SH.sailRoot.rotation.z = sailAngle(t)` à chaque image.

### m4_jardin (35 → 46.6) — plans S10 (35 → 41), S11 (41 → 47)

- **La meule, dès 0.** Vieille meule en pierre `COL.millstone` (disque de rayon .55, épaisseur .18, trou carré au centre, sillons rayonnants sur une face), debout sur la tranche, appuyée contre la tour en `STONE0`, mousse `COL.moss` sur le haut. Elle doit être réussie dès l'image 0 (c'est un détail de l'accroche) et survivre aux beats de m1.
- **35.0 → 36.4 : allée.** Les dalles de pierre (9, irrégulières, `COL.stone` un peu plus gris) tombent une à une de la porte vers l'avant, chacune avec un petit rebond. Le mot « allée » tombe à 35.6.
  - Sons : `dalle` {f} (pierre lourde qui se pose, sourde et accordée).
- **36.4 → 37.8 : clôture.** Les piquets en bois `COL.wood` sortent du sol l'un après l'autre en partant du portail vers les deux bouts, puis 2 lisses horizontales se posent. Le mot « clôture » tombe à 36.4.
  - Sons : `piquet` {f} (bois enfoncé, « tok » sourd), `lisse`.
- **37.9 → 39.3 : la meule roule.** La meule se redresse, roule sur sa tranche (rotation exacte : la distance parcourue = rayon × angle) de `STONE0` jusqu'à `TABLE`, ralentit, oscille (comme une pièce qui finit de tourner) et se couche à plat sur une souche qui vient de sortir du sol (39.3). C'est la table. Le mot « meule » tombe à 38.0, « table » à 39.0.
  - Sons : `meule` {d} (pierre lourde qui roule sur la terre, grondement), `meule_pose` (39.3 : gros « toum » sourd + vibration de pièce qui se couche).
- **39.4 → 40.5 : banc.** Le banc en bois `BENCH` se pose derrière la table (pieds puis assise et dossier).
  - Sons : `banc`.
- **40.6 → 43.0 : guirlandes.** Toutes les ampoules sont posées éteintes, en chenille rapide :
  - sur chaque aile (enfants de `SH.sailArms[k]`) : une rangée le long de la vergue et une le long du longeron extérieur, du moyeu vers le bout, pendant que les ailes tournent (plan large S11A) ;
  - sur les lisses de la clôture.
  - Ampoules : petites sphères ou icosaèdres `COL.bulb`, fil sombre.
  - Sons : `guirlande_pose` {n}.
- **41.0 → 42.8 : bûches.** Un tas de bûches se monte contre la tour à gauche en `WOOD` (bûches qui tombent et s'empilent). Sons : `buches`.
- **43.5 : couronne** de sapin avec un nœud rouge `COL.red`, posée sur la porte (`couronne` : froissement + grelot). Plan S11W (porte).
- **44.7 : lanterne** en fer noir sur un poteau en `LANTERN`, vitrée, éteinte (`lanterne` : fer et verre).
- **46.2 : deux tasses** (émaillées, une rouge, une blanche) se posent sur la meule-table, avec une fine vapeur qui monte en boucle jusqu'à la fin (m4 pilote cette vapeur jusqu'à 62.5). Plan S11T (gros plan de la table). Le mot « tasses » tombe à 46.3.
  - Sons : `tasse` {f} (céramique sur pierre, accordée).

### m5_nuit (45 → 62.5) — plans S11 (fin), S12 (47 → 55.6, large, crépuscule puis nuit), S13 (55.6 → 58.4, la table et le moulin illuminé), S14 (58.4 → 62.5, recul vers le cadre de boucle)

- **Neige.**
  - Flocons (InstancedMesh, renderOrder 3, sans ombre) : 0 → 120 entre 45 et 47, 260 à 50, 420 à 54. Chute lente avec dérive ; à 57.4, la rafale les pousse en biais pendant 1.5 s.
  - Elle tient (45.5 → 49), en couches blanches qui poussent :
    - le chapeau (couche conique un peu au-dessus de `SH.capShingles`, qui blanchit du haut vers le bas) ;
    - les appuis de fenêtre (`SH.sills`), le haut du socle, l'allée (`SH.pathSlabs`), les lisses de la clôture, la meule-table (en évitant les tasses), le banc, le tas de bûches, la lanterne ;
    - les sapins (`SH.pines`), les rochers du bord ;
    - les ailes : un fin liseré blanc sur les toiles (enfants de `SH.sailArms[k]`), qui s'envole à la rafale.
  - 46.0 : `neige` (le monde devient feutré ; une seule fois).
- **50.6 : allumage.** `interrupteur`. Les fenêtres s'allument une à une, du bas vers le haut (`SH.paneMats`, ordre de `WINDOWS`, 0.3 s d'écart : `fenetre_allume` {f} ×4), puis la lanterne (`lanterne_allume`), puis la guirlande de la clôture en chenillard depuis le portail (`guirlande_allume` {d}).
  - Lumière chaude : 4 PointLight au plus (par exemple devant la porte, la lanterne, la table, le moyeu des ailes).
  - Halo doux autour des vitres et de la lanterne (sprites additifs).
  - `bourdon` : ronronnement électrique discret jusqu'à la fin.
- **53.2 : les ailes s'illuminent.** Chenillard du moyeu vers le bout sur les 4 ailes à la fois (`SH.sailBulbMats[i]`, 0.12 s d'écart), puis tout reste allumé, avec un léger scintillement. Le mot « s'illuminent » tombe à 53.7. C'est le plan le plus beau de la vidéo : la roue de lumière qui tourne sous la neige.
  - Sons : `ailes_allume` {d} (montée scintillante), quelques `ampoule` {f}.
- **57.4 : rafale.** La neige posée sur les ailes s'envole en poudre scintillante (particules qui partent des ailes en tournant et brillent dans la lumière des ampoules) ; les flocons partent en biais. Sons : `rafale`, `poudre`.
- **58.4 → 62.5 : recul.** La caméra recule vers le cadre de boucle. Tout reste allumé, la neige continue, les ailes tournent.
  - Aucun fondu : la boucle TikTok repasse à l'image 0 (journée grise).

## Tester

```bash
cd /tmp/claude-0/s/757257815735/scratchpad/chantier
mkdir -p wk6_m1
SCENE=scene6.js MODS=m1 OUT=wk6_m1/a node render.mjs preview 0,0.6,1,2,3,4.5,6.5,8.5,10,10.9
python3 sheet.py wk6_m1/a/preview wk6_m1/a/sheet.jpg 5      # planche contact, à regarder avec l'outil Read
```

- `MODS=m1` charge seulement ton module avec le décor commun. Tu peux en charger plusieurs (`MODS=m1,m2`) si tu dépends d'un autre et qu'il fonctionne déjà.
- Les autres agents écrivent leurs modules EN MÊME TEMPS que toi : un module voisin peut être un stub ou cassé. Teste surtout le tien seul.
  - Pour voir le moulin fini (enduit, chapeau, ailes qui tournent, jardin gris), charge aussi `m0` (`MODS=m0,m4`).
- Utilise ton propre dossier `OUT=wk6_<module>/<essai>` : un nouveau sous-dossier par essai (on ne peut pas vider un dossier avec `rm dossier/*`).
- Les erreurs de la page s'affichent avec `[page]` ou `[page error]` : il en faut zéro.
- Une image prend 1 à 3 s, car la machine (4 cœurs) est partagée entre plusieurs agents. Rends peu d'images à la fois (8 à 12), regarde-les et itère jusqu'à ce que ce soit beau, lisible et sans défaut (scintillement, objet qui flotte ou traverse, trou, pièce mal alignée).

## Noms de sons autorisés

Champs entre accolades = paramètres utiles. Un nom sans précision est un coup court.

**m1** : `aile_craque` ; `fracas` (coup HÉROS de l'accroche) ; `bardeaux` {d} ; `bardeau_tombe` ; `moyeu_tombe` ; `lierre` ; `planches` ; `vitre_casse` ; `bois` ; `sac` ; `ferraille` ; `benne` ; `karcher` {d} ; `goutte` ; `benne_part` ; `toc`.

**m2** : `taloche` {d} ; `enduit` ; `bardeau_pose` {n} ; `epi` ; `pierre_pose` ; `porte` ; `cadre` ; `vitre` {f} ; `volet` ; `clac`.

**m3** : `arbre` {d} ; `moyeu` ; `aile_pose` ; `cliquet` {d} ; `barreau` {f} ; `toile` {d} ; `toile_claque` ; `frein` ; `ailes_tournent` {d} (son HÉROS : il dure jusqu'à la fin) ; `rafale`.

**m4** : `dalle` {f} ; `piquet` {f} ; `lisse` ; `meule` {d} ; `meule_pose` ; `banc` ; `guirlande_pose` {n} ; `buches` ; `couronne` ; `lanterne` ; `tasse` {f}.

**m5** : `neige` (une seule fois) ; `neige_pose` ; `interrupteur` ; `fenetre_allume` {f} ; `lanterne_allume` ; `guirlande_allume` {d} ; `ailes_allume` {d} ; `ampoule` {f} ; `bourdon` ; `rafale` ; `poudre`.

**Intégrateur** (déjà émis par `scene6.js`, ne pas répéter) : `coupe` (changement de plan, ignoré par le son). Les ambiances sont dans `META.amb` :
- `vent` : courbe [t, gain] (plus fort au début, et au démarrage des ailes) ;
- `corbeaux` : instants de croassements, au début (gris) ;
- `oiseaux` : instants de petits chants, le jour ;
- `chouette` : instants d'un hululement doux de chouette, la nuit (deux notes, lointain, avec réverbération).
