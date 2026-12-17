#!/usr/bin/env python3
"""Gera os ícones do BuildCerta WR (favicon, Apple touch, PWA) a partir do
desenho próprio em public/icon.svg: escudo dourado + check hextech sobre
azul profundo. Sem nenhuma arte da Riot.

Uso: python3 scripts/gerar-icones-app.py
Saídas em public/: favicon-16x16.png, favicon-32x32.png, favicon.ico,
apple-touch-icon.png (180), icon-192.png, icon-512.png, icon-maskable-512.png
E scripts/icones-app-dados.js com os PNG/ICO em base64: o conector do GitHub
só aceita arquivos de texto, então o plugin do Vite (scripts/favicon-vite-plugin.js)
emite os binários no build a partir desse módulo.
"""
import base64
import io
import json
import math
import os

import numpy as np
from PIL import Image, ImageDraw

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SS = 4  # supersampling


def lerp(a, b, t):
    """Interpola duas cores RGB (gradientes do ícone)."""
    return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))


def fundo(tamanho):
    """Gradiente radial azul profundo, como o do SVG."""
    y, x = np.mgrid[0:tamanho, 0:tamanho].astype(np.float32)
    cx, cy = tamanho * 0.5, tamanho * 0.32
    dist = np.sqrt((x - cx) ** 2 + (y - cy) ** 2) / (tamanho * 0.85)
    dist = np.clip(dist, 0, 1)
    paradas = [(0.0, (0x12, 0x3A, 0x52)), (0.45, (0x0A, 0x22, 0x38)), (1.0, (0x01, 0x0A, 0x13))]
    img = np.zeros((tamanho, tamanho, 3), dtype=np.uint8)
    for (t0, c0), (t1, c1) in zip(paradas, paradas[1:]):
        mascara = (dist >= t0) & (dist <= t1)
        t = np.where(mascara, (dist - t0) / (t1 - t0), 0)[..., None]
        cor = (np.array(c0) * (1 - t) + np.array(c1) * t).astype(np.uint8)
        img = np.where(mascara[..., None], cor, img)
    return Image.fromarray(img, "RGB").convert("RGBA")


def gradiente(tamanho, paradas, diagonal=True):
    """Gradiente linear entre paradas (posição, cor), como o do
    SVG de origem — o PNG precisa reproduzir o desenho próprio."""
    y, x = np.mgrid[0:tamanho, 0:tamanho].astype(np.float32)
    t = ((x + y) / (2 * tamanho)) if diagonal else (y / tamanho)
    img = np.zeros((tamanho, tamanho, 3), dtype=np.uint8)
    for (t0, c0), (t1, c1) in zip(paradas, paradas[1:]):
        mascara = (t >= t0) & (t <= t1)
        tt = np.where(mascara, (t - t0) / (t1 - t0), 0)[..., None]
        cor = (np.array(c0) * (1 - tt) + np.array(c1) * tt).astype(np.uint8)
        img = np.where(mascara[..., None], cor, img)
    return Image.fromarray(img, "RGB").convert("RGBA")


def bezier(p0, p1, p2, p3, passos=48):
    """Pontos de uma curva de Bézier cúbica (contorno do escudo)."""
    pontos = []
    for i in range(passos + 1):
        t = i / passos
        u = 1 - t
        pontos.append((
            u**3 * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t**3 * p3[0],
            u**3 * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t**3 * p3[1],
        ))
    return pontos


def contorno_escudo(escala=1.0, centro=(256, 256)):
    """Contorno do escudo hextech desenhado por código, na escala
    pedida — maskable usa escala menor para caber na zona segura."""
    """Mesmo caminho do SVG, opcionalmente reduzido em torno do centro."""
    bruto = [(256, 52), (412, 116), (412, 252)]
    bruto += bezier((412, 252), (412, 362), (348, 430), (256, 468))
    bruto += bezier((256, 468), (164, 430), (100, 362), (100, 252))
    bruto += [(100, 116)]
    return [
        (centro[0] + (x - 256) * escala, centro[1] + (y - 256) * escala)
        for x, y in bruto
    ]


