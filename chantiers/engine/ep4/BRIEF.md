# Épisode 4 — brief commun à tous les agents

**Projet.** Chaîne TikTok « Les Chantiers de Roger », format vertical 1080×1920, 62,5 s, 30 images/s.
Principe : un lieu abandonné est rénové en accéléré, avec des bruitages ASMR très satisfaisants et une fin cosy.
Tout est fait par le code :
- 3D low-poly en flat shading avec Three.js r0.187, rendue image par image dans Chromium sans écran (SwiftShader) ;
- sons synthétisés en Python (numpy + scipy).

Aucun personnage : les outils et les pièces bougent tout seuls (outils qui flottent, objets qui volent et se posent).

**Épisode 4 : « UNE SERRE ABANDONNÉE → JARDIN D'HIVER ».**
- **Avant.** Une serre victorienne oubliée sur une île flottante, par une journée grise d'automne sous la bruine :
  - armature rouillée, avec des restes de vieille peinture blanche qui s'écaille ;
  - un tiers des vitres manquent, les autres sont sales, vertes et fêlées ;
  - des ronces sortent par le toit et par la porte ;
  - pots morts, chaise cassée, feuilles mortes, vieille porte de travers.
- **Travaux.**
  1. On vide tout : vitre qui éclate, sécateur, souche arrachée, bric-à-brac dans la benne, souffleur de feuilles, dépose des vitres.
  2. Ponçage de l'armature, puis peinture vert sauge au pinceau.
  3. 56 vitres neuves, mastic, mousse et raclette.
  4. On aménage l'intérieur : terreau, plantes, citronnier, petit poêle, table pour deux.
- **Fin.** La neige tombe, le poêle s'allume, les guirlandes s'allument : la serre brille comme une lanterne dans la nuit d'hiver.

C'est l'épisode 4 d'une série : épisode 1 (wagon → chalet), épisode 2 (piscine → bain nordique), épisode 3 (phare → refuge d'hiver).
Soigne ce qui est PROPRE à la serre : le VERRE (éclats, tintements, raclette), les ronces, la terre, les plantes.
Les sons sont des bruitages, jamais une musique : les notes accordées varient au hasard dans une gamme, sans mélodie.

**DATE LIMITE STRICTE : 14:20 UTC** (vérifie avec `date -u`).
- À 13:55 UTC, ton module doit être complet, sans erreur, et tous ses beats doivent être visibles.
- Ensuite seulement, peaufine.
- À 14:20 UTC, arrête-toi et rends ton rapport, même s'il reste des détails.
- Le rendu final de l'épisode part juste après : un module en retard bloque toute la vidéo.

Repères visuels :
- épisode 2 (même moteur, même style), une planche de 38 images : `/tmp/claude-0/s/757257815735/scratchpad/chantier/ep2_int/sheet.jpg` ;
- cadrages de l'épisode 4 sur maquette grise de la serre FINIE (29 instants, de 0 à 62.4 s) : `/tmp/claude-0/s/757257815735/scratchpad/chantier/wk4_base/sheet.jpg`.
  - Depuis, deux cadrages ont un peu reculé : l'image 0 et le plan du soir (45.4 s).
  - La référence, c'est `SHOTS` dans `scene4.js`.

## Fichiers (dossier `/tmp/claude-0/s/757257815735/scratchpad/chantier`)

| fichier | rôle | droits |
|---|---|---|
| `core.js` | outils, rendu, `anim()`, ciel, `pine()`, `island()`, caméra | **lecture seule** |
| `ep4/layout.js` | CONTRAT : coordonnées, armature `BARS` + `placeBar()`, vitres `PANES` + `paneGeo()` + `placeOnPane()`, repères, horaires `T`, palette `COL`, registre `SH`, aides | **lecture seule** |
| `scene4.js` | intégrateur : île, pelouse (automne → verte à 11 → neige), rochers, touffes, sapins, muret de briques (InstancedMesh), sol de la serre, pluie fine (0 → 11), ciel, caméra (`SHOTS`), compteur, chargement des modules | **lecture seule** |
| `ep4/m1_ruine.js` … `ep4/m5_nuit.js` | un module par acte | **tu ne modifies que le tien** |
| `sfx4.py` | sons de l'épisode 4 | agent son uniquement |

