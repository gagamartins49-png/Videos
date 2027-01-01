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
    fim_ant, linhas = 0.0, 0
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
        # índice da 1ª palavra de cada trecho -> instante no áudio
        idx, k = [], 0
        for t in fr["trechos"]: idx.append(k); k += len(PAL(t["texto"]))
        if len(pal) == n_esp:
            cortes = [pal[j][0] for j in idx]
        else:  # sem marcação de palavras confiável: divide pelo tamanho do texto
            print(f"  aviso: frase {i} com {len(pal)} marcas de palavra (esperado {n_esp}); usando proporção de letras", flush=True)
            xt = ga.trim_silence(x); x = xt; L = len(x) / SR; tot = sum(len(t["texto"]) for t in fr["trechos"]); acc, cortes = 0, []
            for t in fr["trechos"]: cortes.append(L * acc / tot); acc += len(t["texto"])
        # fim da fala (último som acima do limiar)
        nz = np.where(np.abs(x) > 0.01)[0]; fim_audio = (nz[-1] / SR + 0.08) if len(nz) else len(x) / SR
        cortes[0] = max(0.0, cortes[0] - 0.03)
        lims = cortes + [fim_audio]
        for j, t in enumerate(fr["trechos"]):
            seg = x[int(lims[j] * SR): int(lims[j + 1] * SR)].copy()
            alvo_ini = t["t"]; prox = fr["trechos"][j + 1]["t"] if j + 1 < len(fr["trechos"]) else fr["fim"]
            nat = len(seg) / SR; janela = prox - alvo_ini - (0.02 if j + 1 < len(fr["trechos"]) else 0.12)
            fator = min(1.5, nat / max(janela, 0.1)) if nat > janela else 1.0   # só acelera quando não cabe; nunca arrasta a fala
            seg = esticar(seg, fator)
            f5 = min(len(seg) // 4, int(0.006 * SR)); seg[:f5] *= np.linspace(0, 1, f5); seg[len(seg) - f5:] *= np.linspace(1, 0, f5)
            ini = max(alvo_ini, fim_ant)   # se atrasou no trecho anterior, encosta logo depois
            i0 = int(ini * SR); m = min(len(seg), len(voice) - i0); voice[i0:i0 + m] += seg[:m]
            fim_ant = ini + len(seg) / SR
            atraso = ini - alvo_ini
            print(f"  [{linhas:02d}] {ini:5.2f}s  {nat:4.2f}s -> {len(seg) / SR:4.2f}s (slot {prox - alvo_ini:.2f}s) x{fator:.2f}{f'  atraso {atraso:.2f}s' if atraso > 0.05 else ''}  {t['texto'][:40]}", flush=True)
            linhas += 1
        if fim_ant > fr["fim"] + 0.05:
            print(f"  aviso: frase {i} termina {fim_ant - fr['fim']:.2f}s depois da última legenda dela", flush=True)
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
