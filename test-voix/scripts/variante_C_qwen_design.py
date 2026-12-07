"""Variante C : voix « Roger » conçue avec Qwen3-TTS-12Hz-1.7B-VoiceDesign (seul modèle VoiceDesign publié, 1.7B).
3 essais ; garde celui dont la transcription s'écarte le moins du texte (puis le RTF le plus bas)."""
import json, shutil, time, torch
from qwen_tts import Qwen3TTSModel
from commun import ICI, PHRASES, assembler, bilan

INSTRUCT = ("French man in his fifties, deep and warm voice, standard French accent, calm unhurried pace, "
            "friendly and slightly amused tone, like a handyman explaining a trick to a friend, very clear diction.")
model = Qwen3TTSModel.from_pretrained("Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign", device_map="cpu", dtype=torch.float32)
essais = []
for k in range(1, 4):
    torch.manual_seed(1000 + k)
    t0 = time.time()
    morceaux = []
    for p in PHRASES:
        wavs, sr = model.generate_voice_design(text=p, language="French", instruct=INSTRUCT)
        morceaux.append(wavs[0])
    r = bilan(f"C_essai{k}", assembler(morceaux, sr), sr, time.time() - t0, ICI / f"C_essai{k}.mp3")
    r["nb_ecarts"] = sum(len(v) for v in r["ecarts"].values())
    essais.append(r)
best = min(essais, key=lambda r: (r["nb_ecarts"], r["rtf"]))
shutil.copy(ICI / f"{best['variante']}.mp3", ICI / "C_roger_design.mp3")
shutil.copy(ICI / f"_{best['variante']}.wav", ICI / "_C_roger_design.wav")
(ICI / "mesures_C_roger_design.json").write_text(json.dumps({"retenu": best["variante"], "essais": essais}, ensure_ascii=False, indent=2))
print("Essai retenu :", best["variante"])
