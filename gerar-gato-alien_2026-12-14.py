"""Gera o GIF em pixel art do gato alienigena verde digitando.

Uso:  python3 gerar-gato-alien_2026-12-14.py
Saida: gato-alien-digitando_2026-12-14.gif (na mesma pasta do script)

Arte original desenhada pixel a pixel com Pillow. So as patinhas mudam
entre os quadros; todo o resto e desenhado igual em todos eles.
"""
from pathlib import Path

from PIL import Image, ImageDraw

W, H = 160, 112          # grade pequena
ESCALA = 3               # ampliacao nearest-neighbor
DURACAO_MS = 130         # por quadro
SAIDA = Path(__file__).with_name("gato-alien-digitando_2026-12-14.gif")

# Paleta curta
FUNDO = (7, 9, 18)
PAREDE_LUZ = (10, 22, 32)
PAREDE_LUZ2 = (13, 34, 44)
MESA = (22, 26, 42)
MESA_FRENTE = (14, 17, 30)
MESA_LUZ = (34, 78, 84)
MONITOR = (30, 34, 52)
MONITOR_ESC = (18, 21, 34)
TELA = (64, 196, 178)
TELA_CLARA = (130, 238, 214)
TECLADO = (38, 46, 66)
TECLA = (62, 112, 118)
GATO = (78, 170, 84)
GATO_SOMBRA = (44, 108, 62)
GATO_ESCURO = (30, 74, 48)
GATO_LUZ = (138, 228, 176)
OLHO = (8, 10, 20)
BRILHO = (214, 255, 240)
BANCO = (28, 30, 44)

PALETA = [FUNDO, PAREDE_LUZ, PAREDE_LUZ2, MESA, MESA_FRENTE, MESA_LUZ, MONITOR,
          MONITOR_ESC, TELA, TELA_CLARA, TECLADO, TECLA, GATO, GATO_SOMBRA,
          GATO_ESCURO, GATO_LUZ, OLHO, BRILHO, BANCO]


