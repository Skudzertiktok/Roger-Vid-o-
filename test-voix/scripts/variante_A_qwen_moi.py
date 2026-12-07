"""Variante A : voix « Moi » clonée avec Qwen3-TTS-12Hz-0.6B-Base sur CPU (float32)."""
import time, torch
from qwen_tts import Qwen3TTSModel
from commun import ICI, PHRASES, REF_MOI_TEXTE, assembler, bilan

torch.set_num_threads(torch.get_num_threads())
model = Qwen3TTSModel.from_pretrained("Qwen/Qwen3-TTS-12Hz-0.6B-Base", device_map="cpu", dtype=torch.float32)
t0 = time.time()
prompt = model.create_voice_clone_prompt(ref_audio=str(ICI / "ref_moi.wav"), ref_text=REF_MOI_TEXTE)
morceaux = []
for p in PHRASES:  # phrase par phrase : plus stable sur CPU
    wavs, sr = model.generate_voice_clone(text=p, language="French", voice_clone_prompt=prompt)
    morceaux.append(wavs[0])
bilan("A_moi_qwen", assembler(morceaux, sr), sr, time.time() - t0, ICI / "A_moi_qwen.mp3")
