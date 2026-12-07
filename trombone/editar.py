#!/usr/bin/env python3
"""
Editor dos vídeos de Trombone Champ (TikTok, 9:16, em inglês).

Foco na gameplay ruim: narração curta e "confiante demais" (voz edge-tts, opcional) contrastando
com os erros, legendas de meme curtas, zoom e tremor nos erros,
efeitos sonoros gerados por código (nenhum áudio de meme protegido), contador de erros opcional,
gancho no início e chamada no final. Fundo = a própria gameplay desfocada (não é tela dividida).

Uso: python trombone/editar.py trombone/videos/idol_p1.json <gravacao.mp4> <saida.mp4>
"""
import json
import math
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from scipy.io import wavfile

HERE = Path(__file__).resolve().parent
F_TEXTO = str(HERE / "fontes" / "Inter-ExtraBold.otf")
F_TITULO = str(HERE / "fontes" / "InterDisplay-Black.otf")
F_EMOJI = str(HERE / "fontes" / "NotoColorEmoji.ttf")
W, H, FPS, SR = 1080, 1920, 30, 48000
GY = 640                     # topo da gameplay (1080x608)
GH = 608


# ------------------------------------------------------------------ texto com emoji (Pillow)
def _eh_emoji(ch):
    o = ord(ch)
    return o >= 0x1F000 or 0x2600 <= o <= 0x27BF or o in (0xFE0F, 0x200D) or 0x1F1E6 <= o <= 0x1F1FF


def _partes(s):
    out, buf, emo = [], "", None
    i = 0
    while i < len(s):
        ch = s[i]
        e = _eh_emoji(ch)
        if e and 0x1F1E6 <= ord(ch) <= 0x1F1FF and i + 1 < len(s):   # bandeira = 2 indicadores regionais
            if buf: out.append((buf, emo)); buf = ""
            out.append((s[i:i + 2], True)); i += 2; emo = None; continue
        if emo is None or e == emo: buf += ch
        else: out.append((buf, emo)); buf = ch
        emo = e; i += 1
    if buf: out.append((buf, emo))
    return out


def caixa_png(txt, tam=52, larg_max=880):
    """Legenda da narração: caixa branca arredondada com texto preto (estilo 'texto' do TikTok)."""
    fnt = ImageFont.truetype(F_TEXTO, tam)
    pal, linhas, atual = txt.split(" "), [], ""
    for p in pal:
        t = (atual + " " + p).strip()
        if fnt.getlength(t) > larg_max and atual: linhas.append(atual); atual = p
        else: atual = t
    linhas.append(atual)
    lh = int(tam * 1.25); pad = 22
    img = Image.new("RGBA", (W, lh * len(linhas) + 2 * pad + 20), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    for k, l in enumerate(linhas):
        w = fnt.getlength(l); x = (W - w) / 2; y = 10 + pad // 2 + k * lh
        d.rounded_rectangle((x - pad, y - 8, x + w + pad, y + lh - 2), radius=18, fill=(255, 255, 255, 245))
        d.text((x, y), l, font=fnt, fill=(15, 15, 20))
    return img


def narracao(cfg, tmp, dur):
    """Gera cada fala com edge-tts; devolve [(ini, fim, texto, wav)] e registra os tempos (checagem de sobreposição)."""
    falas = cfg.get("narracao") or []
    if not falas: return []
    import asyncio
    import edge_tts
    out, prox_livre = [], 0.0
    for k, (t, txt) in enumerate(falas):
        mp3, wav = tmp / f"voz{k}.mp3", tmp / f"voz{k}.wav"
        for tent in range(4):
            try:
                asyncio.run(edge_tts.Communicate(txt, cfg.get("voz", "en-US-BrianNeural"), rate=cfg.get("velocidade", "+0%")).save(str(mp3))); break
            except Exception as e:  # rede instável: tenta de novo
                print("tts falhou, tentando de novo:", e, flush=True)
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(mp3), "-ar", str(SR), "-ac", "1", str(wav)], check=True)
        sr, x = wavfile.read(wav); d = len(x) / sr
        ini = max(t, prox_livre)
        if ini > t: print(f"  AVISO: fala {k} empurrada de {t:.2f}s para {ini:.2f}s (sobreposição)", flush=True)
        fim = ini + d
        if fim > dur: print(f"  AVISO: fala {k} passa do fim do vídeo ({fim:.2f}s > {dur:.2f}s)", flush=True)
        print(f"  [{k:02d}] {ini:6.2f}s  dur {d:4.2f}s  -> {fim:6.2f}s  {txt}", flush=True)
        out.append((ini, fim, txt, wav)); prox_livre = fim + 0.15
    for a, b, txt in cfg.get("legendas", []):
        for ini, fim, t2, _ in out:
            if a < fim and b > ini: print(f"  AVISO: legenda '{txt}' ({a}-{b}) cruza a fala '{t2}' ({ini:.1f}-{fim:.1f})", flush=True)
    return out


