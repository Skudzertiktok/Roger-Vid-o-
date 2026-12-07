# Moteur 3D des Chantiers De Roger

Rendu 3D low-poly maison (Python : numpy + Pillow, ffmpeg). Aucun service payant.

- `eng.py` : moteur (maillages, caméra, éclairage, rendu par tri de profondeur).
- `assets.py` : Roger (`roger(pose)`), accessoires, décors (salon, jardin).
- `set_bed.py` (chambre + fenêtre ouvrante), `set_ext.py` (façade + robinet, tuyau en coupe, cave).
- `ov.py` : textes, pastilles, sous-titres, icônes. `aud.py` : bruitages et musique synthétisés.
- `epcore.py` : noyau commun des épisodes (sous-titres, rendu parallèle, son, `make_bed_video`).
- `ep_rad.py`, `ep_buee.py`, `ep_robinet.py` : épisodes (plans `SHOTS`, bruitages `sfx`), temps des mots dans `w_*.py`.
- `ep_bois.py` : épisode 1 (ancien modèle autonome).

Commandes (depuis ce dossier) :
- Planche de contrôle : `RW=540 SS=1 python3 ep_rad.py stills 1.0,9.5,30.0 /tmp/planche.png`
- Vidéo sans voix : `FPS=30 SS=2 PRESET=medium POOL=2 PARTS=10 python3 ep_rad.py video none.mp3 x.mp4` (écrit `tmp_ep_rad_video.mp4`)
- Vidéo avec voix : `python3 ep_rad.py mux voix.mp3 final.mp4`
- Base sans voix (bruitages + musique) : `python3 -c "import epcore; epcore.make_bed_video('ep_rad','base.mp4')"`