- Ne touche jamais à `scene.js`, `scene2.js`, `scene3.js`, `ep2/`, `ep3/`, `sfx.py`, `sfx2.py`, `sfx3.py`, `index.html` ni `render.mjs`.
- `ep4/m0_blockout.js` est la maquette grise de contrôle. Elle n'est jamais chargée par défaut : ne t'en sers pas.

**Le contrat prime.** Si une coordonnée de ce brief diffère de `ep4/layout.js` ou de `scene4.js`, suis le code.

## Interface d'un module

```js
export function build() { setSeed(N); /* construit tout, une seule fois, et déclare les sons avec ev() */ }
export function update(t) { /* PURE fonction de t : place, montre, cache, colore */ }
export function link() { /* optionnel : appelé après tous les build(), pour lire SH */ }
```

À chaque image, `scene4.js` :
1. règle le ciel, le soleil, la pelouse, les touffes et la pluie ;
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
   - `placeOnPane()` et `placeBar()` posent un quaternion : c'est compatible avec `anim()` si tu places l'objet AVANT d'appeler `anim()`.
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
   - Verre : `glassMat()` de layout (transparent, `depthWrite: false`). Ordre des transparents (`renderOrder`) : 1 vitres, 2 mousse / vapeur / fumée / poussière, 3 neige et pluie.
   - Les vitres sont dans le plan médian de l'armature. Les barres font `BAR` = .07 de section (poteaux .085, faîtage .1). Une vitre posée avec `paneGeo(p, .02)` passe sous les barres.
   - Pour plaquer un objet sur une vitre (mousse, fêlure, saleté), utilise `placeOnPane(obj, p, off)`, avec `off` de ±.004 à ±.01 pour éviter le z-fighting.
6. **Caméra.** Elle appartient à l'intégrateur : lis `SHOTS` dans `scene4.js` pour savoir ce qui est cadré pendant ta fenêtre.
   - Les faces filmées : surtout le pignon avant F (z = 2, la porte), le flanc droit R (x = 1.4) et le pan de toit droit RR.
   - Les faces B, L et RL sont presque toujours cachées : traite-les en lot, vite et sans détail.
   - L'image est décalée vers le bas (`setViewOffset`) : la cible de la caméra apparaît à environ 61 % de la hauteur.
   - Le titre et la pastille « JOUR n » couvrent environ les 25 % du haut.
   - Chaque action doit se voir et se comprendre en taille téléphone dans le plan qui la couvre. Sinon, déplace ou retarde ton objet dans ta fenêtre, et propose un réglage de caméra dans ton rapport.
7. **Objets présents dès le départ.** Ceux de ton module (état « avant », ruine) doivent être réussis dès l'image 0 : c'est l'accroche.
8. **Horaires.** Les instants de `T` (layout) sont FIXES : la caméra, la voix off et le son en dépendent. Tu peux placer librement tout le reste à l'intérieur de ta fenêtre.

## Répartition et registre `SH`

Déjà fourni par `scene4.js` :
- `SH.lawnMat` (pelouse : automne → verte entre 10.6 et 11.6 → neige 45.5 → 49), `SH.tuftMat`, `SH.tufts` (groupes) ;
- `SH.rimRocks` : tableau `{x, y, z, r, mesh}`, où `y` est le dessus ;
- `SH.pines` (groupes ; `userData.cones` = les 3 cônes ; constantes dans `PINE_CONES`) ;
- `SH.brickMat` (couleur = teinte sale `COL.brickDirty` ; **m2** la passe au blanc pour révéler la couleur des briques), `SH.brickIM`, `SH.mortarMat`, `SH.floorMat` ;
- `SH.SHOTS`.

