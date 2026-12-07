"""Contrôle sans écoute : similarité de locuteur (encodeur vocal de Chatterbox, cosinus) et F0 médiane (librosa pyin).
Usage : .vc/bin/python similarite_locuteur.py   (après les variantes A à D)"""
import json, librosa, numpy as np
from huggingface_hub import hf_hub_download
from chatterbox.models.voice_encoder import VoiceEncoder
from safetensors.torch import load_file
from commun import ICI

ve = VoiceEncoder()
ve.load_state_dict(load_file(hf_hub_download("ResembleAI/chatterbox", "ve.safetensors")))
ve.eval()
fichiers = {"ref_moi": "ref_moi.wav", "0": "0_ref_moi_elevenlabs.mp3", "A": "A_moi_qwen.mp3", "B": "B_moi_chatterbox.mp3",
            "C": "C_roger_design.mp3", "roger_ref": "roger_ref.wav", "D": "D_roger_clone.mp3"}
emb, f0 = {}, {}
for k, f in fichiers.items():
    w, _ = librosa.load(str(ICI / f), sr=16000)
    emb[k] = ve.embeds_from_wavs([w], sample_rate=16000)[0]
    p, voiced, _ = librosa.pyin(w, fmin=60, fmax=400, sr=16000)
    f0[k] = round(float(np.nanmedian(p[voiced])), 1)
cos = lambda a, b: round(float(np.dot(a, b) / np.linalg.norm(a) / np.linalg.norm(b)), 3)
res = {"f0_mediane_hz": f0,
       "similarite": {f"{a}~{b}": cos(emb[a], emb[b]) for a, b in
                      [("ref_moi", "A"), ("ref_moi", "B"), ("ref_moi", "C"), ("roger_ref", "D"), ("C", "D"), ("A", "D")]}}
(ICI / "mesures_similarite.json").write_text(json.dumps(res, ensure_ascii=False, indent=2))
print(json.dumps(res, ensure_ascii=False, indent=2))