def texto_png(linhas, tam, fonte=F_TEXTO, cor=(255, 255, 255), contorno=10, larg_max=960, destaque=None):
    """Linhas centralizadas, contorno preto grosso e sombra (estilo legenda do TikTok)."""
    fnt = ImageFont.truetype(fonte, tam)
    femo = ImageFont.truetype(F_EMOJI, 109)
    escala_e = tam / 109 * 1.05
    def medir(l):
        w = 0
        for txt, e in _partes(l):
            w += int(109 * escala_e) + 6 if e else fnt.getlength(txt)
        return w
    # quebra de linha automática
    final = []
    for l in linhas:
        pal, atual = l.split(" "), ""
        for p in pal:
            t = (atual + " " + p).strip()
            if medir(t) > larg_max and atual: final.append(atual); atual = p
            else: atual = t
        final.append(atual)
    lh = int(tam * 1.18)
    img = Image.new("RGBA", (W, lh * len(final) + 2 * contorno + 30), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    for k, l in enumerate(final):
        x = (W - medir(l)) / 2; y = contorno + 10 + k * lh
        c = destaque if (destaque and k == len(final) - 1) else cor
        for txt, e in _partes(l):
            if e:
                em = Image.new("RGBA", (160, 160), (0, 0, 0, 0)); ImageDraw.Draw(em).text((0, 0), txt, font=femo, embedded_color=True)
                bb = em.getbbox() or (0, 0, 109, 109); em = em.crop(bb)
                s = int(109 * escala_e); em = em.resize((max(1, int(em.width * escala_e)), max(1, int(em.height * escala_e))), Image.LANCZOS)
                img.alpha_composite(em, (int(x) + 3, int(y + tam * 0.12)))
                x += s + 6
            else:
                d.text((x, y), txt, font=fnt, fill=c, stroke_width=contorno, stroke_fill=(0, 0, 0))
                x += fnt.getlength(txt)
    sombra = Image.new("RGBA", img.size, (0, 0, 0, 0)); sombra.paste((0, 0, 0, 140), mask=img.split()[3])
    sombra = sombra.filter(ImageFilter.GaussianBlur(8))
    base = Image.new("RGBA", img.size, (0, 0, 0, 0)); base.alpha_composite(sombra, (0, 6)); base.alpha_composite(img)
    return base


# ------------------------------------------------------------------ efeitos sonoros (gerados)
def env(n, a, d):
    t = np.arange(n) / SR
    return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / d)