def desenhar(tamanho_final, escala_escudo=1.0):
    """Desenha o ícone (fundo, escudo dourado, check) com
    supersampling e reduz ao tamanho final, para a borda não serrilhar."""
    n = 512 * SS
    img = fundo(n)
    d = ImageDraw.Draw(img, "RGBA")
    s = SS

    def pts(pontos):
        return [(x * s, y * s) for x, y in pontos]

    # losangos decorativos nos cantos (só no tamanho cheio)
    if escala_escudo == 1.0:
        for cx, cy in [(52, 50), (460, 50), (52, 462), (460, 462)]:
            d.polygon(pts([(cx, cy - 14), (cx + 14, cy), (cx, cy + 14), (cx - 14, cy)]),
                      fill=(200, 155, 60, 140))

    escudo = contorno_escudo(escala_escudo)
    # borda dourada: desenha o escudo em gradiente dourado e cobre o miolo
    mascara = Image.new("L", (n, n), 0)
    ImageDraw.Draw(mascara).polygon(pts(escudo), fill=255)
    ouro = gradiente(n, [(0, (0xF0, 0xE6, 0xD2)), (0.28, (0xC8, 0xAA, 0x6E)),
                         (0.58, (0xC8, 0x9B, 0x3C)), (1, (0x78, 0x5A, 0x28))])
    img.paste(ouro, (0, 0), mascara)

    interno = contorno_escudo(escala_escudo * 0.885)
    mascara2 = Image.new("L", (n, n), 0)
    ImageDraw.Draw(mascara2).polygon(pts(interno), fill=255)
    miolo = gradiente(n, [(0, (0x12, 0x31, 0x4D)), (0.55, (0x0A, 0x1C, 0x30)),
                          (1, (0x04, 0x10, 0x1F))], diagonal=False)
    img.paste(miolo, (0, 0), mascara2)
    d = ImageDraw.Draw(img, "RGBA")

    # fio interno fino
    fio = contorno_escudo(escala_escudo * 0.83)
    d.line(pts(fio + [fio[0]]), fill=(200, 170, 110, 190), width=6 * s, joint="curve")

    def transf(x, y):
        return (256 + (x - 256) * escala_escudo, 256 + (y - 256) * escala_escudo)

    # gema hextech
    gema = [transf(256, 108), transf(282, 138), transf(256, 168), transf(230, 138)]
    mascara3 = Image.new("L", (n, n), 0)
    ImageDraw.Draw(mascara3).polygon(pts(gema), fill=255)
    hexgrad = gradiente(n, [(0, (0x7F, 0xF5, 0xE8)), (0.45, (0x0A, 0xC8, 0xB9)),
                            (1, (0x03, 0x97, 0xAB))])
    img.paste(hexgrad, (0, 0), mascara3)
    d = ImageDraw.Draw(img, "RGBA")
    d.line(pts(gema + [gema[0]]), fill=(240, 230, 210, 255), width=5 * s, joint="curve")

    # check com sombra
    check = [transf(172, 260), transf(232, 320), transf(348, 190)]
    sombra = [(x, y + 8 * escala_escudo) for x, y in check]
    d.line(pts(sombra), fill=(1, 10, 19, 115), width=int(62 * s * escala_escudo), joint="curve")
    mascara4 = Image.new("L", (n, n), 0)
    ImageDraw.Draw(mascara4).line(pts(check), fill=255,
                                  width=int(52 * s * escala_escudo), joint="curve")
    # pontas quadradas do check
    for (x, y), ang in [(check[0], math.radians(45)), (check[2], math.radians(-48))]:
        r = 26 * escala_escudo
        cantos = []
        for dx, dy in [(-r, -r), (r, -r), (r, r), (-r, r)]:
            cantos.append((x + dx * math.cos(ang) - dy * math.sin(ang),
                           y + dx * math.sin(ang) + dy * math.cos(ang)))
        ImageDraw.Draw(mascara4).polygon(pts(cantos), fill=255)
    img.paste(hexgrad, (0, 0), mascara4)

    return img.resize((tamanho_final, tamanho_final), Image.LANCZOS)


def salvar(img, caminho):
    """Salva o PNG em public/ quantizado em 256 cores: ícone pequeno
    não precisa de cor cheia e o base64 versionado fica menor."""
    img.quantize(colors=256, method=Image.FASTOCTREE).save(caminho, optimize=True)
    print(caminho, os.path.getsize(caminho), "bytes")


def main():
    """Gera todos os tamanhos (favicon, Apple touch, PWA e maskable)
    e o módulo base64 que o build usa para emitir os binários."""
    publico = os.path.join(RAIZ, "public")
    arquivos = {}
    for nome, tamanho, escala in [
        ("favicon-16x16.png", 16, 1.0),
        ("favicon-32x32.png", 32, 1.0),
        ("apple-touch-icon.png", 180, 1.0),
        ("icon-192.png", 192, 1.0),
        ("icon-512.png", 512, 1.0),
        ("icon-maskable-512.png", 512, 0.78),  # zona segura do maskable
    ]:
        caminho = os.path.join(publico, nome)
        salvar(desenhar(tamanho, escala), caminho)
        arquivos[nome] = caminho

    ico = os.path.join(publico, "favicon.ico")
    desenhar(64).save(ico, format="ICO", sizes=[(16, 16), (32, 32), (48, 48)])
    print(ico, os.path.getsize(ico), "bytes")
    arquivos["favicon.ico"] = ico

    dados = {}
    for nome, caminho in arquivos.items():
        with open(caminho, "rb") as f:
            dados[nome] = base64.b64encode(f.read()).decode()
    modulo = os.path.join(RAIZ, "scripts", "icones-app-dados.js")
    with open(modulo, "w", encoding="utf-8") as f:
        f.write("// Gerado por scripts/gerar-icones-app.py — não editar à mão.\n")
        f.write("// PNG/ICO do ícone em base64 para o build emitir os binários\n")
        f.write("// (o conector do GitHub só transporta arquivos de texto).\n")
        f.write("export default " + json.dumps(dados, indent=2) + ";\n")
    print(modulo, os.path.getsize(modulo), "bytes")


if __name__ == "__main__":
    main()
