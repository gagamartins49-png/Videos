"""Narração sincronizada com a legenda que JÁ está queimada no vídeo do usuário.

Cada frase é gerada inteira (entonação natural) pelo edge-tts, que informa o instante de cada palavra.
O áudio é cortado no começo de cada trecho de legenda e cada pedaço é acelerado/desacelerado (sem mudar o tom)
para começar exatamente quando aquele trecho aparece na tela. Trilha original do vídeo como fundo (mix_seguro).
Uso: python narrar_meta150/sincronizar.py [--out narrar_meta150/build] [--mock]
"""
import argparse, asyncio, json, re, subprocess, sys, time
from pathlib import Path
import numpy as np

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "audio"))
import generate_audio as ga  # noqa: E402
from generate_audio import SR, normalize, reverb, sos_filter  # noqa: E402
from mix_seguro import mix_seguro  # noqa: E402

PAL = lambda s: [w for w in s.split() if re.search(r"\w", w)]


async def tts_palavras(texto, voz, rate, pitch, mp3):
    import edge_tts
    try:
        com = edge_tts.Communicate(texto, voz, rate=rate, pitch=pitch, boundary="WordBoundary")
    except TypeError:
        com = edge_tts.Communicate(texto, voz, rate=rate, pitch=pitch)
    pal = []
    with open(mp3, "wb") as fh:
        async for ch in com.stream():
            if ch["type"] == "audio": fh.write(ch["data"])
            elif ch["type"] == "WordBoundary": pal.append((ch["offset"] / 1e7, ch["text"]))
    return pal


def tts_mock(texto, mp3):
    ws = PAL(texto); d = 0.33 * len(ws) + 0.3
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "lavfi", "-i", f"sine=f=200:d={d}", "-c:a", "libmp3lame", str(mp3)], check=True)
    return [(0.1 + 0.33 * k, w) for k, w in enumerate(ws)]


