# Épisode 10 — « SCIERIE ABANDONNÉE → SAUNA NORDIQUE »

Fichier final : videos/Chantier_20261214_scierie-sauna.mp4 (branche claude/videos) : 62,6 s, 1080×1920, h264 + aac, 22,5 Mo, -14,2 LUFS.
Buffer : post 6b1f7f5d409ff95798b31039, 14 déc. 18 h.

## Idée (playbook du 13 déc. : transformations « j'aimerais y vivre », flash du résultat, question à choix au milieu)
Copie adaptée de l'épisode 9 (même bâtiment à pignon, mêmes actes et mêmes horaires) :
- flash de 0,5 s sur le résultat final (image de 56 s : nuit, neige, sauna illuminé) avant l'« avant » (`flash.py`) ;
- accroche : vieux panneau brun « SCIERIE » sur son mât rouillé qui s'abat (0,3 → 0,95 s) ; il part ensuite à la benne (index 17 ajouté à `order`,
  il restait couché au sol dans les épisodes 8 et 9) ;
- ruine : troncs grisés sur chevalets et vieille lame de scie circulaire rouillée → benne ;
- m6 : abri neuf « bien solide », grande pile de bûches sous l'abri (au lieu de l'étagère à livres), enseigne « SAUNA » en néon (53,4) ; clocheton retiré.

## Voix off (voix D, 12 répliques, 36,2 s, 673 s de calcul, 6 phrases régénérées)
Une vieille scierie… oubliée depuis quarante ans. / Les vieilles machines… direction la benne. / Un grand abri tout neuf… bien solide. /
Un bardage en bois… planche par planche. / Et un toit neuf… fini les fuites. / À la place du vieux portail… une grande baie vitrée. /
Écoute… la porte s'ouvre. / Un poêle, une terrasse… tu y dors, oui ou non ? / Une couronne, une lanterne… et deux tisanes chaudes. /
Il neige… allez, on allume. / Et regarde… le sauna s'illumine. / Et toi, une soirée sauna sous la neige : oui ou non ? Dis-le en commentaire.
Écarts restants (homophones, gardés) : « scierie → syrie », « poêle → poil », « la benne → laben ».

## Chaîne
```bash
cd chantiers/engine
SCENE=scene10.js OUT=ep010 node render.mjs frames 30 2     # 1875 images en 880 s (en parallèle des voix)
python3 sfx10.py ep010
python3 flash.py ep010 56.0 0.5
python3 vo_mix10.py ep010 <voix.wav> <voix_words.json> <script.txt>
./encode.sh ep010 ep010/brut.mp4                           # 38,2 Mo
ffmpeg -i ep010/brut.mp4 -c:v libx264 -crf 21 -maxrate 2.9M -bufsize 5.8M -preset slow -c:a copy ep010/brut2.mp4
python3 ../../moteur/loudfix.py ep010/brut2.mp4 Chantier_20261214_scierie-sauna.mp4
```
Attention : le dossier de sortie (ep010) doit être différent du dossier des modules (ep10).