def cenario():
    """Tudo que e estatico: quarto, mesa, monitor, teclado e gato sem patas."""
    img = Image.new("RGB", (W, H), FUNDO)
    d = ImageDraw.Draw(img)

    # brilho suave e fixo da tela na parede (pontilhado, sem pulsar)
    for y in range(8, 76):
        for x in range(92, 160):
            r = ((x - 128) / 34) ** 2 + ((y - 40) / 30) ** 2
            if r < 0.55 and (x + y) % 2 == 0:
                img.putpixel((x, y), PAREDE_LUZ2)
            elif r < 1.0 and (x + y) % 2 == 0:
                img.putpixel((x, y), PAREDE_LUZ)

    # banco
    d.rectangle([32, 91, 72, 94], fill=BANCO)
    d.rectangle([49, 95, 55, 104], fill=BANCO)
    d.rectangle([42, 104, 62, 105], fill=BANCO)

    # mesa
    d.rectangle([76, 67, 158, 69], fill=MESA)
    d.rectangle([76, 70, 158, 72], fill=MESA_FRENTE)
    d.rectangle([80, 73, 83, 105], fill=MESA_FRENTE)
    d.rectangle([150, 73, 153, 105], fill=MESA_FRENTE)
    for x in range(86, 156):               # luz da tela no tampo
        if x > 100 or x % 2 == 0:
            img.putpixel((x, 67), MESA_LUZ)

    # monitor em 3/4, tela virada para o gato
    d.rectangle([128, 58, 133, 66], fill=MONITOR_ESC)       # haste
    d.rectangle([120, 65, 142, 66], fill=MONITOR)           # base
    d.polygon([(114, 20), (142, 25), (142, 57), (114, 61)], fill=MONITOR)
    d.polygon([(142, 25), (147, 27), (147, 55), (142, 57)], fill=MONITOR_ESC)
    d.polygon([(117, 24), (139, 28), (139, 54), (117, 57)], fill=TELA)
    d.polygon([(117, 24), (124, 25), (124, 30), (117, 31)], fill=TELA_CLARA)

    # teclado (fileiras de teclas vistas de cima em 3/4)
    d.polygon([(84, 66), (88, 61), (116, 61), (116, 66)], fill=TECLADO)
    for x in range(90, 115, 3):
        d.point((x, 62), fill=TECLA)
        d.point((x + 1, 62), fill=TECLA)
    for x in range(88, 115, 3):
        d.point((x, 64), fill=TECLA)
        d.point((x + 1, 64), fill=TECLA)

    # rabo (atras do corpo), curvado para cima
    for i, (x, y) in enumerate([(36, 88), (32, 87), (29, 85), (27, 82), (26, 78),
                                (26, 74), (27, 70), (29, 67), (31, 65)]):
        d.ellipse([x - 2, y - 2, x + 2, y + 2], fill=GATO_SOMBRA)
    d.ellipse([29, 62, 34, 67], fill=GATO)

    # braco de tras (mais escuro, atras do corpo)
    d.line([(62, 56), (96, 58)], fill=GATO_ESCURO, width=6)

    # corpo
    d.ellipse([38, 50, 72, 92], fill=GATO)
    d.ellipse([38, 50, 52, 92], fill=GATO_SOMBRA)
    d.ellipse([41, 52, 72, 92], fill=GATO)
    d.ellipse([56, 62, 70, 88], fill=GATO_LUZ)              # barriga iluminada
    d.ellipse([54, 62, 67, 89], fill=GATO)
    d.ellipse([44, 82, 60, 93], fill=GATO_SOMBRA)           # perna dobrada
    d.ellipse([58, 86, 70, 92], fill=GATO)                  # pe

    # orelhas
    d.polygon([(40, 33), (43, 12), (55, 25)], fill=GATO_SOMBRA)
    d.polygon([(43, 28), (44, 17), (51, 25)], fill=GATO_ESCURO)
    d.polygon([(56, 24), (67, 10), (71, 31)], fill=GATO)
    d.polygon([(60, 24), (66, 15), (68, 27)], fill=GATO_SOMBRA)

    # pescoco
    d.ellipse([46, 42, 70, 60], fill=GATO)

    # cabeca
    d.ellipse([38, 22, 74, 52], fill=GATO)
    d.ellipse([38, 24, 50, 52], fill=GATO_SOMBRA)
    d.ellipse([40, 22, 74, 52], fill=GATO)

    # olhos grandes e escuros (3/4: o de longe e mais estreito)
    d.ellipse([53, 31, 62, 43], fill=OLHO)
    d.ellipse([65, 32, 71, 42], fill=OLHO)
    d.rectangle([58, 33, 59, 34], fill=BRILHO)
    d.point((60, 37), fill=BRILHO)
    d.rectangle([68, 34, 69, 35], fill=BRILHO)
    # boquinha
    d.point((66, 46), fill=GATO_ESCURO)
    d.point((67, 47), fill=GATO_ESCURO)
    d.point((68, 46), fill=GATO_ESCURO)

    # braco da frente
    d.line([(58, 61), (86, 63)], fill=GATO, width=6)
    d.line([(60, 64), (85, 66)], fill=GATO_SOMBRA, width=1)
    d.line([(66, 59), (86, 60)], fill=GATO_LUZ, width=1)

    # luz da tela: contorno direito do gato fica verde-ciano
    gato = {GATO, GATO_SOMBRA}
    px = img.load()
    luz = []
    for y in range(H):
        for x in range(30, 98):
            if px[x, y] in gato and px[x + 1, y] not in (GATO, GATO_SOMBRA,
                                                          GATO_ESCURO, GATO_LUZ, OLHO, BRILHO):
                luz.append((x, y))
    for x, y in luz:
        px[x, y] = GATO_LUZ
    return img


def patinha(d, x, y, cor, cor_luz, cor_dedo):
    """Patinha redonda (8x6) com dedinhos marcados."""
    d.ellipse([x, y, x + 8, y + 6], fill=cor)
    d.line([(x + 3, y), (x + 6, y)], fill=cor_luz)      # luz da tela em cima
    d.point((x + 8, y + 3), fill=cor_luz)
    d.point((x + 4, y + 5), fill=cor_dedo)                # dedinhos
    d.point((x + 6, y + 5), fill=cor_dedo)


# altura das patinhas: 0 = na tecla, 2 = levantada
SEQUENCIA = [(2, 0), (1, 1), (0, 2), (1, 1)]   # (de tras, da frente)


def quadros():
    base = cenario()
    lista = []
    for tras, frente in SEQUENCIA:
        img = base.copy()
        d = ImageDraw.Draw(img)
        patinha(d, 95, 55 - tras, GATO_SOMBRA, GATO_LUZ, GATO_ESCURO)
        patinha(d, 84, 59 - frente, GATO, GATO_LUZ, GATO_SOMBRA)
        lista.append(img)
    return lista


def main():
    pal_img = Image.new("P", (1, 1))
    plano = [c for cor in PALETA for c in cor]
    pal_img.putpalette(plano + [0, 0, 0] * (256 - len(PALETA)))
    grandes = []
    for q in quadros():
        q = q.resize((W * ESCALA, H * ESCALA), Image.NEAREST)
        grandes.append(q.quantize(palette=pal_img, dither=Image.Dither.NONE))
    grandes[0].save(SAIDA, save_all=True, append_images=grandes[1:],
                    duration=DURACAO_MS, loop=0, optimize=False, disposal=1)
    print(f"Salvo: {SAIDA.name}")


if __name__ == "__main__":
    main()