def esticar(x, fator):
    """fator > 1 = mais rápido. atempo sem mudar o tom."""
    if abs(fator - 1) < 0.01 or len(x) < 200: return x
    p = subprocess.run(["ffmpeg", "-v", "error", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-af", f"atempo={fator:.4f}", "-f", "f32le", "-"],
                       input=x.astype(np.float32).tobytes(), capture_output=True, check=True)
    return np.frombuffer(p.stdout, np.float32).copy()


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--out", default=str(HERE / "build")); ap.add_argument("--mock", action="store_true"); a = ap.parse_args()
    out = Path(a.out); (out / "voz").mkdir(parents=True, exist_ok=True)
    cfg = json.loads((HERE / "sincronia.json").read_text(encoding="utf-8"))
    src = HERE / cfg["video"]
    vdur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(src)], capture_output=True, text=True, check=True).stdout)
    voice = np.zeros(int(vdur * SR), np.float32)
    print("Narração (edge-tts, sincronizada com a legenda)…", flush=True)
    segs = []   # (instante da legenda, fim da janela, áudio natural do trecho, texto, nº da frase)
    for i, fr in enumerate(cfg["frases"]):
        texto = " ".join(t["texto"] for t in fr["trechos"]); mp3 = out / "voz" / f"{i:02d}.mp3"
        rate = ga._shift(cfg["velocidade"], "%", [0, 3, -2, 2, -3, 1, 4, -1, 0][i % 9])
        for k in range(6):
            try:
                pal = tts_mock(texto, mp3) if a.mock else asyncio.run(tts_palavras(texto, cfg["voz"], rate, cfg["tom"], mp3))
                if mp3.stat().st_size > 1000: break
            except Exception as e:
                print(f"  edge-tts falhou ({e}); tentativa {k + 1}/6", flush=True); time.sleep(2 + 3 * k)
        else:
            sys.exit(f"ERRO: edge-tts não gerou a frase {i}")
        x = ga.decode_mono(mp3); n_esp = sum(len(PAL(t["texto"])) for t in fr["trechos"])
        idx, k = [], 0
        for t in fr["trechos"]: idx.append(k); k += len(PAL(t["texto"]))
        if len(pal) == n_esp:
            cortes = [pal[j][0] for j in idx]
        else:
            print(f"  aviso: frase {i} com {len(pal)} marcas de palavra (esperado {n_esp}); usando proporção de letras", flush=True)
            x = ga.trim_silence(x); L = len(x) / SR; tot = sum(len(t["texto"]) for t in fr["trechos"]); acc, cortes = 0, []
            for t in fr["trechos"]: cortes.append(L * acc / tot); acc += len(t["texto"])
        cortes[0] = max(0.0, cortes[0] - 0.03); lims = cortes + [len(x) / SR]
        for j, t in enumerate(fr["trechos"]):
            seg = x[int(lims[j] * SR): int(lims[j + 1] * SR)].copy()
            nz = np.where(np.abs(seg) > 0.01)[0]
            if len(nz): seg = seg[: min(len(seg), nz[-1] + int(0.07 * SR))]   # tira a pausa do fim: quem dá a pausa é a legenda
            prox = fr["trechos"][j + 1]["t"] if j + 1 < len(fr["trechos"]) else fr["fim"]
            segs.append((t["t"], prox, seg, t["texto"], i))

    def plano(cap):
        fim_ant, res = 0.0, []
        for t0, t1, seg, _, _ in segs:
            nat = len(seg) / SR; ini = max(t0, fim_ant); janela = t1 - ini - 0.04
            fator = min(cap, nat / max(janela, 0.1)) if nat > janela else 1.0
            fim_ant = ini + nat / fator; res.append((ini, fator))
        return res, max(r[0] - s_[0] for r, s_ in zip(res, segs)), fim_ant

    # ritmo natural primeiro; só acelera (pouco) se a voz ficar muito atrás da legenda ou passar do fim do vídeo
    for cap in (1.0, 1.04, 1.08, 1.12, 1.16, 1.2, 1.25, 1.3):
        res, atraso_max, fim = plano(cap)
        if atraso_max <= 0.7 and fim <= vdur - 0.2: break
    print(f"  ritmo: aceleração máxima x{cap:.2f}, maior atraso em relação à legenda {atraso_max:.2f}s, fala termina em {fim:.2f}s", flush=True)
    for n_, ((t0, t1, seg, txt, i), (ini, fator)) in enumerate(zip(segs, res)):
        nat = len(seg) / SR; seg = esticar(seg, fator)
        f5 = min(len(seg) // 4, int(0.006 * SR)); seg[:f5] *= np.linspace(0, 1, f5); seg[len(seg) - f5:] *= np.linspace(1, 0, f5)
        i0 = int(ini * SR); m = min(len(seg), len(voice) - i0); voice[i0:i0 + m] += seg[:m]
        print(f"  [{n_:02d}] {ini:5.2f}s  {nat:4.2f}s -> {len(seg) / SR:4.2f}s (slot {t1 - t0:.2f}s) x{fator:.2f}{f'  atraso {ini - t0:.2f}s' if ini - t0 > 0.05 else ''}  {txt[:40]}", flush=True)
    # tratamento de locução (igual aos outros vídeos)
    voice = sos_filter(voice, "highpass", 80, 2); voice = voice + sos_filter(voice, "lowpass", 200, 2) * 0.18
    env = np.sqrt(sos_filter(voice ** 2, "lowpass", 12, 1).clip(1e-10)); thr = np.percentile(env[env > 1e-4], 80)
    voice = voice * sos_filter(np.where(env > thr, (env / thr) ** (1 / 2.5 - 1), 1.0).astype(np.float32), "lowpass", 30, 1)
    voice = normalize(reverb(voice, 0.5, 0.05, seed=11), 0.85)[: int(vdur * SR)]
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(src), "-vn", "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    bed = np.frombuffer(raw, np.float32).reshape(-1, 2).T
    n = min(bed.shape[1], len(voice)); print("Mix…", flush=True)
    mix, _ = mix_seguro(voice[:n], bed[:, :n], SR)
    from scipy.io import wavfile
    wavfile.write(out / "audio_sinc.wav", SR, (np.clip(mix, -1, 1).T * 32767).astype(np.int16))
    final = out / f"{cfg['arquivo']}.mp4"
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(src), "-i", str(out / "audio_sinc.wav"), "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", str(final)], check=True)
    print(f"OK -> {final}", flush=True)


if __name__ == "__main__":
    main()