| module | fenêtre | contenu |
|---|---|---|
| **m1_ruine** | 0 → 11 | Les 56 vieilles vitres (environ un tiers manquantes ; les autres sales, vertes, fêlées, certaines de travers). Ronces. Vieille porte de travers, entrouverte. Pots morts, étagère, chaise cassée, brouette rouillée, feuilles mortes (dedans et sur la pelouse). Benne jaune et bac à verre. Tous les beats de 0 à 11. |
| **m2_cadre** | 11 → 22 | Les 45 barres `BARS` en triple : vieille peau (rouille + vieille peinture blanche écaillée, dès 0), peau poncée (métal nu), peau vert sauge. Ponceuse et poussière. Mousse verte sur les briques et brosse à l'eau. Pot de peinture et pinceau. |
| **m3_vitres** | 22 → 35 | 56 vitres neuves, un peu voilées à la pose, puis claires. Clips. Pistolet à mastic. Pulvérisateur, mousse, raclette (coup HÉROS 2), gouttes, éclats de brillance. Crête de faîtage et 2 épis. |
| **m4_jardin** | 35 → 45.4 | Porte neuve vitrée. Bacs de culture, terreau, plantes, citronnier et citrons, arrosoir. Poêle, tuyau, bûches, tapis, table, 2 chaises, théière, tasses. Pas japonais, lanterne sur piquet, guirlandes (éteintes), couronne sur la porte. |
| **m5_nuit** | 45 → 62.5 | Neige qui tombe et qui tient (chapeaux sur l'armature, la crête, le bas des vitres du toit, les rochers, les sapins, les pas japonais, la lanterne). Poêle allumé, fumée, vapeur de la théière. Allumage des guirlandes et des lumières (4 PointLight). |
| **son (sfx4.py)** | tout | Copie `sfx3.py` en `sfx4.py`, garde ce qui sert, ajoute les nouveaux noms. Ambiances `META.amb` : pluie, vent, oiseaux. |

Clés `SH` que chaque module DOIT déposer au build, pour que les autres puissent les lire :
- **m2** :
  - `SH.frameMat` : matériau vert sauge final ;
  - `SH.barMesh` : objet `{ [bar.id]: mesh }` des barres vert sauge.
- **m3** :
  - `SH.paneMat` : matériau du verre neuf, en état final ;
  - `SH.newPanes` : objet `{ [pane.id]: mesh }` ;
  - `SH.crest` : groupe de la crête, en pose finale après 34.8.
- **m4** :
  - matériaux, tous à émissif 0 au build (m4 n'y touche plus ensuite) :
    - `SH.bulbMats` (tableau, ordre de la porte vers le fond) ;
    - `SH.lanternMat`, `SH.doorGlassMat`, `SH.stoveGlowMat` (fenêtre du poêle) ;
  - `SH.teapotSpout` (`THREE.Vector3`) ;
  - `SH.door` (groupe).
- **m5** pilote à chaque image l'`emissiveIntensity` (et la couleur émissive si besoin) de tous ces matériaux. Personne d'autre ne les modifie en `update`.

## Storyboard détaillé (les instants entre parenthèses sont dans `T`)

Caméra : voir `SHOTS` ; `orbit(θ°, rayon, y, cible)` place la caméra à l'angle θ mesuré depuis +z vers +x.

### m1_ruine (0 → 11) — plans S1 (0 → 4.6), S2 (4.6 → 7.6), S3 (7.6 → 11)

**Image 0, l'accroche** : tout l'« avant » doit être beau et lisible dès l'image 0.
- Vieilles vitres : vert-brun opaque à 70-85 %, coulures, mousse au bas. Fêlures en étoile (CanvasTexture). 2 ou 3 vitres de travers.
  - Les vitres manquantes sont surtout au toit (une dizaine), plus 4 ou 5 aux murs.
  - `HOOK_PANE` (RR.4.0) est PRÉSENTE et fêlée.
- Ronces : épaisses (TubeGeometry 5 côtés, courbes Catmull-Rom), vert sombre et brun, épines (petits cônes), quelques feuilles.
  - Elles partent de la souche `ROOT` (au milieu de l'allée), remplissent l'intérieur et sortent par 3 ou 4 trous du toit (RR et F.G2) et par la porte.
  - Une grosse ronce grimpe sur le coin avant droit.
- Vieille porte : bois gris délavé, pendue de travers sur une charnière, ouverte vers l'extérieur d'environ 60°.
- Dedans : étagère effondrée, 6 pots en terre cuite (certains cassés), chaise en bois cassée.
- Dehors : brouette rouillée renversée à (-2.2, 0, 2.2). Benne jaune `SKIP` et bac à verre `GLASS_BIN`, vides.
- Feuilles mortes : InstancedMesh d'environ 150 feuilles, couleurs `COL.deadLeaf`, sur le sol de la serre et sur la pelouse autour.

**Beats**
- **0.35 → 0.80 : accroche.** `HOOK_PANE` glisse le long du pan de toit (vers le bas de la pente), bascule au bord de la gouttière, tombe et éclate au sol en `HOOK_HIT` à 0.80. Une secousse de caméra est déjà prévue.
  - Une quarantaine d'éclats (triangles) jaillissent, rebondissent et restent au sol.
  - Ils partent dans le bac à verre vers 8.0, avec les vitres déposées.
  - Sons : `verre_glisse` (0.35, d .4), `verre_casse` (0.80), `eclats` (0.86).
- **1.2 → 4.5 : sécateur.** Le sécateur à poignées rouges coupe les ronces, environ 10 coupes au rythme d'environ 0,3 s.
  - Il commence par les ronces de la porte et du coin avant droit (cadrées par S1B).
  - Chaque tige coupée se rétracte ou s'envole vers la benne.
  - Sons : `secateur` (chaque coupe), `ronce` (une coupe sur deux).
- **4.6 → 5.6 : HÉROS 1, la souche.**
  - Ce qui reste des ronces tremble (4.6 → 4.95).
  - À 5.05, la souche jaillit du sol : gerbe de terre, racines qui s'arrachent.
  - Elle sort en vol par la porte et tombe dans la benne à 5.6.
  - Sons : `arrache_racine` (5.05), `terre_pluie` (5.12), `benne` (5.6).
- **5.6 → 6.6 : bric-à-brac.** Pots, morceaux d'étagère, chaise et brouette volent en arc jusqu'à la benne, un par un.
  - Sons : `pot_terre` {f}, `bois`, `benne`.
- **6.6 → 7.6 : souffleur.** Un souffleur de feuilles vole autour de la serre. Les feuilles tourbillonnent en spirale orange et s'envolent hors de l'île.
  - Sons : `souffleur` (6.6, d 1.0), `feuilles` (6.7, d .9).
- **7.6 → 10.4 : dépose des vitres.** Chaque vieille vitre restante saute de son cadre (petit « tic »), bascule et vole en arc dans le bac à verre.
  - Faces filmées (F, R, RR) une par une, à environ 4 par seconde. Faces cachées (B, L, RL) en 2 ou 3 rafales.
  - Sons : `vitre_retire`, `verre_benne` (vitres visibles), `verre_lot` {n} (rafales).
- **10.2 : vieille porte.** Elle se décroche, tombe à plat (`porte_tombe`), puis file dans la benne.
- **10.6 → 11.0 : départ.** La benne et le bac glissent jusqu'au bord de l'île et tombent dans le vide (`benne_part`).
- **À 11.0** : il ne reste que l'armature vide, le muret et le sol propre. Rien de m1 ne doit rester visible après 11.0.

### m2_cadre (11 → 22) — plans S4 (11 → 15.4), S5 (15.4 → 21.2), S6 (21.2 → 22)

**Les barres.** Construis les 45 barres de `BARS` en trois peaux : `BoxGeometry(s, s, 1)` posées avec `placeBar(mesh, bar, len, grow)`.
- **Vieille peau**, présente dès 0 : rouille `COL.rust` mêlée de plaques de vieille peinture `COL.oldPaint` qui s'écaille.
  - Variante par barre ; quelques écailles en petits plans qui dépassent.
  - Elle doit être très lisible à l'image 0.
- **Peau poncée** : métal nu `COL.bare`, metalness .5, roughness .4.
- **Peau peinte** : `COL.sage`, roughness .5.
- Chaque nouvelle peau est un peu plus épaisse que la précédente (`grow` .015 puis .03) et POUSSE le long de la barre, de a vers b, derrière l'outil (paramètre `len`). C'est la clé de la satisfaction : la couleur suit l'outil.

**Beats**
- **11.0 → 14.0 : ponceuse.** Une ponceuse orbitale (corps bleu `COL.tool`, patin rond) parcourt les barres du flanc droit R, de l'avant (z = 2) vers l'arrière ; la caméra S4 la suit en travelling.
  - Petites bouffées de poussière (sprites `softTex`, renderOrder 2).
  - Les barres cachées et le toit sont poncés en même temps, en lot rapide.
  - Sons : `ponceuse` {d} (3 ou 4 passes), `poussiere`.
- **14.1 → 15.3 : briques.** Une brosse à récurer et de la mousse de savon parcourent le muret (flanc droit puis avant ; plan S4C, bas et proche).
  - La mousse verte (petites plaques posées sur les briques dès 0) disparaît sur le passage de la brosse.
  - `SH.brickMat.color` passe de `COL.brickDirty` à blanc.
  - Sons : `brosse_eau` (14.1, d 1.2), `goutte`.
- **15.4 → 21.0 : peinture au pinceau.**
  - 15.4 : le pot s'ouvre (`pot_ouvre`) ; le pinceau trempe (`trempe`), puis à chaque recharge, environ toutes les 2 s.
  - Ordre de peinture :
    - pignon avant F (15.4 → 16.6, plan S5A : poteaux de porte, poteaux d'angle avant, morceaux de lisse et de traverse, sablière avant) ;
    - flanc droit R (16.6 → 18.9) ;
    - pan de toit droit RR (18.9 → 21.0 : chevrons, panne, faîtage).
  - Les barres cachées sont peintes en lot, en parallèle.
  - Sons : `pinceau` {d} (un coup par barre visible), `trempe`.
- **21.5 : couvercle.** Le couvercle se referme : 3 petits coups du manche (`pot_ferme`). Le pot et le pinceau s'envolent.
- **À 22.0** : l'armature est entièrement vert sauge, sans vitres.

### m3_vitres (22 → 35) — plans S7 (22 → 28.4), S8 (28.4 → 33.6), S9 (33.6 → 35)

- **22.0 → 28.2 : pose des vitres.** 56 vitres neuves (`paneGeo(p, .02)`).
  - Chaque vitre arrive de l'extérieur le long de sa normale, avec un petit arc et une rotation qui se redresse, puis s'enclenche avec un clip.
  - Ordre : F (dont les 3 vitres de pignon), puis R (de l'avant vers l'arrière), puis RR, à environ 3 par seconde (lisible).
  - Puis B, L et RL en rafales rapides.
  - À la pose, le verre est un peu voilé (blanc laiteux, opacité ~.4) : c'est la poussière du chantier.
  - Sons : `vitre` {f} (tintement accordé, hauteurs au hasard dans une gamme pentatonique, sans mélodie), `clip`, `vitre_lot` {n}.
- **28.4 → 29.5 : mastic.** Un pistolet à mastic tire un cordon blanc qui pousse le long du poteau d'angle avant droit, puis de la sablière droite.
  - Son : `mastic` {d}.
- **29.6 → 30.4 : mousse.** Un pulvérisateur asperge F.2.1, F.2.0, R.4.1, R.4.0, puis R.3.1 et R.3.0 : plaques de mousse blanche bulleuse.
  - Sons : `spray` (×4 à 6), `mousse` {d}.
- **30.4 → 33.4 : HÉROS 2, la raclette.** Une raclette noire balaie les vitres en passes nettes, de haut en bas :
  - passes horizontales sur F.2.1 puis F.2.0 (la caméra S8B les cadre) ;
  - passes verticales sur R.4.x puis R.3.x (S8C).
  - Derrière la lame, mousse et voile disparaissent exactement (masque par plan de coupe en coordonnées locales de la vitre, ou recouvrement qui rétrécit).
  - Le verre devient cristallin, avec des gouttes qui coulent et un éclat en étoile au bout de chaque passe.
  - Les vitres non raclées deviennent claires d'un coup à 33.4.
  - Sons : `raclette` {d} (un couinement par passe), `goutte`, `brillance` (bout de la dernière passe, vers 33.2).
- **33.6 → 34.8 : crête de faîtage.** 5 segments de crête en fonte ajourée vert sauge tombent sur le faîtage, de l'avant vers l'arrière (`faitage` ×5).
  - Puis 2 épis à boule se posent aux deux bouts (`epi` ×2).
- **35.0** : la serre est vitrée et brillante. Le verre final : `glassMat()` (opacité .22).

### m4_jardin (35 → 45.4) — plans S10 (35 → 41.4 : porte, puis vue plongeante à travers le toit) et S11 (41.4 → 45.4)

- **35.0 → 36.5 : porte.** Une porte neuve (cadre vert sauge, 4 carreaux, poignée laiton) arrive de face, se cale sur ses charnières (x = -0.4), pivote et se ferme.
  - Sons : `charniere`, `porte`, `loquet`.
- **36.6 → 37.2 : bacs.** Deux bacs en bois (`BEDS`) tombent et rebondissent (`bac_bois` ×2).
- **37.2 → 38.6 : terreau.** Un sac de terreau se renverse au-dessus de chaque bac : flot de grains (InstancedMesh). La surface de terre monte.
  - Son : `terre` (d 1.4, grains qui coulent, très ASMR).
- **38.6 → 40.0 : plantes.** Les plantes poussent dans les bacs, une par une : fougères, salades, aromatiques, fleurs rouges.
  - Un grand pot en terre cuite tombe en `LEMON` (`pot_terre`). Le citronnier pousse (tronc, boule de feuillage low-poly).
  - Sons : `pop` {f} et `pousse`.
- **40.0 : citrons.** 7 citrons jaunes apparaissent en rafale (`pop` {f} aigus).
- **40.6 → 41.4 : arrosoir.** Un arrosoir en zinc arrose les bacs : gouttelettes.
  - Son : `arrosoir` {d}.
- **41.4 → 43.6 : mobilier.** Dans l'ordre :
  - le poêle en fonte `STOVE` (`poele`), avec une fenêtre (`SH.stoveGlowMat`) ;
  - 3 tronçons de tuyau qui s'empilent jusqu'à `PIPE_TOP` en traversant le toit (`tuyau` {f} ×3) ;
  - bûches (`buche` ×3) ;
  - le tapis qui se déroule (`RUG`, `tapis`) ;
  - la table bistro ronde (`TABLE`, `table`) et 2 chaises (`chaise` ×2) ;
  - la théière et 2 tasses (`tasse` {f} ×2, `theiere`).
- **43.6 → 45.4 : abords.**
  - Les pas japonais tombent un à un de la porte vers le bord (`pas_pierre` {f} ×5).
  - La lanterne sur piquet se plante en `LANTERN_POST` (`lanterne`).
  - Les guirlandes se posent, ampoules éteintes, en chenille rapide (`guirlande_pose` {n}) : une guirlande en festons sous le faîtage, à l'intérieur, de l'avant à l'arrière ; une autre le long de la sablière avant, dehors.
  - Une couronne de sapin à nœud rouge sur la porte (`couronne`).

### m5_nuit (45 → 62.5) — plans S12 (45.4 → 55 : lente poussée vers la serre) et S13 (55 → 62.5 : recul vers le cadre de boucle)

- **Neige.**
  - Flocons (InstancedMesh, renderOrder 3, sans ombre) : 0 → 120 entre 45 et 47, 260 à 50, 420 à 54. Chute lente avec dérive.
  - Elle tient (45.5 → 49), en petits chapeaux blancs qui poussent :
    - sablières, faîtage et crête (`SH.crest`), bas de chaque vitre du toit (une bande de neige) ;
    - couvertine du muret, rochers du bord, sapins, pas japonais, lanterne.
  - 46.0 : `neige` (le monde devient feutré ; une seule fois).
- **47.6 : poêle.**
  - Le poêle s'allume : `poele_allume`, puis `feu_on` à 47.8 (le feu crépite jusqu'à la fin).
  - Lueur orange vacillante : `SH.stoveGlowMat` + 1 PointLight orange.
  - Fumée du tuyau à partir de 48.0 (sprites qui montent et dérivent).
  - Vapeur de la théière à partir de 49.5.
- **50.6 : lumières.**
  - `interrupteur`. Les guirlandes s'allument en chenillard de la porte vers le fond (`guirlande_allume` {d}, quelques `ampoule` {f}). Puis la lumière chaude intérieure (2 PointLight).
  - 51.4 : la lanterne du piquet s'allume (1 PointLight, `lanterne_allume`). Le vitrage de la porte s'allume aussi.
  - `bourdon` : ronronnement électrique discret jusqu'à la fin.
  - La serre devient une lanterne : léger émissif chaud sur `SH.paneMat` la nuit, et bloom.
- **55 → 62.5 : recul.** La caméra recule vers le cadre de boucle. Tout reste allumé, la neige continue.
  - Aucun fondu : la boucle TikTok repasse à l'image 0 (journée grise).

## Tester

```bash
cd /tmp/claude-0/s/757257815735/scratchpad/chantier
rm -rf wk4_m1/preview
SCENE=scene4.js MODS=m1 OUT=wk4_m1 node render.mjs preview 0,0.6,0.9,2,3.5,5.1,6,7,8.5,10.5
python3 sheet.py wk4_m1/preview wk4_m1/sheet.jpg 5      # planche contact, à regarder avec l'outil Read
```

- `MODS=m1` charge seulement ton module avec le décor commun. Tu peux en charger plusieurs (`MODS=m2,m3`) si tu dépends d'un autre et qu'il fonctionne déjà.
- Les autres agents écrivent leurs modules EN MÊME TEMPS que toi : un module voisin peut être un stub ou cassé. Teste surtout le tien seul.
  - m3, m4 et m5 : pour voir l'armature, charge aussi `m0` (`MODS=m0,m3`). C'est la maquette grise finie : elle montre aussi les vitres et les meubles, mais ignore-la dans ton jugement.
  - Ou charge `m2` dès qu'il marche.
- Utilise ton propre dossier `OUT=wk4_<module>`.
- Les erreurs de la page s'affichent avec `[page]` ou `[page error]` : il en faut zéro.
- Une image prend 1 à 3 s, car la machine (4 cœurs) est partagée entre plusieurs agents. Rends peu d'images à la fois (8 à 16), regarde-les et itère jusqu'à ce que ce soit beau, lisible et sans défaut (scintillement, objet qui flotte ou traverse, trou, pièce mal alignée).

## Noms de sons autorisés

Champs entre accolades = paramètres utiles. Un nom sans précision est un coup court.

**m1** :
- `verre_glisse` {d} (vitre qui racle sur l'armature) ;
- `verre_casse` (coup HÉROS de l'accroche : fracas de verre riche, aigus brillants) ;
- `eclats` (pluie d'éclats qui tintent et se posent) ;
- `secateur` (clic-clac net de lames) ;
- `ronce` (froissement de branche épineuse) ;
- `arrache_racine` (coup HÉROS 1 : racines qui se déchirent, puis « pop » sourd de motte) ;
- `terre_pluie` (terre qui retombe en grêle) ;
- `benne` (choc dans une benne métallique) ;
- `pot_terre` {f} (terre cuite qui claque) ;
- `bois` (bois qui claque) ;
- `souffleur` {d} ;
- `feuilles` {d} (tourbillon de feuilles sèches) ;
- `vitre_retire` (clip qui saute, verre qui glisse) ;
- `verre_benne` (vitre jetée dans le bac : fracas court) ;
- `verre_lot` {n} (rafale de vitres jetées) ;
- `porte_tombe` ;
- `benne_part` (benne qui racle puis tombe dans le vide) ;
- `toc`.

**m2** :
- `ponceuse` {d} (bourdon de ponceuse orbitale et grain qui frotte le métal) ;
- `poussiere` ;
- `brosse_eau` {d} (brosse et mousse sur la brique) ;
- `goutte` ;
- `pot_ouvre` (couvercle qui saute) ;
- `trempe` (pinceau qui plonge : « glop ») ;
- `pinceau` {d} (poils qui glissent, doux) ;
- `pot_ferme` ;
- `toc`.

**m3** :
- `vitre` {f} (vitre qui se pose et tinte) ;
- `clip` ;
- `vitre_lot` {n} ;
- `mastic` {d} (pistolet à mastic : clic de détente et cordon qui pousse) ;
- `spray` (pschit de pulvérisateur) ;
- `mousse` {d} (pétillement de mousse) ;
- `raclette` {d} (coup HÉROS 2 : couinement caoutchouc sur verre mouillé) ;
- `goutte` ;
- `brillance` ;
- `faitage` (fonte qui se pose : clac métallique) ;
- `epi` (tintement de l'épi).

**m4** :
- `charniere` ;
- `porte` (porte vitrée qui se ferme) ;
- `loquet` ;
- `bac_bois` ;
- `terre` {d} (terreau qui coule, grains) ;
- `pop` {f} ;
- `pousse` (bruissement de feuillage qui pousse) ;
- `pot_terre` {f} ;
- `arrosoir` {d} ;
- `poele` (fonte posée, sourd) ;
- `tuyau` {f} ;
- `buche` ;
- `tapis` (tapis qui se déroule et claque) ;
- `table` ;
- `chaise` ;
- `tasse` {f} (porcelaine) ;
- `theiere` ;
- `pas_pierre` {f} (pierre posée dans la pelouse) ;
- `lanterne` ;
- `guirlande_pose` {n} ;
- `couronne` (grelot).

**m5** :
- `neige` (une seule fois) ;
- `poele_allume` (allumette et souffle) ;
- `feu_on` (feu continu jusqu'à la fin) ;
- `interrupteur` ;
- `guirlande_allume` {d} ;
- `ampoule` {f} ;
- `bourdon` ;
- `lanterne_allume` ;
- `neige_pose` (petite tape de neige) ;
- `theiere_vapeur` {d} (frémissement doux).

**Intégrateur** (déjà émis par `scene4.js`, ne pas répéter) : `coupe` (changement de plan, ignoré par le son). Les ambiances sont dans `META.amb` :
- `pluie` : courbe [t, gain], bruine sur le verre et les feuilles ;
- `vent` : courbe [t, gain] ;
- `oiseaux` : instants de petits chants (mésange, rouge-gorge), jamais une mélodie.
