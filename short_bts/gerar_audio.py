#!/usr/bin/env python3
"""
Trilha do Short "E se o BTS virasse presidente do Brasil?" (62 s, loop) — Projeto E se? #024

  * narração edge-tts (pt-BR-AntonioNeural, modo natural) e envelope da voz (boca do Interrogador);
  * música pop 100% procedural (estilo K-pop, nenhuma música real): bumbo 4x4, palmas, chimbal,
    baixo sintetizado e acordes brilhantes; a intensidade muda por cena;
  * efeitos: gritos da plateia, cadeira caindo, bipes da urna, confete, teclado do escritório,
    sinal da escola, brilho da estátua, cliques de câmera, avião decolando, alarme do pânico.

Uso: node short_bts/eventos.mjs > short_bts/build/eventos.json
     python short_bts/gerar_audio.py --out short_bts/build [--no-tts]
"""
import argparse
import json
import subprocess
import sys
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "audio"))
sys.path.insert(0, str(HERE.parent / "compilacao"))
import generate_audio as ga  # noqa: E402
from generate_audio import (SR, Bus, bandnoise, brown, env_ad, normalize, reverb, sos_filter, white,  # noqa: E402
                            sfx_boom, sfx_click, sfx_riser, sfx_whoosh)
from gerar_audio import envelope_from, sub_drop  # noqa: E402

R = np.random.default_rng(24)
BPM = 120.0
BEAT = 60.0 / BPM


def tone(f, d, a=0.003, dec=0.08):
    n = int(d * SR); t = np.arange(n) / SR
    return (np.sin(2 * np.pi * f * t) * env_ad(n, a, dec)).astype(np.float32)


def kick():
    n = int(0.35 * SR); t = np.arange(n) / SR
    f = 50 + 110 * np.exp(-t * 30)
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 9)).astype(np.float32)


def clap():
    n = int(0.25 * SR); t = np.arange(n) / SR
    e = np.exp(-t * 28) + 0.6 * np.exp(-np.maximum(0, t - 0.012) * 40) * (t > 0.012)
    return (sos_filter(white(n), "bandpass", [900, 5000], 2) * e).astype(np.float32)


def hat(open_=False):
    n = int((0.18 if open_ else 0.05) * SR); t = np.arange(n) / SR
    return (sos_filter(white(n), "highpass", 7000, 2) * np.exp(-t * (14 if open_ else 70)) * 0.6).astype(np.float32)


def synth(f, d, bright=1.0):
    n = int(d * SR); t = np.arange(n) / SR
    s = sum((2 * ((f * k * t) % 1) - 1) for k in (1.0, 1.006, 0.994)) / 3
    s = sos_filter(s, "lowpass", 1800 + 2500 * bright, 2)
    return (s * env_ad(n, 0.004, d * 0.5)).astype(np.float32)


def place(buf, sig, at, g=1.0):
    i0 = int(at * SR)
    if i0 >= len(buf) or i0 < 0: return
    m = min(len(sig), len(buf) - i0); buf[i0:i0 + m] += sig[:m] * g


def cheer(d=3.0):
    n = int(d * SR); t = np.arange(n) / SR
    crowd = bandnoise(n, 500, 4000) * (0.7 + 0.3 * np.sin(2 * np.pi * 3.3 * t))
    gritos = np.zeros(n, dtype=np.float32)
    for k in range(18):
        f0 = 900 + 600 * R.random(); dd = 0.4 + 0.5 * R.random(); m = int(dd * SR); tt = np.arange(m) / SR
        s = np.sin(2 * np.pi * np.cumsum(f0 * (1 + 0.15 * np.sin(2 * np.pi * 6 * tt))) / SR) * np.sin(np.pi * tt / dd) * 0.25
        place(gritos, sos_filter(s, "bandpass", [700, 3000], 2), R.random() * (d - dd))
    return normalize((crowd + gritos) * np.minimum(1, t / 0.15) * np.exp(-np.maximum(0, t - d * 0.5) * 1.5), 0.8)


def sino(d=2.4):
    n = int(d * SR); t = np.arange(n) / SR
    ring = np.sin(2 * np.pi * 1450 * t) * (np.sin(2 * np.pi * 22 * t) > 0)
    return (sos_filter(ring, "bandpass", [800, 4000], 2) * np.minimum(1, (d - t) / 0.2) * 0.5).astype(np.float32)


def jato(d=4.5):
    n = int(d * SR); t = np.arange(n) / SR
    roar = sos_filter(brown(n), "lowpass", 400, 2) * 2.5 + bandnoise(n, 1200, 6000) * 0.6 * (t / d)
    whine = np.sin(2 * np.pi * np.cumsum(1800 + 900 * t / d) / SR) * 0.12
    return normalize((roar + whine) * np.sin(np.pi * t / d) ** 0.7, 0.9)


