"""Narra (edge-tts, pt-BR-AntonioNeural) um vídeo pronto do usuário, uma fala por cena.

Cada fala começa no início da sua cena ou logo depois da anterior (nunca sobrepõe).
Se uma fala for maior que a cena dela, aquela cena fica um pouco mais lenta até caber.
A trilha original do vídeo vira fundo, mixada com audio/mix_seguro.py (nunca mais alta que a voz).
Uso: python narrar_meta150/narrar.py [--out narrar_meta150/build]
"""
import argparse, asyncio, json, subprocess, sys, time
from pathlib import Path
import numpy as np

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "audio"))
import generate_audio as ga  # noqa: E402
from generate_audio import SR, normalize, reverb, sos_filter  # noqa: E402
from mix_seguro import mix_seguro  # noqa: E402


def sh(*a):
    subprocess.run(list(map(str, a)), check=True)


def dur_of(p):
    return float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(p)], capture_output=True, text=True, check=True).stdout)


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--out", default=str(HERE / "build")); a = ap.parse_args()
    out = Path(a.out); out.mkdir(parents=True, exist_ok=True); (out / "voz").mkdir(exist_ok=True)
    cfg = json.loads((HERE / "roteiro.json").read_text(encoding="utf-8"))
    src = HERE / cfg["video"]; vdur = dur_of(src)
    print("Narração (edge-tts)…", flush=True)
    clips = []
    for i, f in enumerate(cfg["frases"]):
        mp3 = out / "voz" / f"{i:02d}.mp3"
        rate = ga._shift(cfg["velocidade"], "%", [0, 3, -2, 2, -3, 1, 4, -1, 0][i % 9]); pitch = ga._shift(cfg["tom"], "Hz", [0, -2, 2, -1, 1, -3, 2, 0, 1][i % 9])
        for k in range(6):
            try:
                asyncio.run(ga.tts_line(f["texto"], cfg["voz"], rate, pitch, mp3))
                if mp3.stat().st_size > 1000: break
            except Exception as e:
                print(f"  edge-tts falhou ({e}); tentativa {k + 1}/6", flush=True); time.sleep(2 + 3 * k)
        else:
            sys.exit(f"ERRO: edge-tts não gerou a frase {i}")
        x = ga.trim_silence(ga.decode_mono(mp3))
        fi, fo = int(0.02 * SR), int(0.06 * SR); x[:fi] *= np.linspace(0, 1, fi); x[-fo:] *= np.linspace(1, 0, fo)
        clips.append(x)
    # cada fala fica na sua cena; se a fala for maior que a cena, a cena fica um pouco mais lenta (câmera lenta)
    cortes = list(cfg["cortes"]) + [vdur]
    novos, starts, t = [], [], 0.0
    for i, x in enumerate(clips):
        L = cortes[i + 1] - cortes[i]; d = len(x) / SR
        pre = 0.15 if i == 0 else 0.1; pos = 1.3 if i == len(clips) - 1 else 0.35
        L2 = max(L, pre + d + pos); novos.append(L2); starts.append(t + pre); t += L2
    total = t
    report = []
    for i, (f, x, s) in enumerate(zip(cfg["frases"], clips, starts)):
        d = len(x) / SR; prox = starts[i + 1] if i + 1 < len(starts) else total
        print(f"  [{i:02d}] {s:5.1f}s  {d:5.2f}s -> {d:5.2f}s (slot {prox - s:.2f}s)  cena x{novos[i] / (cortes[i + 1] - cortes[i]):.2f}  {f['texto'][:40]}", flush=True)
        if s + d >= prox: sys.exit(f"ERRO: fala {i} encosta na próxima")
        report.append({"frase": i, "inicio": round(s, 2), "dur": round(d, 2), "legenda": f["legenda"]})
    (out / "narracao_tempos.json").write_text(json.dumps(report, ensure_ascii=False, indent=2))
    # voz com o mesmo tratamento do modo natural dos outros vídeos
    voice = np.zeros(int(total * SR) + SR, np.float32)
    for x, s in zip(clips, starts): i0 = int(s * SR); voice[i0:i0 + len(x)] += x
    voice = sos_filter(voice, "highpass", 80, 2); voice = voice + sos_filter(voice, "lowpass", 200, 2) * 0.18
    env = np.sqrt(sos_filter(voice ** 2, "lowpass", 12, 1).clip(1e-10)); thr = np.percentile(env[env > 1e-4], 80)
    voice = voice * sos_filter(np.where(env > thr, (env / thr) ** (1 / 2.5 - 1), 1.0).astype(np.float32), "lowpass", 30, 1)
    voice = normalize(reverb(voice, 0.5, 0.05, seed=11), 0.85)[: int(total * SR)]
    # vídeo: 1080x1920, cada cena esticada pelo seu fator
    print(f"Vídeo: {vdur:.2f}s -> {total:.2f}s", flush=True)
    parts = "".join(f"[0:v]trim={cortes[i]}:{cortes[i + 1]},setpts=(PTS-STARTPTS)*{novos[i] / (cortes[i + 1] - cortes[i]):.5f}[c{i}];" for i in range(len(clips)))
    vf = parts + "".join(f"[c{i}]" for i in range(len(clips))) + f"concat=n={len(clips)}:v=1[v0];[v0]scale=1080:1920:flags=lanczos,fps=30,format=yuv420p[v]"
    sh("ffmpeg", "-y", "-v", "error", "-i", src, "-filter_complex", vf, "-map", "[v]", "-c:v", "libx264", "-crf", "18", "-preset", "medium", "-an", out / "video.mp4")
    # fundo: a trilha original contínua (se o vídeo ficou maior, repete o começo com crossfade), fade no fim
    af = f"[1:a]atrim=0:{max(0.1, total - vdur + 3):.2f},asetpts=PTS-STARTPTS[q2];[0:a][q2]acrossfade=d=2.5[j];[j]atrim=0:{total:.3f},afade=t=out:st={total - 1.8:.2f}:d=1.8[au]" if total > vdur + 0.05 else f"[0:a]atrim=0:{total:.3f},afade=t=out:st={total - 1.8:.2f}:d=1.8[au]"
    sh("ffmpeg", "-y", "-v", "error", "-i", src, "-i", src, "-filter_complex", af, "-map", "[au]", "-ac", "2", "-ar", str(SR), "-f", "f32le", out / "bed.raw")
    bed = np.fromfile(out / "bed.raw", np.float32).reshape(-1, 2).T
    n = min(bed.shape[1], len(voice)); bed, voice = bed[:, :n], voice[:n]
    print("Mix…", flush=True)
    mix, _ = mix_seguro(voice, bed, SR)
    from scipy.io import wavfile
    wavfile.write(out / "audio.wav", SR, (np.clip(mix, -1, 1).T * 32767).astype(np.int16))
    final = out / f"{cfg['arquivo']}.mp4"
    sh("ffmpeg", "-y", "-v", "error", "-i", out / "video.mp4", "-i", out / "audio.wav", "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", final)
    # legendas .srt (pra colar no CapCut/TikTok se quiser)
    ts = lambda t: f"{int(t // 3600):02d}:{int(t % 3600 // 60):02d}:{int(t % 60):02d},{int(t * 1000 % 1000):03d}"
    (out / f"{cfg['arquivo']}.srt").write_text("".join(f"{k + 1}\n{ts(r['inicio'])} --> {ts(r['inicio'] + r['dur'])}\n{r['legenda']}\n\n" for k, r in enumerate(report)), encoding="utf-8")
    print(f"OK -> {final} ({dur_of(final):.2f}s)", flush=True)


if __name__ == "__main__":
    main()
