# Épisode 3 — brief commun à tous les agents

**Projet.** Chaîne TikTok « Les Chantiers de Roger », format vertical 1080×1920, 62,5 s, 30 images/s.
Principe : un lieu abandonné est rénové en accéléré, avec des bruitages ASMR très satisfaisants et une fin cosy.
Tout est fait par le code :
- 3D low-poly en flat shading avec Three.js r0.187, rendue image par image dans Chromium sans écran (SwiftShader) ;
- sons synthétisés en Python (numpy + scipy).

Aucun personnage : les outils et les pièces bougent tout seuls.

**Épisode 3 : « UN PHARE ABANDONNÉ → REFUGE D'HIVER ».** Le storyboard est le concept 2 (« Le Phare d'Hiver ») de
`/tmp/claude-0/s/757257815735/scratchpad/ep2_concepts.json` (clé `concepts[2]`).
- Lis EN ENTIER les beats de ta fenêtre (champs `action`, `visual`, `camera`, `sounds`), plus `risks` et `ending`.
- Les juges (clé `judges`) ont noté deux défauts à éviter :
  - trop de « mélodie » : garde les notes, mais ce sont des bruitages, pas une musique ;
  - des répétitions de l'épisode 1 : soigne ce qui est propre au phare (pierre, scotch, verre, cuivre, faisceau).

**DATE LIMITE STRICTE : 14:20 UTC** (vérifie avec `date -u`).
- À 13:40 UTC, ton module doit être complet, sans erreur, et tous ses beats doivent être visibles.
- Ensuite seulement, peaufine.
- À 14:20 UTC, arrête-toi et rends ton rapport, même s'il reste des détails.
- Le rendu final de l'épisode part juste après : un module en retard bloque toute la vidéo.

Repères visuels :
- épisode 2 (même moteur, même style), une planche de 38 images : `/tmp/claude-0/s/757257815735/scratchpad/chantier/ep2_int/sheet.jpg` ;
- cadrages de l'épisode 3 sur maquette grise : `/tmp/claude-0/s/757257815735/scratchpad/chantier/wk3_base/sheet.jpg`.
  ATTENTION : certaines caméras ont changé depuis cette planche ; la référence, c'est `SHOTS` dans `scene3.js`.

## Fichiers (dossier `/tmp/claude-0/s/757257815735/scratchpad/chantier`)

| fichier | rôle | droits |
|---|---|---|
| `core.js` | outils, rendu, `anim()`, ciel, `pine()`, `island()`, caméra | **lecture seule** |
| `ep3/layout.js` | CONTRAT : coordonnées, rayon du fût `rAt(y)`, `onFacet()`, `towerShellGeo()`, palette `COL`, horaires `YB`/`YW`/`YR`/`DOME_PATH`, registre `SH`, aides | **lecture seule** |
| `scene3.js` | intégrateur : île, mer animée + écume, îlot, sapins, socle, renfoncements porte/w1/w2, ciel, caméra (`SHOTS`), compteur, chargement des modules | **lecture seule** |
| `ep3/m1_ruine.js` … `ep3/m5_nuit.js` | un module par acte | **tu ne modifies que le tien** |
| `sfx3.py` | sons de l'épisode 3 | agent son uniquement |

Ne touche jamais à `scene.js`, `scene2.js`, `ep2/`, `sfx.py`, `sfx2.py`, `index.html` ni `render.mjs`.
`ep3/m0_blockout.js` est une maquette grise de contrôle, jamais chargée par défaut : ne t'en sers pas.

**Le contrat prime sur le storyboard.** Quand `ep3/layout.js` ou `scene3.js` diffère du storyboard, suis le contrat. Écarts notables :
- le petit sapin décoré est à **(1.2, 2.3)**, à droite de la porte (et non à gauche) ;
- banc (1.85, 1.0, 1.25), poteau d'amarrage (2.55, 1.0, 0.35) ;
- cadre de boucle et cadre de fin : pos (12.9, 11.04, 21.82), cible (0, 5.3, 0) ;
- le plan S3 (brosse puis pistolet) tourne de θ −15° à +10°, à un rayon de 7.0 ;
- seulement 3 gros rochers sur l'îlot : leurs positions sont dans `SH.boulders`.

## Interface d'un module

```js
export function build() { setSeed(N); /* construit tout, une seule fois, et déclare les sons avec ev() */ }
export function update(t) { /* PURE fonction de t : place, montre, cache, colore */ }
export function link() { /* optionnel : appelé après tous les build(), pour lire SH */ }
```

