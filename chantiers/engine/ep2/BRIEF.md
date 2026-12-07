# Épisode 2 — brief commun à tous les agents

**Projet.** Chaîne TikTok « Les Chantiers de Roger », format vertical 1080×1920, 62,5 s, 30 i/s.
Le principe : un lieu abandonné est rénové en accéléré, sans voix, avec seulement des bruitages ASMR très satisfaisants, et une fin cosy.
Tout est fait par le code :
- 3D low-poly en flat shading avec Three.js r0.187, rendue image par image dans Chromium sans écran (SwiftShader) ;
- sons synthétisés en Python avec numpy et scipy.

Aucun personnage : les outils et les pièces bougent tout seuls.

**Épisode 2 : « PISCINE ABANDONNÉE → BAIN NORDIQUE ».** Le storyboard retenu est le concept 0 de `/tmp/claude-0/s/757257815735/scratchpad/ep2_concepts.json`. Lis les beats de ta fenêtre en entier (champs visual, camera, sounds). Le même fichier contient les deux autres concepts (moulin, phare) et l'avis des juges.

Repères visuels :
- épisode 1 terminé : `/tmp/claude-0/s/757257815735/scratchpad/chantier/final_sheet.jpg` (une image toutes les 5 s) ;
- blockout de l'épisode 2 : `/tmp/claude-0/s/757257815735/scratchpad/ep2_proto/blockout/sheet3.jpg`, `sheet2.jpg`, `sheet4.jpg`.

## Fichiers (dossier `/tmp/claude-0/s/757257815735/scratchpad/chantier`)

| fichier | rôle | droits |
|---|---|---|
| `core.js` | outils, rendu, `anim()`, ciel, `pine()`, caméra | **lecture seule** |
| `ep2/layout.js` | CONTRAT : coordonnées, palette, horaires partagés, registre `SH`, aides `skinMat`/`cutPlane`/`setCut`/`softTex`/`pointLight` | **lecture seule** |
| `scene2.js` | intégrateur : île percée, coque béton du bassin, sapins, arbre mort, nuages, ciel/soleil, canard, caméra (`SHOTS`), compteur, chargement des modules | **lecture seule** |
| `ep2/m1_avant.js` … `ep2/m5_nuit.js` | un module par acte | **tu ne modifies que le tien** |
| `sfx2.py` | sons de l'épisode 2 | agent son uniquement |

Ne touche jamais à `scene.js`, `sfx.py` ni `index.html` (épisode 1). Ne modifie pas non plus `render.mjs`.

## Interface d'un module

```js
export function build() { setSeed(N); /* construit tout, une seule fois, et déclare les sons avec ev() */ }
export function update(t) { /* PURE fonction de t : place, montre, cache, colore */ }
export function link() { /* optionnel : appelé après tous les build(), pour lire SH */ }
```

À chaque image, `scene2.js` règle d'abord le ciel, le soleil et l'herbe. Il appelle ensuite `update(t)` de chaque module, puis `updItems(t)` (registre `anim()`), puis le canard, puis la caméra.

## Règles impératives

1. **Déterminisme.** Les 4 onglets du navigateur rendent les images dans le désordre.
   - `renderAt(t)` ne garde aucun état d'une image à l'autre : pas d'intégration image par image, uniquement des formules fermées en t.
   - Le hasard ne vient que de `R()` au build (après `setSeed(N)` en tête de `build()`) ou de `hr(i,j,k)` dans `update(t)`.
   - Jamais de `Math.random`, `Date` ni `performance.now`.
2. **`anim()`** réinitialise position, rotation et échelle de l'objet à chaque image avant d'appliquer son effet. Un objet est donc piloté soit par `anim()`, soit par ton `update(t)`, jamais par les deux.
3. **Sons.** Appelle `ev(t, nom, champs)` au build uniquement, avec les noms du tableau ci-dessous.
   - Champs possibles : `v` (gain, 1 par défaut), `d` (durée en s d'un son continu), `f` (hauteur en Hz d'un coup accordé), `n` (nombre).
   - Si un nom te manque vraiment, invente-le et décris sa synthèse dans ton rapport.
   - Le gestionnaire `anim()` peut aussi émettre des sons (`sIn`/`sOut`).
4. **Performance (SwiftShader).** Le budget est d'environ 1 s par image pour toute la scène.
   - Particules en `InstancedMesh` (aides `instanced()` et `dummy` de core). Mets à jour les matrices seulement pendant tes fenêtres actives ; sinon fige-les ou mets `count = 0`.
   - Budget de `PointLight` : m1, m2, m3 = 0 ; m4 = 2 ; m5 = 4. Crée-les au build à intensité 0 (`pointLight()` de layout), jamais avec `castShadow`.
   - Pas d'ombres portées pour les petits objets ni les particules.
5. **Style.** Low-poly en flat shading : utilise `M()` de core (MeshStandardMaterial) et des formes simples avec un peu de `jit()`. Couleurs de la palette `COL`.
   - Les peaux coplanaires sont décalées de 4 à 6 mm, avec `skinMat()` et `polygonOffset`.
   - Ordre des transparents (`renderOrder`) : 1 voile, 2 eau, 3 vapeur, 4 neige.
