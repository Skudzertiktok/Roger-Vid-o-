# Épisode 9 — « ÉCOLE ABANDONNÉE → BIBLIOTHÈQUE D'HIVER »

Fichier final : videos/Chantier_20261212_ecole-bibliotheque.mp4 (branche claude/videos).

## Idée
Copie adaptée de l'épisode 8 (même bâtiment à pignon, mêmes actes) :
- accroche : vieux panneau bleu « ÉCOLE » délavé sur son mât rouillé qui s'abat vers la caméra (0,3 → 0,95 s) ;
- ruine : vieux pupitres d'écolier (plateau incliné, banc, pieds en fonte) et tableau noir renversé → benne, vieux préau effondré ;
- m6 : préau neuf « bien solide » (13,75), clocheton blanc avec sa cloche posé sur le faîtage après le toit neuf (carillon), grande
  étagère à livres sous le préau, enseigne « LIVRES » allumée en néon (53,4).

## Chaîne
```bash
cd chantiers/engine
SCENE=scene9.js OUT=ep09 node render.mjs frames 30 2
python3 sfx9.py ep09
python3 vo_mix9.py ep09 <voix.wav> <voix_words.json> <script.txt>
./encode.sh ep09 ep09/brut.mp4
ffmpeg -i ep09/brut.mp4 -c:v libx264 -crf 21 -maxrate 2.9M -bufsize 5.8M -preset slow -c:a copy ep09/brut2.mp4
python3 ../../moteur/loudfix.py ep09/brut2.mp4 Chantier_20261212_ecole-bibliotheque.mp4
```

## Code (dans chantiers/engine)
- `scene9.js` : scene8.js avec le titre « ÉCOLE ABANDONNÉE / → BIBLIOTHÈQUE D'HIVER » et les modules de ep9/.
- `ep9/m1_ruine.js` : panneau ÉCOLE (texture canvas) au lieu du panneau rond ; pupitres + tableau noir au lieu des pompes.
- `ep9/m6_auvent.js` : enseigne LIVRES, étagère à livres, clocheton + cloche qui se balance.
- `sfx9.py`, `vo_mix9.py` : copies de l'épisode 8 (CUES identiques, pas de 2e génération au départ).