À chaque image, `scene3.js` :
1. règle le ciel, le soleil, la mer, l'écume, l'herbe et la neige au sol ;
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
   - `updItems` cache un objet avant son temps `in`. Un objet présent dès le départ puis animé (pierres tombées, dôme couché) utilise `kind: "custom"` avec `in: 0`, ou il est piloté directement dans `update(t)`.
3. **Sons.** Appelle `ev(t, nom, champs)` au build uniquement, avec les noms de ton module (tableau plus bas).
   - Champs possibles : `v` (gain, 1 par défaut), `d` (durée en s d'un son continu), `f` (hauteur en Hz d'un coup accordé), `n` (nombre).
   - Si un nom te manque vraiment, invente-le et décris sa synthèse dans ton rapport.
4. **Performance (SwiftShader).** Le budget est d'environ 1 s par image pour toute la scène.
   - Particules en `InstancedMesh` (aides `instanced()` et `dummy` de core). Mets à jour les matrices seulement pendant tes fenêtres actives ; sinon fige-les ou mets `count = 0`.
   - Budget de `PointLight` : m3 = 1 (lumière bleue de la soudure) ; m5 = 5 ; tous les autres = 0. Crée-les au build à intensité 0 avec `pointLight()` de layout, jamais avec `castShadow`.
   - Pas d'ombres portées pour les petits objets ni les particules (`castShadow = false`).
   - Les matériaux à plans de coupe (`clippingPlanes`) se créent au build, jamais en cours de rendu.
5. **Style.** Low-poly en flat shading : utilise `M()` de core (MeshStandardMaterial) et des formes simples avec un peu de `jit()`.
   - Couleurs de la palette `COL`.
   - Toutes les coques du fût utilisent `towerShellGeo()` (12 segments, `thetaStart −π/12`, rayon `rAt(y)`) avec les décalages `DR` (blanc +.03, rouge +.045, scotch +.06, renfoncements +.075, cadres et guirlande +.10).
   - Pour plaquer un objet sur une facette, utilise `onFacet(obj, θ, y, décalage)`. Angle : `x = r·sin θ`, `z = r·cos θ` ; la porte est à θ = 0.
   - Ordre des transparents (`renderOrder`) : 1 vitres, 2 brume/vapeur, 3 neige, 4 faisceau.
6. **Caméra.** Elle appartient à l'intégrateur : lis `SHOTS` dans `scene3.js` pour savoir ce qui est cadré pendant ta fenêtre.
   - L'image est décalée vers le bas (`setViewOffset`) : la cible de la caméra apparaît à environ 61 % de la hauteur.
   - Le titre et la pastille « JOUR n » couvrent environ les 25 % du haut.
   - Chaque action doit se voir et se comprendre en taille téléphone dans le plan qui la couvre. Sinon, déplace ou retarde ton objet dans ta fenêtre, et propose un réglage de caméra dans ton rapport.
7. **Objets présents dès le départ.** Ceux de ton module (état « avant », ruine) doivent être réussis dès l'image 0 : c'est l'accroche.

## Répartition et registre `SH`