def sfx(tipo):
    if tipo == "boom":       # pancada grave com distorção (estilo "boom" de meme, sintetizado)
        n = int(1.6 * SR); t = np.arange(n) / SR
        f = 48 + 70 * np.exp(-t * 9)
        s = np.tanh(3 * np.sin(2 * np.pi * np.cumsum(f) / SR)) * env(n, 0.003, 0.45)
        s += np.random.default_rng(1).standard_normal(n) * env(n, 0.001, 0.02) * 0.4
        return s * 0.9
    if tipo == "brilho":     # brilho/acerto
        n = int(1.2 * SR); t = np.arange(n) / SR
        return sum(np.sin(2 * np.pi * f * t) * np.exp(-t * (3 + k)) * (t > k * 0.06) for k, f in enumerate((1568, 2093, 2637, 3136))) * 0.22
    if tipo == "buzina":     # buzzer de erro
        n = int(0.55 * SR); t = np.arange(n) / SR
        s = np.sign(np.sin(2 * np.pi * 140 * t)) * 0.5 + np.sign(np.sin(2 * np.pi * 147 * t)) * 0.5
        return s * np.minimum(1, (0.55 - t) / 0.05) * 0.35
    if tipo == "triste":     # "uá-uá-uá-uááá" descendo
        out = []
        for k, (f, d) in enumerate(((293.7, 0.42), (277.2, 0.42), (261.6, 0.42), (246.9, 1.3))):
            n = int(d * SR); t = np.arange(n) / SR
            vib = 1 + (0.03 * np.sin(2 * np.pi * 6 * t) if k == 3 else 0)
            ph = 2 * np.pi * np.cumsum(f * vib) / SR
            s = sum((1 / h) * np.sin(h * ph) for h in range(1, 9)) * np.minimum(1, t / 0.04) * np.minimum(1, (d - t) / 0.08)
            out.append(s * 0.35)
        return np.concatenate(out)
    raise ValueError(tipo)


