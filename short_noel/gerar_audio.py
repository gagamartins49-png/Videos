#!/usr/bin/env python3
"""
Trilha do Short "E se o Papai Noel tivesse só 1 hora para entregar todos os presentes do mundo?" (62 s, loop) — Projeto E se? #032

  * narração edge-tts (pt-BR-AntonioNeural, modo natural) e envelope da voz (boca do Interrogador);
  * música festiva 100% procedural (melodia própria, nenhuma música real): guizos de trenó, celesta,
    baixo pulsado, bumbo e acordes brilhantes em Ré maior; a intensidade muda por cena;
  * efeitos: vento conforme a velocidade, decolagem mágica, estrondos sônicos, presentes lançados
    (pop) e caindo (brilho), fogo (rugido e estalos), freada, pouso, chiado do trenó quente,
    tique-taque do último minuto, carrilhão do último presente, lareira.

Uso: node short_noel/eventos.mjs > short_noel/build/eventos.json
     python short_noel/gerar_audio.py --out short_noel/build [--no-tts]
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
    """Festiva e acelerada (128 BPM, Ré maior, progressão I-vi-IV-V), com quebras: fogo mais tenso,
    último minuto só com pulso e tique, chegada calma, entrega com subida mágica."""
    n = int(dur * SR); t = np.arange(n) / SR
    bt = 60 / 128; nb = int(dur / bt) + 2
    hz = lambda m: 440.0 * 2 ** ((m - 69) / 12)
    acordes = [(62, 66, 69), (59, 62, 66), (55, 59, 62), (57, 61, 64)]
    raiz = [38, 35, 31, 33]
    # melodia original (graus por meia batida), 2 compassos que variam
    mel = [74, None, 78, 76, 74, None, 69, 71, 73, None, 76, 74, 71, None, 69, None,
           74, None, 78, 81, 78, 76, 74, None, 76, None, 73, 69, 71, 73, 74, None]
    kickL, belL, celL, padL, basL, hatL = (np.zeros(n, np.float32) for _ in range(6))
    for b in range(nb):
        at = b * bt; cmp_ = (b // 4) % 4; ac = acordes[cmp_]
        place(kickL, kick() * 0.9, at)
        if b % 2 == 1: place(hatL, clap() * 0.5, at)
        for h in range(4): place(belL, guizo(0.08, b * 4 + h) * (1.0 if h % 2 == 0 else 0.6), at + h * bt / 4)
        place(basL, baixo(hz(raiz[cmp_]), bt * 0.9), at); place(basL, baixo(hz(raiz[cmp_] + 12), bt * 0.4), at + bt / 2, 0.6)
        if b % 4 == 0:
            for m in ac: place(padL, synth(hz(m), bt * 4, 0.3), at, 0.16)
        for h in range(2):
            nota = mel[(b * 2 + h) % len(mel)]
            if nota: place(celL, celesta(hz(nota), 0.7), at + h * bt / 2, 0.55)
    # curvas de intensidade por elemento
    P = lambda pts, vals: np.interp(t, pts, vals).astype(np.float32)
    k_int = P([0, 1.4, 1.6, 3.8, 8.0, 15.4, 26.2, 33.4, 41.0, 41.3, 44.2, 48.2, 49.6, 51.6, 55.3, 60.6, 62], [0, 0, 0.8, 0.7, 1.0, 1.0, 0.9, 1.0, 1.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.8, 0.5, 0.0])
    b_int = P([0, 1.5, 3.8, 15.4, 26.2, 33.4, 41.0, 41.3, 44.2, 48.2, 49.6, 51.6, 55.3, 62], [0.4, 0.8, 0.8, 1.0, 0.6, 1.0, 1.0, 0.25, 0.15, 0.0, 0.5, 0.35, 0.8, 0.5])
    c_int = P([0, 3.8, 8.0, 26.2, 26.4, 33.4, 41.0, 41.3, 49.4, 49.6, 51.6, 55.3, 62], [0.8, 0.8, 0.9, 0.9, 0.3, 0.9, 0.9, 0.0, 0.0, 1.0, 0.7, 0.9, 0.8])
    p_int = P([0, 8.0, 26.2, 33.4, 41.0, 44.2, 48.2, 49.6, 52, 55.3, 62], [0.6, 0.8, 1.0, 0.8, 0.6, 0.5, 0.4, 1.0, 0.7, 0.8, 0.6])
    mono = kickL * k_int * 0.8 + hatL * k_int * 0.5 + belL * b_int * 0.45 + celL * c_int * 0.7 + padL * p_int + basL * k_int * 0.8
    # fogo: drone grave tenso por baixo
    tens = P([0, 26.2, 27, 33.4, 34, 62], [0, 0, 1, 1, 0, 0])
    drone = sos_filter(sum(np.sin(2 * np.pi * f * t) for f in (36.7, 55.0, 77.8)) * 0.3 + sos_filter(brown(n), "lowpass", 150, 2) * 0.4, "lowpass", 500, 2)
    mono = mono + drone * tens * 0.6
    return np.stack([reverb(mono, 1.6, 0.22, seed=1), reverb(np.roll(mono, 90), 1.6, 0.22, seed=2)])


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


def pop(seed):
    rng = np.random.default_rng(seed); n = int(0.16 * SR); t = np.arange(n) / SR
    f = 300 + 250 * rng.random()
    s = np.sin(2 * np.pi * np.cumsum(f * (1 + 2.5 * np.exp(-t * 40))) / SR) * np.exp(-t * 30) * 0.6 + sos_filter(white(n), "bandpass", [800, 4000], 2) * np.exp(-t * 45) * 0.5
    return s.astype(np.float32)


def brilho(seed):
    rng = np.random.default_rng(seed); n = int(0.5 * SR); t = np.arange(n) / SR
    f = 1800 + 1600 * rng.random()
    return ((np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * f * 1.5 * t)) * np.exp(-t * 9) * 0.35).astype(np.float32)


def rugido(d):
    n = int(d * SR); t = np.arange(n) / SR
    s = sos_filter(brown(n), "lowpass", 380, 2) * 2.0 + bandnoise(n, 300, 1800) * 0.5 * (0.7 + 0.3 * np.sin(2 * np.pi * 5.3 * t) * np.sin(2 * np.pi * 1.1 * t))
    return (s * np.minimum(1, t / 0.6) * np.minimum(1, (d - t) / 1.2)).astype(np.float32)


def freada(d=2.2):
    n = int(d * SR); t = np.arange(n) / SR
    f = 1500 * np.exp(-t * 0.8) + 300
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.25 * (0.6 + 0.4 * np.sin(2 * np.pi * 31 * t)) + bandnoise(n, 1500, 6000) * 0.5
    return (s * np.minimum(1, t / 0.05) * np.exp(-t * 0.9)).astype(np.float32)


def chiado(d):
    n = int(d * SR); t = np.arange(n) / SR
    return (sos_filter(white(n), "highpass", 4500, 2) * 0.35 * np.minimum(1, t / 0.3) * np.exp(-t * 0.35)).astype(np.float32)


def carrilhao():
    notas = [1174.7, 1480.0, 1760.0, 2349.3, 2960.0]
    out = np.zeros(int(2.6 * SR), np.float32)
    for k, f in enumerate(notas):
        place(out, celesta(f, 1.6) * (1.2 - 0.1 * k), k * 0.09)
    return out


def build_sfx(ev, dur):
    E = ev["eventos"]
    cenas = {c[0]: (c[1], c[2]) for c in ev["cenas"]}
    bus = Bus(dur)
    # guizos das renas paradas + decolagem
    for k in range(12): bus.add(guizo(0.09, 300 + k), 0.12 * k + 0.2, 0.25)
    bus.add(sfx_whoosh(1.4, 200, 5000), E["decola"] - 0.2, 0.45); bus.add(sfx_riser(1.6), 0.0, 0.18)
    for k in range(8): bus.add(brilho(900 + k), E["decola"] + 0.08 * k, 0.25)
    # vento conforme a velocidade
    bus.add(vento(dur, [0, 1.5, 3.8, 8.0, 13.0, 26.2, 33.4, 41.0, 44.0, 60.6, 61, 62], [0, 0, 0.35, 0.4, 1.0, 1.0, 0.9, 0.85, 0.0, 0.0, 0.0, 0.0]), 0.0, 0.32)
    # estrondos sônicos
    bus.add(sfx_riser(1.3), E["boom1"] - 1.3, 0.3)
    for k in ("boom1", "boom2", "boom3"):
        bus.add(sfx_boom(1.6, 90, 30, 1800, 1.0), E[k], 0.75); bus.add(estalos(0.12, 5), E[k], 0.35)
    # transições de cidade + presentes (pop ao lançar, brilho ao cair)
    for nome in ("toquio", "cairo", "paris", "londres", "rio", "novayork", "mexico"):
        t0, t1 = cenas[nome]
        bus.add(sfx_whoosh(0.7, 300, 4500), t0 - 0.15, 0.3)
        k = 0
        while t0 + k * 0.1 < t1:
            ta = t0 + k * 0.1
            bus.add(pop(k + int(t0 * 10)), ta, 0.16 if k % 2 else 0.22)
            if k % 3 == 0: bus.add(brilho(k + int(t0 * 7)), ta + 1.45, 0.12)
            k += 1
    # fogo: rugido crescente, estalos, labareda
    bus.add(sfx_boom(1.2, 60, 25, 1000, 1.0), E["fogo"], 0.5)
    bus.add(rugido(15.5), 26.4, 0.28); bus.add(estalos(14.0, 21), 27.5, 0.22)
    bus.add(sfx_whoosh(1.2, 150, 3000), E["chamas"] - 0.2, 0.55); bus.add(sub_drop(), E["chamas"], 0.35)
    # último minuto: tique-taque acelerando, freada, pouso, chiado do trenó quente
    k = 41.0
    while k < E["presente"] - 0.2:
        bus.add(tique(), k, 0.35 + 0.3 * (k - 41) / 8.6); k += 1.0 if k < 47 else 0.5
    bus.add(freada(2.4), E["freia"], 0.45)
    bus.add(sfx_boom(0.6, 110, 50, 1500, 1.0), E["pousa"], 0.45); bus.add(sos_filter(white(int(0.4 * SR)), "lowpass", 1200, 2) * np.exp(-np.arange(int(0.4 * SR)) / SR * 10), E["pousa"], 0.4)
    bus.add(chiado(5.0), E["pousa"], 0.3)
    for k in range(6): bus.add(guizo(0.12, 700 + k), 45.3 + 0.55 * k, 0.12)
    # lareira na sala, carrilhão do último presente, missão cumprida
    bus.add(estalos(7.0, 33) * 0.6, 48.2, 0.25)
    bus.add(carrilhao(), E["presente"], 0.6); bus.add(sfx_riser(1.0), E["presente"] - 1.0, 0.2)
    bus.add(ding(3, 1174.7), E["presente"] + 1.0, 0.35)
    bus.add(sfx_whoosh(0.9, 300, 4000), E["enquete"] - 0.2, 0.3)
    for k in range(10): bus.add(guizo(0.09, 500 + k), 60.7 + 0.12 * k, 0.22)
    bus.add(sfx_riser(1.6), dur - 1.6, 0.25)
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
