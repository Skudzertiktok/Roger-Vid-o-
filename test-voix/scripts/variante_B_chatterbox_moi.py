"""Variante B : voix « Moi » clonée avec Chatterbox Multilingual (Resemble AI, MIT) sur CPU."""
import time
from chatterbox.mtl_tts import ChatterboxMultilingualTTS
from commun import ICI, PHRASES, assembler, bilan

try:  # V3 (dépôt GitHub) ; la version PyPI 0.1.7 ne connaît que from_pretrained(device) = multilingue V2
    model = ChatterboxMultilingualTTS.from_pretrained(device="cpu", t3_model="v3")
except TypeError:
    model = ChatterboxMultilingualTTS.from_pretrained(device="cpu")
t0 = time.time()
morceaux = [model.generate(p, language_id="fr", audio_prompt_path=str(ICI / "ref_moi.wav")).squeeze(0).numpy()
            for p in PHRASES]
bilan("B_moi_chatterbox", assembler(morceaux, model.sr), model.sr, time.time() - t0, ICI / "B_moi_chatterbox.mp3")