6. **Caméra.** Elle appartient à l'intégrateur : lis `SHOTS` dans `scene2.js` pour savoir ce qui est cadré pendant ta fenêtre.
   - L'image est décalée vers le bas (`setViewOffset`) pour passer sous le titre et la pastille « JOUR n », qui couvrent environ le quart haut.
   - Chaque action doit se voir et se comprendre en taille téléphone dans le plan qui la couvre. Sinon, déplace ou retarde ton objet dans ta fenêtre, et signale une suggestion de caméra dans ton rapport.
7. **Objets présents dès le départ.** Ceux de ton module (état « avant ») doivent être réussis dès l'image 0 : c'est l'accroche.
8. **Le canard** est piloté par `scene2.js` (positions dans `DUCK`) : ne le construis pas et ne le bouge pas. Tu peux lire `SH.duck`.

## Tester

```bash
cd /tmp/claude-0/s/757257815735/scratchpad/chantier
rm -rf wk_m1/preview
SCENE=scene2.js MODS=m1 OUT=wk_m1 node render.mjs preview 0.3,1,2.2,3.5,5.5,7,9,10.6
python3 sheet.py wk_m1/preview wk_m1/sheet.jpg 4      # planche contact, à regarder avec l'outil Read
```

- `MODS=m1` ne charge que ton module plus le décor commun. Tu peux en charger plusieurs (`MODS=m2,m3`) si tu dépends d'un autre et qu'il fonctionne déjà.
- Utilise ton propre dossier `OUT=wk_<module>`.
- Les erreurs de la page s'affichent avec `[page]` ou `[page error]` : il en faut zéro.
- Une image prend environ 1 s. Regarde tes images et itère jusqu'à ce que ce soit beau, lisible et sans défaut (scintillement, objet qui flotte ou traverse, trou, pièce mal alignée).

## Noms de sons autorisés

**m1** : `casse` (planche qui se brise), `bloup` (objet qui tombe dans l'eau), `plongeoir` (vibration grave du plongeoir), `grince_panneau`, `plic` (goutte), `bache` (déchirure et claquement de bâche), `sortie_eau` (objet sorti de l'eau, avec écoulement), `caddie` (cliquetis grillagé et roulette), `chaine` (chaîne qui se tend), `bonde` (bonde arrachée, THWOCK et grosse bulle), `tourbillon`{d} (gargouillis continu), `slurp` (dernières gorgées), `raclette` (poussée humide et couinement de caoutchouc), `siphon` (gargouillis et glouglou), `deboulonnage` (4 boulons qui grincent puis tintent), `clang`{f}, `grillage` (grillage qui s'enroule), `tole` (tôle qui claque).

**m2** : `grattoir` (passe de racloir), `pele` (longue bande de peinture qui s'arrache), `burin`, `tesson` (morceau de carrelage qui tombe et tinte), `truelle` (petite truelle de rejointoiement), `enduit` (longue glisse lisse), `carreau`{n,v} (accord de n clics de carrelage dans la vague), `clic`{f} (un carreau du domino mural), `joint` (taloche caoutchouc), `eponge`, `essorage`, `couic` (frottement propre qui couine), `ting`{f} (étincelle de propreté).

**m3** : `feuilles` (râteau dans les feuilles sèches), `souffle` (tas de feuilles qui s'envolent), `beton` (dalle cassée qui saute), `dalle`{f} (margelle en pierre qui se pose, accordée), `echelle` (échelle chromée qui s'enclenche), `galets`{d} (versement de galets), `robinet` (vanne qui grince puis claque), `remplissage`{d} (remplissage du bassin, hauteur qui monte), `clapotis`, `plic`.

**m4** : `poutre` (chocs lourds des berceaux), `douve`{f} (douve du tonneau qui s'emboîte, accordée), `cle` (douve finale, coup HÉROS, le plus fort), `toc`, `cliquet` (cerclage serré au cliquet), `vitre`, `loquet`, `scotch` (film de protection arraché), `ponceuse`{d}, `huile` (chiffon huilé), `fonte` (poêle en fonte qui atterrit, coup HÉROS 2), `tuyau_cuivre`, `pierre`{f} (pierre de sauna dans le panier métal), `hache` (bûche fendue), `buche`, `porte_fonte`, `allumette`, `feu_on` (feu continu jusqu'à la fin), `vapeur` (eau sur les pierres chaudes : grésillement et vapeur).

**m5** : `serviette`, `boule`{f} (boule de Noël en verre), `etoile` (scintillement de l'étoile), `lanterne`, `couronne` (sapin et grelot), `clips`, `pop` (ampoule qui s'accroche), `carillon`{n}, `projecteur` (relais, ronronnement et scintillement : la piscine s'allume), `meche` (mèche de bougie), `guirlande` (tintements des ampoules en cascade), `interrupteur`, `bulles_on` (bain bouillonnant continu jusqu'à la fin), `neige` (le monde devient feutré), `neige_vague` (vague de neige : fwoomp et scintillement), `flump` (paquet de neige), `glace` (stalactite de glace qui se forme : « pew » dispersif), `plic`.

**Intégrateur** (déjà émis par `scene2.js`, ne pas répéter) : `pouic` (canard), `plouf` (canard dans le bain, 51,6 s), `coupe` (changement de plan, ignoré par le son).
