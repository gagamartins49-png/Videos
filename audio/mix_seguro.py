"""
Mixagem segura (regra do canal): NENHUM som (música, aplausos, tambores, multidão, explosões)
pode ficar mais alto que a narração — nem durante a fala nem nas pausas.

    from mix_seguro import mix_seguro
    mix, fundo = mix_seguro(voice, bed, SR)    # voice: mono (n,), bed: estéreo (2, n)

  * referência = volume médio (RMS) da fala, medido só nos trechos em que há voz;
  * o fundo é medido em janelas curtas (60 ms, olhando 150 ms à frente) e recebe ganho para
    nunca passar de -14 dB da fala enquanto ela fala e de -8 dB nas pausas;
  * os picos do fundo ficam abaixo de 45 % do pico da voz (limitador suave);
  * imprime no log o pior caso medido (precisa sair <= -6 dB) e falha se a regra quebrar.
"""
import numpy as np
from scipy.ndimage import maximum_filter1d, minimum_filter1d, uniform_filter1d

FALA_DB = -14.0     # fundo enquanto há narração
PAUSA_DB = -8.0     # fundo nas pausas da narração
PICO_REL = 0.45     # pico do fundo em relação ao pico da voz
LIMITE_DB = -6.0    # checagem final: nenhuma janela do fundo pode passar disso


def _rms_janela(x, sr, win=0.06):
    n = max(1, int(sr * win))
    return np.sqrt(uniform_filter1d(x.astype(np.float64) ** 2, n, mode="nearest") + 1e-12)


def mix_seguro(voice, bed, sr, voz_ativa_db=-30.0):
    voice = np.asarray(voice, dtype=np.float64)
    bed = np.asarray(bed, dtype=np.float64)
    n = min(voice.shape[-1], bed.shape[-1])
    voice, bed = voice[:n], bed[:, :n]
    vr = _rms_janela(voice, sr)
    pico_v = np.max(np.abs(voice))
    if pico_v < 1e-6:                      # sem narração (teste --no-tts): só deixa o fundo moderado
        g = 0.5 / (np.max(np.abs(bed)) + 1e-9)
        out = bed * g
        return out.astype(np.float32), out.astype(np.float32)
    ativo = vr > pico_v * 10 ** (voz_ativa_db / 20)
    ref = np.sqrt(np.mean(voice[ativo] ** 2)) if np.any(ativo) else np.sqrt(np.mean(voice ** 2))
    # voz "ligada" com folga: 150 ms antes (olhar à frente) e 250 ms depois
    a = maximum_filter1d(ativo.astype(np.float32), int(sr * 0.4), origin=int(sr * 0.05), mode="nearest") > 0.5
    teto = np.where(a, ref * 10 ** (FALA_DB / 20), ref * 10 ** (PAUSA_DB / 20))
    br = _rms_janela(np.max(np.abs(bed), axis=0), sr)
    br = maximum_filter1d(br, int(sr * 0.15), origin=-int(sr * 0.05), mode="nearest")   # olha à frente
    g = np.minimum(1.0, teto / (br + 1e-9))
    g = minimum_filter1d(g, int(sr * 0.12), mode="nearest")
    g = uniform_filter1d(g, int(sr * 0.08), mode="nearest")                              # sem cliques
    fundo = bed * g[None, :]
    lim = PICO_REL * pico_v                                                               # limitador de pico
    fundo = lim * np.tanh(fundo / lim)
    mix = fundo + voice[None, :]
    pk = np.max(np.abs(mix))
    if pk > 0.97:
        mix *= 0.97 / pk
        fundo_out = fundo * 0.97 / pk
    else:
        fundo_out = fundo
    # checagem: pior janela do fundo em relação à fala
    pior = 20 * np.log10(np.max(_rms_janela(np.max(np.abs(fundo), axis=0), sr, 0.3)) / ref)
    print(f"Mix seguro: pior trecho do fundo = {pior:+.1f} dB em relação à fala (limite {LIMITE_DB:+.0f} dB)", flush=True)
    if pior > LIMITE_DB:
        raise SystemExit("ERRO: algum som do fundo ficou alto demais perto da narração")
    return mix.astype(np.float32), fundo_out.astype(np.float32)
