# Claude et Léo : production automatique

Branche de travail de la routine quotidienne « Claude et Léo — production quotidienne » : trois épisodes par jour,
programmés dans Buffer pour le TikTok @claudeetleo à 12 h 30, 18 h 30 et 22 h 00 (heure de Paris).

- `moteur/` : le moteur des vidéos (copie du dépôt Skudzertiktok/claudeetleo au commit 6fd8e84, plus les polices
  libres, les bruitages fabriqués par le code et la voix locale). Voir `moteur/README.md`.
- `voix/` : les voix gratuites de Léo et de Claude (Qwen3-TTS sur le processeur, voix inventées). Voir `voix/README.md`.
- `pilotage/` : `playbook.md` (règles de la routine), `journal.md` (une ligne par vidéo), `guides/` (guides « PROMPT »).
- `mp4/` : vidéos programmées, servies à Buffer par leur URL raw ; `mp4/secours/` : vidéos de secours.

Cette routine ne touche pas aux branches de Roger (`claude/pilotage`, `claude/voix`, `claude/videos`).