Déjà fourni par `scene3.js` :
- `SH.seaMat`, `SH.sea`, `SH.hillMat`, `SH.grassMat` (herbe de l'îlot, blanchie par la neige), `SH.islTopMat` ;
- `SH.rimRocks` et `SH.boulders` : tableaux `{x, y, z, r, mesh}`, où `y` est le dessus ;
- `SH.pines` (groupes ; `userData.cones` = les 3 cônes) et `SH.smallPine` (le dernier sapin) ;
- `SH.plinth`, `SH.plinthMat`, `SH.darkMat` ;
- `SH.doorRecess`, `SH.winRecess.w1`, `SH.winRecess.w2`.

| module | fenêtre | contenu |
|---|---|---|
| **m1_ruine** | 0 → 9.6 | Couronne maçonnée 4.6 → 7.4 : 26 pierres présentes, 14 tombées au sol qui reviennent en vol, 57 neuves en spirale. Pierre qui tombe à 0.30 (accroche). Vague qui gifle les rochers à 1.45 (écume). Pied-de-biche et 5 planches clouées (porte, w1, w2). Épave grise qui glisse et coule (4.6 → 5.6). Truelle. Renfoncements w3 et w4 qui apparaissent à 9.4. Bouffées de mortier. |
| **m2_facade** | 9.6 → 22.4 | Vieille coque 1.4 → 4.6 en double (sale + propre, présente dès 0, avec les décalques de traînées et de mousse). Brosse métallique (`YB`) avec éclats et mottes de mousse. Coque blanche 1.4 → 7.4 et pistolet airless (`YW`) avec brume. 5 anneaux de scotch avec rouleau. 3 coques rouges et bombe (`YR`) avec brume rouge. Arrachage du scotch (20.68 → 22.0). |
| **m3_lanterne** | 22.4 → 36.2 | Consoles, plancher de galerie, 24 balustres, main courante. Soudure : torche, étincelles, 1 PointLight bleue. Base de la lanterne, montants, lentille de Fresnel (5 anneaux), ampoule, 8 vitres, anneau du haut. Dôme : présent dès 0, couché en `DOME_LYING`, double vert-de-gris / cuivre. Polisseuse et éclats de brillance. Potence, corde et treuil ; hissage suivant `DOME_PATH` + balancement ; BONG à 35.7. Boule et girouette (36.0) ; girouette qui tourne de +40° à 48.6. |
| **m4_finitions** | 36.2 → 46 | 4 cadres de fenêtres avec intérieurs en CanvasTexture. Porte : glissement puis rotation de fermeture. Poignée, 2 marches, 2 lanternes murales, tuyau de poêle (θ −90°), banc. Guirlande hélicoïdale (fil + 36 ampoules) et couronne. Poteau d'amarrage et barque rouge qui tombe dans la mer et danse (corde, éclaboussure, rond). Boules et étoile du petit sapin. Chapeaux de neige (44.5 → 46.2) sur rochers, gros rochers, sapins, plancher de galerie, sommet du dôme, banc et rebord du socle. |
| **m5_nuit** | 44 → 62.5 | Neige qui tombe : InstancedMesh, 0 → 140 flocons entre 44 et 46, 300 à 50, 480 à 55. Fumée du tuyau dès 46.9. Stalactites sous la galerie (47.4 → 48.35). Allumage : disjoncteur 50.3, scintillements, lentille pleine à 50.75, faisceau à 51.0 qui tourne, flocons réchauffés dans le faisceau, éclat quand un faisceau vise la caméra (et à 62.3, sur le cadre de boucle). Fenêtres w1 → w4 qui s'allument, puis lanternes de porte, chenillard de la guirlande, boules et étoile, lanterne de la barque à 55.6. Lumières : 5 PointLight. |
| **son (sfx3.py)** | tout | Copie `sfx2.py` en `sfx3.py` et ajoute les nouveaux noms ; ambiances `META.amb` (vent, vagues, goélands). |

Clés `SH` que chaque module DOIT déposer au build, pour que les autres puissent les lire :
- **m2** : `SH.whiteMat`, `SH.redMat` (et `SH.oldShell` si utile).
- **m3** : `SH.galleryFloor` (mesh), `SH.lensMat`, `SH.bulbMat`, `SH.paneMat` (matériau des 8 vitres), `SH.lantern` (groupe), `SH.dome` (groupe du dôme, en pose finale après 35.7), `SH.vane`.
  - m3 fixe l'émissif de base de ces matériaux au build et n'y touche plus ensuite. C'est m5 qui pilote leur `emissiveIntensity` à partir de 50.3.
- **m4** :
  - `SH.winGlassMats` (tableau [w1, w2, w3, w4] ; émissif .12 posé au build) ;
  - `SH.doorLanternMats` (tableau), `SH.garlandBulbMats` (tableau de 36 matériaux, ordre du haut vers le bas), `SH.baubleMats`, `SH.starMat`, `SH.boatLanternMat`, `SH.wreathMat` ;
  - `SH.pipeTop` (`THREE.Vector3` du chapeau du tuyau, pour la fumée), `SH.boat` (groupe), `SH.bench`.
  - Émissif de tous ces matériaux à 0 au build (sauf les vitres, à .12) ; m4 n'y touche plus ensuite.
- **m5** pilote chaque image l'`emissiveIntensity` de tous les matériaux ci-dessus (lentille, ampoule, vitres de la lanterne, fenêtres, lanternes, guirlande, boules, étoile, barque) à partir de 50.3. Personne d'autre ne les modifie en `update`.

## Tester

```bash
cd /tmp/claude-0/s/757257815735/scratchpad/chantier
rm -rf wk3_m1/preview
SCENE=scene3.js MODS=m1 OUT=wk3_m1 node render.mjs preview 0.3,1,2.2,3.5,5.5,7,9,9.5
python3 sheet.py wk3_m1/preview wk3_m1/sheet.jpg 4      # planche contact, à regarder avec l'outil Read
```

- `MODS=m1` charge seulement ton module avec le décor commun. Tu peux en charger plusieurs (`MODS=m1,m2`) si tu dépends d'un autre et qu'il fonctionne déjà.
- Les autres agents écrivent leurs modules EN MÊME TEMPS que toi : un module voisin peut être un stub ou cassé. Teste surtout le tien seul.
- Utilise ton propre dossier `OUT=wk3_<module>`.
- Les erreurs de la page s'affichent avec `[page]` ou `[page error]` : il en faut zéro.
- Une image prend 1 à 3 s, car la machine (4 cœurs) est partagée entre plusieurs agents et un rendu. Rends peu d'images à la fois (8 à 16), regarde-les et itère jusqu'à ce que ce soit beau, lisible et sans défaut (scintillement, objet qui flotte ou traverse, trou, pièce mal alignée).

## Noms de sons autorisés

Champs entre accolades = paramètres utiles. Un nom sans précision est un coup court.

**m1** :
- `pierre_chute` (bascule, gros choc, rebond, roulement : la pierre de l'accroche) ;
- `vague_choc` ;
- `pied_de_biche` (clou qui crisse puis craque) ;
- `planche_chute` ;
- `craque` (bois qui casse) ;
- `barque_racle` (coque qui racle les rochers) ;
- `plouf` ;
- `bulles` {d} ;
- `envol` (souffle d'une pierre qui décolle) ;
- `pierre` {f} (clac de pierre accordé) ;
- `mortier` (bouffée de mortier) ;
- `truelle` ;
- `toc`.

**m2** :
- `brosse` {d} (perceuse et brosse métallique, grain qui gratte) ;
- `mousse` (motte de mousse qui saute) ;
- `gachette` ;
- `pistolet` {d} (sifflement airless fin et pompe à 3,2 Hz) ;
- `scotch_pose` ;
- `bombe_secoue` (bille qui cliquette) ;
- `bombe` {d} (pschitt d'aérosol, clics de valve) ;
- `scotch_arrache` (coup HÉROS 1 : arrachage collant qui accélère et finit en claquement) ;
- `eclat` (petits éclats qui tombent).

**m3** :
- `console` (choc fer) ;
- `plancher_fer` (gros disque en fer qui claque) ;
- `barreau` {f} (tintement de balustre) ;
- `rampe` (anneau qui sonne longtemps) ;
- `soudure` {d} ;
- `tole` ;
- `montant` (tic métallique) ;
- `lentille` {f} (carillon de cristal) ;
- `clignote` ;
- `vitre_note` {f} (vitre qui se pose et tinte) ;
- `mastic` ;
- `polisseuse` {d} ;
- `brillance` ;
- `potence` ;
- `corde` ;
- `cliquet` {d} (treuil à cliquet ; d = durée) ;
- `grince` (bras qui pivote) ;
- `dome_bong` (coup HÉROS 2, le plus fort de la vidéo) ;
- `girouette` ;
- `girouette_grince`.

**m4** :
- `fenetre` ;
- `toc` ;
- `charniere` ;
- `porte` (porte qui se ferme, sourd) ;
- `loquet` ;
- `poignee` ;
- `marche` (pierre et gravier) ;
- `lanterne` ;
- `poele` (tuyau qui tinte) ;
- `poutre` (banc qui tombe) ;
- `guirlande_pose` {n} (clips en spirale) ;
- `couronne` (grelot) ;
- `petit_plouf` ;
- `pop` ;
- `etoile` ;
- `neige_pose` (petite tape de neige).

**m5** :
- `poele_allume` ;
- `feu_on` (feu continu jusqu'à la fin) ;
- `glace` (stalactite qui pousse : « pew » cristallin) ;
- `disjoncteur` ;
- `bourdon` (ronronnement électrique qui reste jusqu'à la fin) ;
- `clignote` ;
- `corne_brume` (corne de brume, 2,6 s) ;
- `faisceau` (« whoom » grave à chaque passage du faisceau vers la caméra) ;
- `fenetre_allume` {f} ;
- `interrupteur` ;
- `guirlande_allume` {d} ;
- `etoile` ;
- `neige` (le monde devient feutré ; une seule fois) ;
- `barque_lanterne`.

**Intégrateur** (déjà émis par `scene3.js`, ne pas répéter) : `coupe` (changement de plan, ignoré par le son). Les ambiances sont dans `META.amb` :
- `vent` : courbe [t, gain] ;
- `vagues` : courbe [t, gain] ;
- `goelands` : instants des cris de goélands.