def music(dur):
    n = int(dur * SR); t = np.arange(n) / SR
    out = np.zeros(n, dtype=np.float32); bass = np.zeros(n, dtype=np.float32); chords = np.zeros(n, dtype=np.float32)
    drums = np.zeros(n, dtype=np.float32); hats = np.zeros(n, dtype=np.float32)
    roots = [130.81, 103.83, 155.56, 116.54]           # Dó m, Lá♭, Mi♭, Si♭
    triads = [(1, 1.189, 1.498), (1, 1.26, 1.498), (1, 1.26, 1.498), (1, 1.26, 1.498)]
    K, C, Hc, Ho = kick(), clap(), hat(False), hat(True)
    nb = int(dur / BEAT) + 1
    for b in range(nb):
        at = b * BEAT; bar = (b // 4) % 4
        place(drums, K, at)
        if b % 2 == 1: place(drums, C, at, 0.7)
        place(hats, Hc, at + BEAT / 2, 0.8); place(hats, Hc, at, 0.4)
        if b % 4 == 3: place(hats, Ho, at + BEAT / 2, 0.5)
        r = roots[bar]
        for h in (0, 0.5):
            place(bass, synth(r / 2, BEAT * 0.45, 0.2), at + h * BEAT, 0.9)
        if b % 4 in (0, 2) or (b % 4 == 3):
            for mul in triads[bar]:
                place(chords, synth(r * 2 * mul, BEAT * 0.4, 1.0), at + (BEAT / 2 if b % 4 == 3 else 0), 0.35)
    # melodia simples (pentatônica) só no refrão do show e no final
    mel = np.zeros(n, dtype=np.float32)
    notas = [523.25, 622.25, 698.46, 783.99, 932.33, 783.99, 698.46, 622.25]
    for k in range(int(dur / (BEAT / 2))):
        if k % 8 in (3, 7): continue
        place(mel, synth(notas[(k * 3) % 8], BEAT * 0.45, 1.2), k * BEAT / 2, 0.25)
    pts = [0, 3.9, 4.2, 8.9, 9.0, 17.9, 18.0, 26.9, 27.0, 31.8, 32.4, 36.4, 41.0, 45.6, 46.0, 50.2, 50.6, 55.0, 55.3, 62]
    inten = np.interp(t, pts, [1, 1, 0.35, 0.35, 1, 1, 0.45, 0.45, 1, 1, 0.8, 0.5, 0.65, 0.65, 0.0, 0.0, 0.3, 0.3, 1, 1]).astype(np.float32)
    melv = np.interp(t, [0, 4, 4.2, 8.9, 9.0, 17.9, 18.0, 55.0, 55.3, 62], [1, 1, 0, 0, 1, 1, 0, 0, 1, 1]).astype(np.float32)
    mono = drums * inten ** 1.2 * 0.9 + bass * inten * 0.7 + chords * (0.3 + 0.7 * inten) * 0.6 + mel * melv * 0.8
    L = mono + hats * inten * 0.5; Rr = mono + np.roll(hats, 120) * inten * 0.5
    out = np.stack([reverb(L, 1.4, 0.18, seed=1), reverb(Rr, 1.4, 0.18, seed=2)])
    return out


def build_sfx(ev, dur):
    E = ev["eventos"]
    bus = Bus(dur)
    for g in E["gritos"]:
        bus.add(cheer(3.2), g, 0.55, float(R.uniform(-0.2, 0.2)))
    bus.add(np.stack([sub_drop(), sub_drop()]), 0.3, 0.4)
    # cadeira: rangido e queda
    m = int(1.2 * SR); tt = np.arange(m) / SR
    creak = sos_filter(np.sign(np.sin(2 * np.pi * (90 + 40 * np.sin(2 * np.pi * 3 * tt)) * tt)), "bandpass", [300, 1800], 2) * 0.3 * np.sin(np.pi * tt / 1.2)
    bus.add(creak.astype(np.float32), E["empurra"], 0.4)
    bus.add(sfx_boom(0.8, 110, 60, 900, 1.0), E["cai"] + 0.25, 0.6)
    bus.add(sfx_whoosh(0.5, 600, 4000), E["cai"], 0.3)
    # urna: bipes das teclas e o bipe longo de confirmação (genérico)
    for k in range(4):
        bus.add(tone(1000, 0.08), E["voto"] - 1.1 + k * 0.28, 0.25)
    conf = np.concatenate([tone(1250, 0.14, 0.002, 0.2), np.zeros(int(0.03 * SR), np.float32), tone(1250, 0.14, 0.002, 0.2), np.zeros(int(0.03 * SR), np.float32), tone(1250, 0.5, 0.002, 0.4)])
    bus.add(conf, E["voto"], 0.35)
    bus.add(sfx_riser(1.0), E["cem"] - 0.6, 0.35)
    bus.add(np.stack([sub_drop(), sub_drop()]), E["cem"] + 0.6, 0.45)
    # confete: estalos
    for k in range(6):
        bus.add(sfx_click(1.0), E["confete"] + k * 0.06, 0.35, -0.6 + 0.24 * k)
    # teclado do escritório antes da dança
    tk = 31.9
    while tk < E["segunda"]:
        bus.add(sfx_click(0.6), tk, 0.18, float(R.uniform(-0.3, 0.3))); tk += 0.07 + 0.08 * R.random()
    bus.add(sfx_whoosh(0.6, 400, 3000), E["segunda"] - 0.2, 0.35)
    bus.add(sino(2.0), E["sinal"], 0.35)
    # estátua: subida + brilho
    bus.add(sfx_riser(1.2), E["estatua"] - 0.6, 0.4)
    nn = int(2.0 * SR); ts = np.arange(nn) / SR
    shimmer = sum(np.sin(2 * np.pi * f * ts) for f in (1568, 2093, 2637, 3136)) * np.exp(-ts * 1.6) * 0.15
    bus.add(shimmer.astype(np.float32), E["estatua"] + 0.4, 0.35)
    for f in E["flash"]:
        m = int(0.12 * SR); tt = np.arange(m) / SR
        bus.add((sos_filter(white(m), "bandpass", [1500, 7000], 2) * np.exp(-tt * 50)).astype(np.float32), f, 0.35, float(R.uniform(-0.5, 0.5)))
    # avião e pânico
    bus.add(jato(4.5), E["aviao"], 0.6, 0.0)
    tk = E["panico"]
    while tk < 50.1:
        bus.add(tone(1500, 0.12), tk, 0.18); bus.add(tone(1100, 0.12), tk + 0.15, 0.18); tk += 0.4
    # fã na cadeira: acorde de piano suave
    for i, f in enumerate((523.25, 659.25, 783.99, 1046.5)):
        n = int(1.8 * SR); tt = np.arange(n) / SR
        p = sum(a * np.sin(2 * np.pi * f * k * tt) * np.exp(-tt * (2 + k)) for k, a in enumerate([1, 0.4, 0.2], start=1)) * 0.3
        bus.add(p.astype(np.float32), E["fa"] + 0.07 * i, 0.4)
    # enquete: rufar
    tk = E["enquete"] - 1.2; s0 = tk
    while tk < E["enquete"]:
        bus.add(clap() * 0.6, tk, 0.25 * (0.3 + 0.7 * (tk - s0) / 1.2)); tk += 0.07
    bus.add(sfx_whoosh(0.9, 300, 4000), E["volta"], 0.4)
    bus.add(sfx_riser(2.0), dur - 2.0, 0.35)
    return bus.buf


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default=str(HERE / "build"))
    ap.add_argument("--eventos", default=None)
    ap.add_argument("--no-tts", action="store_true")
    args = ap.parse_args()
    out = Path(args.out); out.mkdir(parents=True, exist_ok=True)
    cfg = json.loads((HERE / "roteiro.json").read_text(encoding="utf-8"))
    ev = json.loads(Path(args.eventos or out / "eventos.json").read_text(encoding="utf-8"))
    dur, fps = float(cfg["duracao"]), cfg.get("fps", 30)
    print("Narração (edge-tts)…", flush=True)
    voice = ga.build_voice(cfg, out, not args.no_tts, dur)
    print("Música…", flush=True)
    mus = normalize(music(dur), 1.0)
    print("Efeitos…", flush=True)
    sfx = build_sfx(ev, dur)
    sfx = np.tanh(normalize(sfx, 1.0) * 1.3) / np.tanh(1.3)
    venv = sos_filter(np.abs(voice), "lowpass", 4, 1)
    venv = np.clip(venv / (np.max(venv) + 1e-9) * 3, 0, 1)
    bed = sfx * 0.55 + mus * 0.45
    mix = normalize(np.tanh((bed * (1 - 0.5 * venv) + np.stack([voice, voice])) * 1.1) / np.tanh(1.1), 0.97)
    nonarr = normalize(np.tanh(bed * 1.1) / np.tanh(1.1), 0.97)
    from scipy.io import wavfile
    wavfile.write(out / "audio_short.wav", SR, (mix.T * 32767).astype(np.int16))
    wavfile.write(out / "audio_short_sem_narracao.wav", SR, (nonarr.T * 32767).astype(np.int16))
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(out / "audio_short.wav"), "-c:a", "libmp3lame", "-b:a", "192k", str(out / "audio_short.mp3")], check=True)
    env = envelope_from(voice, fps) if np.max(np.abs(voice)) > 0 else []
    (out / "envelope.json").write_text(json.dumps(env))
    print(f"OK -> {out / 'audio_short.wav'} ({mix.shape[1] / SR:.1f}s), envelope com {len(env)} quadros", flush=True)


if __name__ == "__main__":
    main()
