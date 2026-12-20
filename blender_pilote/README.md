# Pilote Blender pour Roger (20 déc. 2026)

Essai demandé par le propriétaire : refaire les vidéos de Roger dans Blender pour une image de meilleure qualité,
avec la rétention comme critère. Pilote : les 13,6 premières secondes de « Ta porte grince la nuit ? » (vidéo du
18 déc.), avec la même voix, les mêmes mots et le même habillage que la version actuelle.

- `bl/roger.py` : Roger construit par le code (bpy) ; `poser()` règle position, buste, tête, bouche, paupières,
  sourcils et bras pour chaque image.
- `bl/decor_porte.py` : couloir, parquet, porte en chêne, gonds en laiton, lumières de jour et de nuit.
- `bl/episode_grince.py` : plans (un changement toutes les 1,5 à 3 s au début), synchro des lèvres sur les temps des
  mots (`moteur/w_grince.py` de la branche claude/pilotage), clignements ; rendu EEVEE image par image et points 2D
  des gonds pour l'habillage.
- `compose_grince.py` : textes, pastilles et sous-titres avec `moteur/ov.py` (branche claude/pilotage), son de la
  vidéo d'origine, et vidéo de comparaison côte à côte.

Installation (Ubuntu) : `apt-get install -y blender libegl1 libegl-mesa0 libgl1-mesa-dri libgbm1` (Blender 4.0, rendu
logiciel par EGL, sans carte graphique). Copier `ov.py`, `w_grince.py` (et leurs dépendances) de `moteur/` sur
claude/pilotage dans `blender_pilote/moteur/`.

Commandes :
- `blender -b -noaudio --python bl/episode_grince.py -- rendu 0 13.6 1 67`
- `python3 compose_grince.py rendu porte_origine.mp4 pilote.mp4 comparaison.mp4`

Mesures (4 cœurs, sans carte graphique, 720×1280 agrandi en 1080×1920) : environ 3,4 s par image, soit environ
50 min pour 30 s de vidéo et 1 h 40 pour 60 s. Cycles (le moteur photoréaliste) prend environ 70 s par image : inutilisable ici.