# ------------------------------------------------------------------ montagem
def main():
    cfg_p, src, out = Path(sys.argv[1]), sys.argv[2], sys.argv[3]
    cfg = json.loads(cfg_p.read_text(encoding="utf-8"))
    t0, t1 = cfg["inicio"], cfg["fim"]; dur = t1 - t0
    tmp = Path(tempfile.mkdtemp(prefix="tromb_"))
    entradas, filtros = [], []

    falas = narracao(cfg, tmp, dur)
    # imagens (gancho, cabeçalho, legendas, falas, chamada final)
    imgs = []   # (arquivo, y, ini, fim)
    def add_img(png, y, a, b):
        p = tmp / f"img{len(imgs)}.png"; png.save(p); imgs.append((p, y, a, b))
    add_img(texto_png(cfg["gancho"], 92, F_TITULO, destaque=(255, 214, 64), contorno=12), 230, 0, 2.9)
    add_img(texto_png([cfg["cabecalho"]], 40, contorno=7), GY - 78, 2.9, cfg["cta_inicio"])
    for a, b, txt in cfg["legendas"]:
        add_img(texto_png([txt], 70, contorno=10, larg_max=860), GY + GH + 40, a, b)
    for ini, fim, txt, _ in falas:
        if ini < 2.9: continue   # a fala do gancho já está no título
        add_img(caixa_png(txt), GY + GH + 40, ini, min(dur, fim + 0.25))
    add_img(texto_png([cfg["cta"][0]], 80, F_TITULO, contorno=12, destaque=(255, 214, 64)), 250, cfg["cta_inicio"], dur)
    add_img(texto_png([cfg["cta"][1]], 46, contorno=8), 400, cfg["cta_inicio"] + 0.4, dur)

    # zoom (zoompan por quadro) — bumps suaves nos erros
    zs, xs, ys = [], [], []
    for (a, d, cx, cy, z) in cfg["zooms"]:
        b = f"between(it,{a},{a + d})*sin(PI*(it-{a})/{d})"
        zs.append(f"{z - 1}*{b}")
        xs.append(f"({cx})*{b}"); ys.append(f"({cy})*{b}")
    zexp = "1+" + "+".join(zs) if zs else "1"
    pesos = "+".join(f"between(it,{a},{a + d})*sin(PI*(it-{a})/{d})" for (a, d, *_r) in cfg["zooms"]) or "0"
    cxe = f"(({'+'.join(xs) or '0'})+640*(1-min(1,{pesos})))"
    cye = f"(({'+'.join(ys) or '0'})+360*(1-min(1,{pesos})))"
    zoom = (f"zoompan=z='{zexp}':x='max(0,min(iw-iw/zoom,{cxe}-iw/zoom/2))':y='max(0,min(ih-ih/zoom,{cye}-ih/zoom/2))'"
            f":d=1:s=1080x608:fps={FPS}")
    trem = "+".join(f"between(t,{a},{a + 0.45})*22*sin(t*95)*exp(-(t-{a})*7)" for a in cfg["tremor"]) or "0"

    # contador de erros (drawtext com soma de degraus)
    conta = "+".join(f"gte(t,{e})" for e in cfg.get("erros", [])) or "0"
    f_esc = F_TEXTO.replace(":", "\\:")

    entradas += ["-ss", str(t0), "-t", str(dur), "-i", src]
    for p, *_ in imgs:
        entradas += ["-loop", "1", "-t", str(dur), "-i", str(p)]
    g = [f"[0:v]fps={FPS},split[a][b]",
         "[a]scale=-2:1920,crop=1080:1920,boxblur=28:4,eq=brightness=-0.28:saturation=1.25[bg]",
         f"[b]{zoom},setsar=1[fg]",
         f"[bg][fg]overlay=x='{trem}':y={GY}[v0]"]
    cur = "v0"
    for k, (p, y, a, b) in enumerate(imgs):
        i = k + 1
        g.append(f"[{i}:v]format=rgba,fade=in:st={a}:d=0.12:alpha=1,fade=out:st={max(a, b - 0.15)}:d=0.15:alpha=1[i{i}]")
        g.append(f"[{cur}][i{i}]overlay=x=0:y='{y}+18*exp(-(t-{a})*14)*gte(t,{a})':enable='between(t,{a},{b})'[v{i}]")
        cur = f"v{i}"
    if cfg.get("contador"):   # contador de erros (desligado por padrão)
        g.append(f"[{cur}]drawtext=fontfile='{f_esc}':text='fails\\: %{{eif\\:{conta}\\:d}}':x=w-tw-48:y={GY - 74}:fontsize=42:"
                 f"fontcolor=0xff5a5a:borderw=6:bordercolor=black:enable='gte(t,2.9)*lt(t,{cfg['cta_inicio']})'[vout]")
    else:
        g.append(f"[{cur}]null[vout]")

    # áudio: jogo + efeitos
    n = int(dur * SR)
    fx = np.zeros(n, dtype=np.float32)
    for (a, tipo) in cfg["sfx"]:
        s = sfx(tipo); i0 = int(a * SR); m = min(len(s), n - i0)
        if m > 0: fx[i0:i0 + m] += s[:m]
    for ini, fim, txt, wav in falas:
        sr, x = wavfile.read(wav); x = x.astype(np.float32) / 32768 * 1.25
        i0 = int(ini * SR); m = min(len(x), n - i0)
        if m > 0: fx[i0:i0 + m] += x[:m]
    wavfile.write(tmp / "fx.wav", SR, (np.clip(fx, -1, 1) * 32767).astype(np.int16))
    entradas += ["-i", str(tmp / "fx.wav")]
    ia = len(imgs) + 1
    duck = "+".join(f"between(t,{a},{a + 0.6})" for a, _ in cfg["sfx"]) or "0"
    duckv = "+".join(f"between(t,{ini - 0.1},{fim + 0.1})" for ini, fim, *_ in falas) or "0"
    g.append(f"[0:a]aresample={SR},volume='(1-0.35*min(1,{duck}))*(1-0.55*min(1,{duckv}))':eval=frame[ga]")
    g.append(f"[{ia}:a]aresample={SR},volume=1.1[fa]")
    g.append("[ga][fa]amix=inputs=2:normalize=0,alimiter=limit=0.95[aout]")

    cmd = ["ffmpeg", "-y", "-v", "error", *entradas, "-filter_complex", ";".join(g), "-map", "[vout]", "-map", "[aout]",
           "-t", str(dur), "-c:v", "libx264", "-preset", "medium", "-crf", "17", "-pix_fmt", "yuv420p", "-r", str(FPS),
           "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", out]
    subprocess.run(cmd, check=True)
    print("OK ->", out)


if __name__ == "__main__":
    main()
