#!/usr/bin/env python3
"""
Trilha do Short "E se a temperatura caísse 30 graus em 1 hora?" (62 s, loop) — Projeto E se? #027

  * narração edge-tts (pt-BR-AntonioNeural, modo natural) e envelope da voz (boca do Interrogador);
  * música pop 100% procedural (estilo K-pop, nenhuma música real): bumbo 4x4, palmas, chimbal,
    baixo sintetizado e acordes brilhantes; a intensidade muda por cena;
  * efeitos: ambiente de estádio, apitos, chutes, rede, gritos e "ôôô" da torcida, VAR, cartão,
    fogos no intervalo, votação, tensão do pênalti, taça com fanfarra.

Uso: node short_frio/eventos.mjs > short_frio/build/eventos.json
     python short_frio/gerar_audio.py --out short_frio/build [--no-tts]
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
                            sfx_boom, sfx_click, sfx_riser, sfx_whoosh, sfx_siren, sfx_zap)
from gerar_audio import envelope_from, sub_drop  # noqa: E402

R = np.random.default_rng(30)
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
    # 1ª parte: quase sem batida (show chill, entra o lo-fi no build_sfx); vira K-pop em 22,6; balada em 45,6
    # game show: K-pop animado nas provas do K-pop, quase silêncio no silêncio e na música triste
    pts = [0, 4.3, 4.5, 7.8, 8.0, 15.6, 16.0, 19.8, 20.0, 24.2, 24.5, 32.0, 32.4, 39.8, 40.0, 47.4, 47.8, 54.8, 55.0, 62]
    inten = np.interp(t, pts, [1, 1, 0.8, 0.8, 0.45, 0.45, 0.35, 0.35, 0.7, 0.7, 1, 0.8, 0.5, 0.5, 0.25, 0.25, 0.15, 0.15, 1, 1]).astype(np.float32)
    melv = np.interp(t, [0, 4.3, 4.5, 7.8, 8.0, 54.8, 55.0, 62], [1, 1, 1, 1, 0, 0, 1, 1]).astype(np.float32)
    mono = drums * inten ** 1.2 * 0.9 + bass * inten * 0.7 + chords * (0.3 + 0.7 * inten) * 0.6 + mel * melv * 0.8
    L = mono + hats * inten * 0.5; Rr = mono + np.roll(hats, 120) * inten * 0.5
    out = np.stack([reverb(L, 1.4, 0.18, seed=1), reverb(Rr, 1.4, 0.18, seed=2)])
    return out


def caixa():
    """'Cha-ching' genérico: sino metálico + gaveta."""
    n = int(1.0 * SR); t = np.arange(n) / SR
    sino_ = sum(np.sin(2 * np.pi * f * t) * np.exp(-t * d) for f, d in ((2093, 4), (2637, 5), (3136, 6))) * 0.25
    gav = sos_filter(white(n), "bandpass", [300, 1500], 2) * np.exp(-np.maximum(0, t - 0.25) * 18) * (t > 0.25) * 0.5
    return (sino_ + gav).astype(np.float32)


def motor(d=4.5):
    n = int(d * SR); t = np.arange(n) / SR
    f = 55 + 35 * np.minimum(1, t / 1.5)
    s = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.3 + sos_filter(brown(n), "lowpass", 300, 2) * 1.5
    return normalize(sos_filter(s, "lowpass", 900, 2) * np.sin(np.pi * np.minimum(1, t / d)) ** 0.4, 0.8)


def rotor(d=4.5):
    n = int(d * SR); t = np.arange(n) / SR
    chop = (np.sin(2 * np.pi * 11 * t) > 0.6).astype(np.float32)
    s = sos_filter(brown(n), "lowpass", 500, 2) * 2 * (0.4 + 0.6 * chop) + bandnoise(n, 2000, 5000) * 0.15
    return normalize(s * np.minimum(1, t / 0.8) * np.minimum(1, (d - t) / 0.6), 0.8)


def splash(d=1.2):
    n = int(d * SR); t = np.arange(n) / SR
    return normalize(sos_filter(white(n), "bandpass", [400, 5000], 2) * np.exp(-t * 4) * np.minimum(1, t / 0.02), 0.7)


def fogo():
    n = int(2.2 * SR); t = np.arange(n) / SR
    sob = np.sin(2 * np.pi * np.cumsum(900 + 1400 * np.minimum(1, t / 0.7)) / SR) * (t < 0.7) * 0.15
    boom = np.zeros(n, np.float32); m = int(1.5 * SR); boom[int(0.7 * SR):int(0.7 * SR) + m] = sfx_boom(1.5, 80, 40, 1500, 1.0)[:m] * 0.8
    crack = sos_filter(white(n), "highpass", 3000, 2) * (R.random(n) > 0.995) * 3 * (t > 0.8) * np.exp(-np.maximum(0, t - 0.8) * 2)
    return (sob + boom + crack).astype(np.float32)


def apito(d=0.55, trilo=True):
    n = int(d * SR); t = np.arange(n) / SR
    f = 2900 + (180 * np.sin(2 * np.pi * 38 * t) if trilo else 0)
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.3 * np.sin(4 * np.pi * np.cumsum(f) / SR)
    s = s + bandnoise(n, 2500, 4500) * 0.5
    return (s * np.minimum(1, t / 0.02) * np.minimum(1, (d - t) / 0.05) * 0.35).astype(np.float32)


def chute_som():
    n = int(0.25 * SR); t = np.arange(n) / SR
    return (np.sin(2 * np.pi * (180 * np.exp(-t * 20) + 60) * t) * np.exp(-t * 25) + sos_filter(white(n), "bandpass", [400, 2500], 2) * np.exp(-t * 60) * 0.6).astype(np.float32)


def rede_som():
    n = int(0.9 * SR); t = np.arange(n) / SR
    return (sos_filter(white(n), "bandpass", [1500, 7000], 2) * np.exp(-t * 6) * np.minimum(1, t / 0.02) * 0.6).astype(np.float32)


def estadio(d):
    n = int(d * SR); t = np.arange(n) / SR
    return (sos_filter(brown(n), "lowpass", 900, 2) * 0.8 + bandnoise(n, 400, 2500) * 0.35 * (0.8 + 0.2 * np.sin(2 * np.pi * 0.21 * t))).astype(np.float32)


def ooo(d=2.2, f0=220):
    """'Ôôô' da torcida: coro grave subindo e descendo."""
    n = int(d * SR); t = np.arange(n) / SR
    f = f0 * (1 + 0.06 * np.sin(np.pi * t / d))
    coro = sum(np.sin(2 * np.pi * np.cumsum(f * m * (1 + 0.004 * R.standard_normal())) / SR + R.random() * 6) for m in (1, 1.5, 2, 2.5, 3))
    return (sos_filter(coro + bandnoise(n, 300, 2200) * 0.8, "bandpass", [150, 2600], 2) * np.sin(np.pi * t / d) ** 0.6 * 0.18).astype(np.float32)


def lofi(d):
    """Batida 'chill' lenta (bumbo abafado + acorde grave) para o time chill."""
    n = int(d * SR); out = np.zeros(n, np.float32); bt = 60 / 78
    for k in range(int(d / bt) + 1):
        place(out, kick() * 0.5, k * bt, 1.0)
        if k % 4 == 0:
            for f in (98.0, 116.5, 146.8):
                m = int(bt * 4 * SR); tt = np.arange(m) / SR
                place(out, (np.sin(2 * np.pi * f * tt) * np.exp(-tt * 0.8) * 0.12).astype(np.float32), k * bt, 1.0)
    return sos_filter(out, "lowpass", 1200, 2).astype(np.float32)


def sussurro_pad(d, f0=110.0):
    """Base grave e sussurrada (pad escuro + respiração) para o show chill e a balada."""
    n = int(d * SR); t = np.arange(n) / SR
    pad = sum(np.sin(2 * np.pi * f * t + np.sin(t * 0.3 + f)) for f in (f0, f0 * 1.5, f0 * 2.0, f0 * 2.38)) * 0.08
    ar = bandnoise(n, 1500, 6000) * (0.04 + 0.03 * np.sin(2 * np.pi * 0.25 * t))
    return (sos_filter(pad, "lowpass", 900, 2) + ar).astype(np.float32) * np.minimum(1, t / 1.0) * np.minimum(1, (d - t) / 0.6)


def ding(n_notas=3, base=880.0):
    out = []
    for k in range(n_notas):
        n = int(0.22 * SR); tt = np.arange(n) / SR
        out.append((np.sin(2 * np.pi * base * (1.26 ** k) * tt) * np.exp(-tt * 9) * 0.4).astype(np.float32))
    return np.concatenate(out)


def desliga(d=1.2):
    n = int(d * SR); t = np.arange(n) / SR
    f = 440 * np.exp(-t * 2.2) + 40
    return normalize((np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 1.5)).astype(np.float32), 0.8)


def vento(d, lo=250, hi=1800, seed=0):
    n = int(d * SR); t = np.arange(n) / SR
    rng = np.random.default_rng(seed)
    s = bandnoise(n, lo, hi) * (0.55 + 0.45 * np.sin(t * 0.9 + 1.3) * np.sin(t * 0.37 + seed))
    uiv = np.sin(2 * np.pi * np.cumsum(420 + 140 * np.sin(t * 0.6 + seed) + 60 * np.sin(t * 1.7)) / SR) * 0.12 * (0.5 + 0.5 * np.sin(t * 0.45))
    s = s + uiv
    fade = np.minimum(1, t / 0.8) * np.minimum(1, (d - t) / 0.8)
    return normalize((s * fade).astype(np.float32), 0.8)


def cigarra(d):
    n = int(d * SR); t = np.arange(n) / SR
    s = bandnoise(n, 4200, 6800) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 38 * t))) * (0.6 + 0.4 * np.sin(t * 2.1))
    return normalize((s * np.minimum(1, t / 0.4) * np.minimum(1, (d - t) / 0.4)).astype(np.float32), 0.6)


def zumbido(d):
    n = int(d * SR); t = np.arange(n) / SR
    s = 0.5 * np.sin(2 * np.pi * 60 * t) + 0.25 * np.sin(2 * np.pi * 120 * t) + 0.6 * bandnoise(n, 400, 1600)
    return normalize((s * np.minimum(1, t / 0.3) * np.minimum(1, (d - t) / 0.3)).astype(np.float32), 0.6)


def jorro(d):
    n = int(d * SR); t = np.arange(n) / SR
    s = bandnoise(n, 1500, 8000) * np.exp(-t * 0.5) * (0.8 + 0.2 * np.sin(t * 23))
    return normalize((s * np.minimum(1, t / 0.02)).astype(np.float32), 0.8)


def estalo(seed=0):
    n = int(0.09 * SR); t = np.arange(n) / SR
    rng = np.random.default_rng(seed)
    s = bandnoise(n, 2500, 9000) * np.exp(-t * 70) + 0.4 * np.sin(2 * np.pi * (1800 + 900 * rng.random()) * t) * np.exp(-t * 90)
    return normalize(s.astype(np.float32), 0.9)


def partida(d=0.42):
    # motor de arranque fraco: "rrr" que morre
    n = int(d * SR); t = np.arange(n) / SR
    f = 28 * np.exp(-t * 2.5) + 8
    puls = 0.5 + 0.5 * np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR))
    s = bandnoise(n, 80, 900) * puls * np.exp(-t * 3)
    return normalize(s.astype(np.float32), 0.8)


def queda(d=3.2):
    n = int(d * SR); t = np.arange(n) / SR
    f = 1400 * np.exp(-t * 1.0) + 90
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * (0.6 + 0.4 * np.sin(t * 30)) * np.minimum(1, t / 0.05) * np.minimum(1, (d - t) / 0.2)
    return normalize(s.astype(np.float32), 0.5)


def build_sfx(ev, dur):
    E = ev["eventos"]
    bus = Bus(dur)
    bus.add(sfx_whoosh(0.9, 300, 5000), 0.2, 0.35)
    bus.add(queda(3.2), 0.6, 0.22); bus.add(vento(3.0, seed=7), 1.2, 0.3)
    for j in range(6):
        bus.add(estalo(j), 3.0 + j * 0.13, 0.35)
    bus.add(cigarra(4.0), 4.3, 0.22)                                   # verão: cigarras
    for t0 in (E["m10"], E["m30"], E["m60"]):                          # cronômetro pula
        bus.add(sfx_whoosh(0.8, 300, 6000), t0 - 0.3, 0.4); bus.add(ding(2, 990.0), t0 + 0.4, 0.35)
    bus.add(vento(12.0, seed=1), 8.0, 0.55)                            # frente fria
    bus.add(vento(20.4, 200, 1400, seed=2), 19.6, 0.32)
    bus.add(vento(22.6, 180, 1100, seed=3), 39.4, 0.2)
    bus.add(zumbido(4.0), 15.9, 0.3)                                   # ar-condicionado no quente
    bus.add(sfx_boom(0.6, 140, 70, 3000, 1.0), E["cano"], 0.6); bus.add(jorro(3.4), E["cano"] + 0.02, 0.45)
    for j in range(10):
        bus.add(estalo(10 + j), 26.0 + j * 0.2 + 0.07 * (j % 3), 0.28)
    for j in range(3):                                                 # carro: "tec tec tec", não pega
        bus.add(sfx_click(), E["tec"] + j * 0.95, 0.6); bus.add(partida(0.45), E["tec"] + 0.05 + j * 0.95, 0.5)
    bus.add(sfx_boom(0.4, 90, 50, 1500, 0.8), E["tec"] + 0.4, 0.4)
    bus.add(sfx_boom(0.35, 160, 90, 1800, 1.0), E["esgotado"] + 1.0, 0.45)
    for j in range(16):                                                # geada se formando
        bus.add(estalo(30 + j), E["geada"] + j * 0.17 + 0.05 * (j % 4), 0.2)
    for j in range(6):                                                 # placa congela
        bus.add(estalo(60 + j), E["congela"] + j * 0.08, 0.45)
    bus.add(np.stack([sub_drop(), sub_drop()]), E["congela"], 0.4)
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
