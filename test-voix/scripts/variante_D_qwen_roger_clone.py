"""Variante D : stabilité dans le temps. ~12 s de C (les 3 premières phrases, coupées au mot près via faster-whisper)
servent de référence roger_ref.wav ; on regénère le texte de test avec le Base 0.6B, comme la routine quotidienne."""
import subprocess, time, torch
from qwen_tts import Qwen3TTSModel
from commun import ICI, PHRASES, assembler, bilan, transcrire

src = ICI / "_C_roger_design.wav"
_, mots = transcrire(src)
# fin du mot « gestes. » (fin de la 3e phrase, ~12 s) ; le texte de référence est la transcription exacte de l'extrait
idx = next(i for i, w in enumerate(mots) if w[0].lower().startswith("gestes"))
coupe = round((mots[idx][2] + (mots[idx + 1][1] if idx + 1 < len(mots) else mots[idx][2] + 0.3)) / 2, 2)
roger_texte = " ".join(PHRASES[:3])
subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", str(src), "-t", str(coupe),
                "-ac", "1", "-ar", "24000", "-c:a", "pcm_s16le", str(ICI / "roger_ref.wav")], check=True)
(ICI / "roger_ref.txt").write_text(roger_texte + "\n")

model = Qwen3TTSModel.from_pretrained("Qwen/Qwen3-TTS-12Hz-0.6B-Base", device_map="cpu", dtype=torch.float32)
t0 = time.time()
prompt = model.create_voice_clone_prompt(ref_audio=str(ICI / "roger_ref.wav"), ref_text=roger_texte)
morceaux = []
for p in PHRASES:
    wavs, sr = model.generate_voice_clone(text=p, language="French", voice_clone_prompt=prompt)
    morceaux.append(wavs[0])
bilan("D_roger_clone", assembler(morceaux, sr), sr, time.time() - t0, ICI / "D_roger_clone.mp3")
