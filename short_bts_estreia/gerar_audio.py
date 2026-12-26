#!/usr/bin/env python3
"""
Trilha do Short "Como eles começaram: BTS — parte 2" (76 s, loop) — Projeto E se? #035

  * narração edge-tts (pt-BR-AntonioNeural, modo natural) e envelope da voz (boca do Interrogador);
  * música 100% procedural e original (nenhuma música do grupo): batida pop em Lá menor (vi-IV-I-V) na
    estreia, quebra íntima na convivência, silêncio na briga, volta no treino e explode na vitória;
  * efeitos: plateia pequena e palmas tímidas, vozes abafadas da briga, "toca aqui", tênis rangendo,
    notificações do vídeo para os fãs, aplausos do prêmio, rufar de tambor, canhão de confete e torcida.

Uso: node short_bts_estreia/eventos.mjs > short_bts_estreia/build/eventos.json
     python short_bts_estreia/gerar_audio.py --out short_bts_estreia/build [--no-tts]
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


def guizo(d=0.09, seed=0):
    n = int(d * SR); t = np.arange(n) / SR; rng = np.random.default_rng(seed)
    s = sum(np.sin(2 * np.pi * f * t + rng.random() * 6) for f in (4200 + 600 * rng.random(), 5300 + 700 * rng.random(), 6900 + 500 * rng.random(), 8100))
    s = s * 0.18 + sos_filter(white(n), "highpass", 6000, 2) * 0.5
    return (s * np.exp(-t * 38) * np.minimum(1, t / 0.002)).astype(np.float32)


def celesta(f, d=0.6):
    n = int(d * SR); t = np.arange(n) / SR
    s = np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * f * 2 * t) * np.exp(-t * 6) + 0.12 * np.sin(2 * np.pi * f * 4.01 * t) * np.exp(-t * 12)
    return (s * np.exp(-t * 4.5) * np.minimum(1, t / 0.003) * 0.5).astype(np.float32)


def baixo(f, d):
    n = int(d * SR); t = np.arange(n) / SR
    s = np.sin(2 * np.pi * f * t) + 0.3 * np.sin(2 * np.pi * 2 * f * t)
    return (sos_filter(s, "lowpass", 600, 2) * env_ad(n, 0.005, d * 0.6) * 0.6).astype(np.float32)


def music(dur):
    """Original: 100 BPM, Lá menor, Am-F-C-G. Intensidade por cena (íntimo -> pop -> sonho -> estádio)."""
    n = int(dur * SR); t = np.arange(n) / SR
    bt = 60 / 100; nb = int(dur / bt) + 2
    hz = lambda m: 440.0 * 2 ** ((m - 69) / 12)
    acordes = [(57, 60, 64), (53, 57, 60), (55, 60, 64), (55, 59, 62)]
    raiz = [33, 29, 36, 31]
    mel = [76, None, 72, 74, 76, None, 79, 76, 77, None, 76, 72, 69, None, None, 72,
           72, None, 74, 76, 79, None, 76, 74, 74, None, 72, 71, 72, None, None, None]
    kickL, clapL, hatL, celL, padL, basL, arpL = (np.zeros(n, np.float32) for _ in range(7))
    for b in range(nb):
        at = b * bt; cmp_ = (b // 4) % 4; ac = acordes[cmp_]
        place(kickL, kick() * 0.9, at)
        if b % 2 == 1: place(kickL, kick() * 0.5, at + bt * 0.75)
        if b % 2 == 1: place(clapL, clap() * 0.6, at)
        for h in range(2): place(hatL, hat(h == 1 and b % 4 == 3), at + h * bt / 2, 0.8 if h else 0.5)
        place(basL, baixo(hz(raiz[cmp_]), bt * 0.85), at); place(basL, baixo(hz(raiz[cmp_]), bt * 0.3), at + bt * 0.5, 0.5)
        if b % 4 == 0:
            for m in ac: place(padL, synth(hz(m), bt * 4, 0.25), at, 0.15)
        for h in range(4): place(arpL, celesta(hz(ac[h % 3] + 12 * (h // 3)), 0.5), at + h * bt / 4, 0.3)
        for h in range(2):
            nota = mel[(b * 2 + h) % len(mel)]
            if nota: place(celL, celesta(hz(nota), 0.9), at + h * bt / 2, 0.6)
    P = lambda pts, vals: np.interp(t, pts, vals).astype(np.float32)
    k_int = P([0, 3.9, 4.0, 13.4, 14.0, 22.1, 22.5, 25.9, 26.4, 30.0, 30.4, 42.1, 42.4, 47.5, 47.9, 52.6, 52.8, 56.6, 57.0, 61.0, 61.1, 67.8, 68.2, 74.8, 76],
              [0, 0, 1.0, 1.0, 0.3, 0.3, 0.0, 0.0, 0.25, 0.25, 0.7, 0.7, 0.85, 0.85, 0.0, 0.0, 1.0, 1.0, 0.0, 0.0, 1.0, 1.0, 0.7, 0.7, 0.0])
    a_int = P([0, 3.9, 13.6, 22.3, 25.9, 30, 42.1, 47.7, 52.6, 56.6, 61, 68, 76], [0.5, 0.8, 0.7, 0.3, 0.6, 0.8, 0.9, 0.4, 1.0, 0.5, 1.0, 0.9, 0.5])
    c_int = P([0, 3.9, 13.6, 22.3, 25.9, 30, 42.1, 47.7, 52.6, 56.6, 61, 68, 76], [0.7, 0.9, 0.9, 0.4, 0.9, 0.9, 1.0, 0.6, 0.8, 0.5, 1.0, 1.0, 0.7])
    p_int = P([0, 13.6, 22.3, 25.9, 47.7, 52.6, 56.6, 61, 68, 76], [0.8, 0.8, 1.1, 0.9, 1.1, 0.8, 1.1, 1.2, 1.0, 0.8])
    mono = kickL * k_int * 0.85 + clapL * k_int * 0.55 + hatL * k_int * 0.4 + basL * np.maximum(k_int, 0.35) * 0.8 + celL * c_int * 0.7 + arpL * a_int * 0.45 + padL * p_int
    return np.stack([reverb(mono, 1.8, 0.24, seed=1), reverb(np.roll(mono, 90), 1.8, 0.24, seed=2)])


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


def multidao(d, forca=1.0, seed=0):
    # torcida gritando: ruído de banda larga com "vogais" (formantes) e pulsos
    n = int(d * SR); t = np.arange(n) / SR
    rng = np.random.default_rng(seed)
    s = bandnoise(n, 300, 3200) * 0.7 + bandnoise(n, 700, 1300) * 0.5
    for k in range(6):
        f = 260 + 220 * rng.random()
        s += 0.12 * np.sin(2 * np.pi * np.cumsum(f * (1 + 0.03 * np.sin(t * (2 + k)))) / SR)
    s *= (0.75 + 0.25 * np.sin(t * 7.5 + seed))
    fade = np.minimum(1, t / 0.35) * np.minimum(1, (d - t) / 0.5)
    return normalize((s * fade * forca).astype(np.float32), 0.85)


def medidor_bip(d, f0, f1):
    n = int(d * SR); t = np.arange(n) / SR
    f = f0 + (f1 - f0) * np.minimum(1, t / (d * 0.7))
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.5 * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 12 * t)))
    return normalize((s * np.minimum(1, (d - t) / 0.1)).astype(np.float32), 0.5)


def chuva(d):
    n = int(d * SR); t = np.arange(n) / SR
    base = bandnoise(n, 800, 9000) * 0.5 + sos_filter(brown(n), "lowpass", 400, 2) * 0.6
    gotas = sos_filter(white(n) * (R.random(n) > 0.997) * 4, "bandpass", [1500, 6000], 2)
    return (base * (0.85 + 0.15 * np.sin(2 * np.pi * 0.13 * t)) + gotas * 0.3).astype(np.float32)


def trovao_perto(d=4.5):
    n = int(d * SR); t = np.arange(n) / SR
    estalo = sos_filter(white(n), "highpass", 1500, 2) * np.exp(-t * 18) * 1.2
    boom = sfx_boom(d, 70, 30, 900, 1.0)[:n] * 1.2
    ronco = sos_filter(brown(n), "lowpass", 220, 2) * 2.2 * np.exp(-t * 0.8) * (0.7 + 0.3 * np.sin(2 * np.pi * 3.1 * t))
    return normalize((estalo + boom + ronco) * np.minimum(1, t / 0.004), 0.95)


def trovao_longe(d=5.0):
    n = int(d * SR); t = np.arange(n) / SR
    ronco = sos_filter(brown(n), "lowpass", 160, 2) * (np.minimum(1, t / 0.6)) * np.exp(-t * 0.6) * (0.6 + 0.4 * np.sin(2 * np.pi * 1.7 * t) * np.sin(2 * np.pi * 0.6 * t))
    return normalize(ronco, 0.8)


def estalos(d, seed=7):
    rng = np.random.default_rng(seed); n = int(d * SR); out = np.zeros(n, np.float32)
    k = 0.0
    while k < d - 0.1:
        m = int((0.02 + 0.05 * rng.random()) * SR); tt = np.arange(m) / SR
        z = sos_filter(white(m), "bandpass", [2000, 9000], 2) * np.exp(-tt * 60) * (0.5 + rng.random())
        place(out, z.astype(np.float32), k); k += 0.04 + 0.22 * rng.random()
    return out


def zumbido(d):
    n = int(d * SR); t = np.arange(n) / SR
    s = np.sign(np.sin(2 * np.pi * 60 * t)) * 0.3 + np.sin(2 * np.pi * 120 * t) * 0.3 + np.sin(2 * np.pi * 180 * t) * 0.15
    return (sos_filter(s, "lowpass", 900, 2) * np.minimum(1, t / 0.4) * np.minimum(1, (d - t) / 0.4) * 0.5).astype(np.float32)


def passo_agua():
    n = int(0.22 * SR); t = np.arange(n) / SR
    return (sos_filter(white(n), "bandpass", [300, 3000], 2) * np.exp(-t * 22) * 0.6 + np.sin(2 * np.pi * 90 * t) * np.exp(-t * 30) * 0.4).astype(np.float32)


def tique():
    n = int(0.08 * SR); t = np.arange(n) / SR
    return (np.sin(2 * np.pi * 1800 * t) * np.exp(-t * 60) * 0.5).astype(np.float32)


def vento(d, curva_pts, curva_vals):
    n = int(d * SR); t = np.arange(n) / SR
    v = np.interp(t, curva_pts, curva_vals).astype(np.float32)
    s = bandnoise(n, 200, 2500) * 0.6 + sos_filter(brown(n), "lowpass", 300, 2) * 1.2 + bandnoise(n, 2500, 7000) * 0.25 * v
    return (s * v * (0.85 + 0.15 * np.sin(2 * np.pi * 0.4 * t))).astype(np.float32)


def passo(seed):
    rng = np.random.default_rng(seed); n = int(0.12 * SR); t = np.arange(n) / SR
    return (sos_filter(white(n), "bandpass", [200 + 200 * rng.random(), 2500], 2) * np.exp(-t * 35) * 0.5 + np.sin(2 * np.pi * 80 * t) * np.exp(-t * 40) * 0.4).astype(np.float32)


def sininho():
    out = np.zeros(int(1.4 * SR), np.float32)
    for k, f in enumerate((1568.0, 2093.0)): place(out, celesta(f, 1.2) * 0.9, k * 0.11)
    return out


def rangido(seed):
    rng = np.random.default_rng(seed); d = 0.09 + 0.05 * rng.random(); n = int(d * SR); t = np.arange(n) / SR
    f = 2200 + 900 * rng.random() + 600 * np.sin(np.pi * t / d)
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / d) * 0.3).astype(np.float32)


def tilim(seed):
    rng = np.random.default_rng(seed); n = int(0.3 * SR); t = np.arange(n) / SR; f = 2600 + 1400 * rng.random()
    return ((np.sin(2 * np.pi * f * t) + 0.4 * np.sin(2 * np.pi * f * 2.7 * t)) * np.exp(-t * 18) * 0.3).astype(np.float32)


def palmas(d, k_pessoas=12, seed=3):
    rng = np.random.default_rng(seed); out = np.zeros(int(d * SR), np.float32)
    for p in range(k_pessoas):
        at = rng.random() * 0.3; per = 0.22 + 0.08 * rng.random()
        while at < d - 0.1:
            place(out, clap() * (0.5 + 0.5 * rng.random()), at); at += per * (0.9 + 0.2 * rng.random())
    tt = np.arange(len(out)) / SR
    return (out * np.minimum(1, tt / 0.2) * np.minimum(1, (d - tt) / 0.8)).astype(np.float32)


def vozes(d, seed=5):
    """Discussão abafada (atrás da porta): sílabas de ruído com formantes, sem palavras."""
    rng = np.random.default_rng(seed); n = int(d * SR); out = np.zeros(n, np.float32); k = 0.0
    while k < d - 0.2:
        m = int((0.08 + 0.14 * rng.random()) * SR); tt = np.arange(m) / SR; f0 = 140 + 90 * rng.random()
        v = sum(np.sin(2 * np.pi * np.cumsum(f0 * h * (1 + 0.05 * np.sin(tt * 30))) / SR) / h for h in (1, 2, 3, 4))
        v = sos_filter(v + 0.3 * white(m), "bandpass", [300 + 300 * rng.random(), 1800], 2) * np.sin(np.pi * tt / tt[-1]) ** 0.5
        place(out, v.astype(np.float32) * (0.5 + 0.5 * rng.random()), k); k += m / SR + (0.02 + 0.25 * rng.random()) * (rng.random() < 0.8) + 0.4 * (rng.random() < 0.12)
    return sos_filter(out, "lowpass", 1400, 2).astype(np.float32)


def rufar(d):
    n = int(d * SR); out = np.zeros(n, np.float32); k = 0.0; t = np.arange(n) / SR
    while k < d:
        m = int(0.06 * SR); tt = np.arange(m) / SR
        place(out, (sos_filter(white(m), "bandpass", [1500, 7000], 2) * np.exp(-tt * 50) * 0.5 + np.sin(2 * np.pi * 190 * tt) * np.exp(-tt * 40) * 0.3).astype(np.float32), k); k += 0.045
    return (out * (0.3 + 0.7 * t / d)).astype(np.float32)


def canhao():
    n = int(1.2 * SR); t = np.arange(n) / SR
    pop = sos_filter(white(n), "bandpass", [200, 4000], 2) * np.exp(-t * 30) * 1.2 + np.sin(2 * np.pi * 70 * t) * np.exp(-t * 18)
    chuva_ = sos_filter(white(n), "highpass", 4000, 2) * np.exp(-np.maximum(0, t - 0.1) * 2.5) * (t > 0.1) * 0.25
    return (pop + chuva_).astype(np.float32)


def build_sfx(ev, dur):
    E = ev["eventos"]
    bus = Bus(dur)
    # gancho: estúdio quase vazio, burburinho baixo
    bus.add(estadio(3.9) * 0.3, 0.0, 0.25); bus.add(sussurro_pad(3.9, 110.0), 0.0, 0.2)
    # estreia: palmas tímidas da plateia pequena
    bus.add(sfx_whoosh(0.8, 300, 4000), E["estreia"] - 0.2, 0.3)
    bus.add(palmas(2.2, 10, 3), 3.95, 0.35); bus.add(palmas(3.0, 4, 8), 9.5, 0.22); bus.add(estadio(9.7) * 0.25, 3.9, 0.15)
    # convivência: relógio do quarto
    bus.add(sfx_whoosh(0.8, 300, 4000), E["convive"] - 0.2, 0.3)
    for k in range(10): bus.add(tique(), 14.0 + k * 0.85, 0.16)
    # briga: vozes abafadas; paz: "toca aqui" e sininho
    bus.add(vozes(3.5), 22.4, 0.5); bus.add(vozes(0.9, 9), 26.0, 0.35)
    bus.add(clap() * 1.5, E["toca"], 0.55); bus.add(sininho(), E["toca"] + 0.05, 0.3)
    # caçula: tênis rangendo no treino
    bus.add(sfx_whoosh(0.8, 300, 4000), E["cacula"] - 0.2, 0.3)
    for k in range(16): bus.add(rangido(k + 3), 30.4 + k * 0.33 + 0.05 * (k % 3), 0.2)
    # vídeo para os fãs: notificações e comentários
    bus.add(sfx_whoosh(0.8, 300, 4000), E["fas"] - 0.2, 0.25)
    bus.add(ding(2, 1320.0), E["post"], 0.3)
    for k in range(4): bus.add(tilim(k + 70), E["post"] + 0.9 + k * 0.9, 0.3)
    for k in range(14): bus.add(guizo(0.06, k), E["post"] + 0.6 + k * 0.32, 0.08)
    # prêmio de revelação: aplausos
    bus.add(sfx_whoosh(0.9, 300, 4000), E["premio"] - 0.2, 0.3)
    bus.add(estadio(5.6) * 0.4, 42.1, 0.2); bus.add(palmas(3.2, 26, 11), E["trofeu1"], 0.45); bus.add(sfx_boom(0.8, 80, 40, 1200, 1.0), E["trofeu1"], 0.3)
    # espera: relógio triste
    bus.add(sfx_whoosh(0.8, 300, 4000), E["espera"] - 0.2, 0.25)
    for k in range(6): bus.add(tique(), 48.2 + k * 0.75, 0.18)
    # treino
    bus.add(sfx_whoosh(0.8, 300, 4000), E["treino2"] - 0.2, 0.3)
    for k in range(12): bus.add(rangido(k + 40), 52.9 + k * 0.3 + 0.05 * (k % 3), 0.2)
    # vitória: rufar, anúncio, confete, torcida
    bus.add(sfx_whoosh(0.9, 300, 4000), E["vitoria"] - 0.2, 0.3); bus.add(estadio(4.4) * 0.5, 56.6, 0.22)
    bus.add(rufar(2.0), E["anuncio"] - 2.0, 0.35)
    bus.add(sfx_boom(1.2, 70, 35, 1500, 1.0), E["anuncio"], 0.45); bus.add(canhao(), E["anuncio"], 0.4); bus.add(canhao(), E["anuncio"] + 0.15, 0.3)
    bus.add(multidao(7.0, 1.0, 4), E["anuncio"], 0.4); bus.add(palmas(6.5, 40, 21), E["anuncio"] + 0.2, 0.35)
    bus.add(ooo(3.0, 210.0), 68.5, 0.35); bus.add(ooo(3.0, 230.0), 71.5, 0.3); bus.add(multidao(7.0, 0.7, 6), 68.0, 0.25)
    bus.add(sfx_riser(1.4), dur - 1.4, 0.2)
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
