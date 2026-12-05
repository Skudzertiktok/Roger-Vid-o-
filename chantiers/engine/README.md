# Les Chantiers de Roger — moteur 3D

Vidéos « avant → après » en 3D faites par le code, sans voix, avec des bruitages ASMR synthétisés (aucune banque de sons, aucune IA).

- `index.html` + `scene.js` : la scène Three.js, rendue image par image avec `renderAt(t)`.
- `render.mjs` : rendu dans Chromium sans écran (Playwright).
- `sfx.py` : bruitages fabriqués d'après `events.json` (numpy + scipy).

```bash
npm install
node render.mjs preview 1,20,40,60      # aperçus dans preview/
node render.mjs frames 30 4             # images dans frames/ + events.json
python3 sfx.py events.json 62.5 sons.wav
ffmpeg -framerate 30 -i frames/f_%05d.jpg -i sons.wav -map 0:v -map 1:a -c:v libx264 -crf 18 -pix_fmt yuv420p \
  -af "acompressor=threshold=-20dB:ratio=2.5:attack=8:release=150,alimiter=limit=0.85,loudnorm=I=-14:TP=-1.5:LRA=11" \
  -c:a aac -b:a 192k -shortest video.mp4
```
