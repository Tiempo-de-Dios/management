# Arma Management-promo.mp4: 45 s, 1920×1080, 30 cuadros, con los lineamientos de diseño TdD y las capturas de capturas/.
# Uso: python generar_video.py   (necesita Pillow y ffmpeg; las fuentes son las de ../guia/fuentes)
# Las capturas se sacan con capturar.cjs (Electron sobre la demo).
import subprocess
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

AQUI = Path(__file__).parent
FUENTES = AQUI.parent / 'guia' / 'fuentes'
SALIDA = AQUI / 'Management-promo.mp4'
W, H, FPS = 1920, 1080, 30

NIGHT, FLAME, CREMA = (27, 28, 26), (255, 61, 26), (254, 249, 237)
TENUE, LINEA = (90, 89, 84), (220, 216, 205)


def fuente(nombre, tam):
    return ImageFont.truetype(str(FUENTES / f'{nombre}.ttf'), tam)


F_TITULO = fuente('ArchivoCond-ExtraBold', 96)
F_SUB = fuente('Archivo-Regular', 33)
F_KICKER = fuente('IBMPlexMono-Medium', 24)


def suave(x):
    """0→1 con arranque y llegada suaves."""
    x = max(0.0, min(1.0, x))
    return 4 * x * x * x if x < 0.5 else 1 - (-2 * x + 2) ** 3 / 2


def tramo(t, a, b):
    return suave((t - a) / (b - a)) if b > a else 1.0


CACHE = {}


def captura(n):
    if n not in CACHE:
        CACHE[n] = Image.open(AQUI / 'capturas' / f'{n}.png').convert('RGB')
    return CACHE[n]


def envolver(txt, f, ancho):
    lineas, actual = [], ''
    for p in txt.split():
        prueba = f'{actual} {p}'.strip()
        if f.getlength(prueba) <= ancho:
            actual = prueba
        else:
            lineas.append(actual)
            actual = p
    return lineas + [actual]


def texto(c, xy, txt, f, color, alfa=1.0, interlineado=None, ancho=None):
    """Texto con transparencia, envuelto a `ancho`. Devuelve la y donde termina."""
    x, y = xy
    lineas = envolver(txt, f, ancho) if ancho else [txt]
    paso = interlineado or int(f.size * 1.2)
    capa = Image.new('RGBA', c.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(capa)
    for i, l in enumerate(lineas):
        d.text((x, y + i * paso), l, font=f, fill=color + (int(255 * alfa),))
    c.alpha_composite(capa)
    return y + len(lineas) * paso


def redondeado(img, r):
    m = Image.new('L', img.size, 0)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, img.size[0] - 1, img.size[1] - 1), r, fill=255)
    out = img.convert('RGBA')
    out.putalpha(m)
    return out


# ───────────── Piezas ─────────────

VENTANA = (620, 191, 1190, 669)  # x, y, ancho, alto (16:9)


def ventana(c, n, desde, hasta, k):
    """La captura de escritorio en una ventana con borde de 1 px, acercándose de `desde` a `hasta` (cajas 16:9)."""
    caja = tuple(a + (b - a) * k for a, b in zip(desde, hasta))
    x, y, w, h = VENTANA
    img = captura(n).resize((w, h), Image.BICUBIC, box=caja)
    c.alpha_composite(redondeado(img, 18), (x, y))
    ImageDraw.Draw(c).rounded_rectangle((x, y, x + w - 1, y + h - 1), 18, outline=LINEA, width=2)


TEL = (1000, 96, 430, 888)  # x, y, ancho, alto del teléfono


def telefono(c, capas, toques=()):
    """Un teléfono Night; `capas` = [(captura, alfa)], `toques` = [(x, y, k)] en fracciones de la pantalla."""
    x, y, w, h = TEL
    ImageDraw.Draw(c).rounded_rectangle((x, y, x + w, y + h), 62, fill=NIGHT)
    b = 15
    sw, sh = w - 2 * b, h - 2 * b
    pantalla = Image.new('RGB', (sw, sh), CREMA)
    for n, a in capas:
        if a > 0:
            img = captura(n).resize((sw, int(sw * captura(n).height / captura(n).width)), Image.LANCZOS).crop((0, 0, sw, sh))
            pantalla = Image.blend(pantalla, img, a) if a < 1 else img
    pantalla = redondeado(pantalla, 48)
    for fx, fy, k in toques:  # el dedo: un círculo Flame que se abre y se apaga
        d = ImageDraw.Draw(pantalla)
        r = 26 + 34 * k
        a = int(170 * (1 - k))
        cx, cy = fx * sw, fy * sh
        capa = Image.new('RGBA', pantalla.size, (0, 0, 0, 0))
        ImageDraw.Draw(capa).ellipse((cx - r, cy - r, cx + r, cy + r), fill=FLAME + (a,))
        pantalla.alpha_composite(capa)
        del d
    c.alpha_composite(pantalla, (x + b, y + b))


def rotulo(c, t, paso, titulo, sub):
    """Columna izquierda: PASO n / 7, título condensado y una línea; entran subiendo."""
    x, y0 = 110, 300
    k1, k2, k3 = tramo(t, 0.15, 0.65), tramo(t, 0.3, 0.8), tramo(t, 0.45, 0.95)
    d = ImageDraw.Draw(c)
    largo = int(56 * k1)
    d.rectangle((x, y0 + 12, x + largo, y0 + 14), fill=FLAME)
    texto(c, (x + 72, y0 + 30 * (1 - k1)), f'PASO {paso} / 7', F_KICKER, FLAME, k1)
    fin = texto(c, (x, y0 + 52 + 30 * (1 - k2)), titulo.upper(), F_TITULO, NIGHT, k2, interlineado=90, ancho=470)
    texto(c, (x, fin + 22 + 30 * (1 - k3)), sub, F_SUB, TENUE, k3, interlineado=46, ancho=460)
    # Avance: siete rayitas abajo, Flame hasta el paso actual.
    for i in range(7):
        d.rectangle((x + i * 52, 960, x + i * 52 + 40, 964), fill=FLAME if i < paso else LINEA)


def fondo(color):
    return Image.new('RGBA', (W, H), color + (255,))


# ───────────── Escenas: (segundos, función(t_local, duración) → imagen) ─────────────

TODO = (0, 0, 1920, 1080)


def escena_ventana(paso, titulo, sub, n, hasta):
    def f(t, dur):
        c = fondo(CREMA)
        ventana(c, n, TODO, hasta, tramo(t, 0.4, dur - 0.2))
        rotulo(c, t, paso, titulo, sub)
        return c
    return f


def intro(t, dur):
    c = fondo(NIGHT)
    d = ImageDraw.Draw(c)
    k = tramo(t, 0.2, 1.0)
    d.rectangle((160, 402, 160 + int(120 * k), 406), fill=FLAME)
    texto(c, (310, 386), 'TIEMPO DE DIOS', fuente('IBMPlexMono-Medium', 30), FLAME, tramo(t, 0.3, 0.9))
    texto(c, (150, 440 + 40 * (1 - tramo(t, 0.4, 1.2))), 'MANAGEMENT', fuente('ArchivoCond-ExtraBold', 236), CREMA, tramo(t, 0.4, 1.2))
    texto(c, (160, 700), 'Eventos, comitiva y contratación en un solo lugar.', fuente('Archivo-Regular', 44), (201, 199, 192), tramo(t, 1.0, 1.8))
    return c


def cierre(t, dur):
    c = fondo(NIGHT)
    f = fuente('ArchivoCond-ExtraBold', 170)
    texto(c, (150, 300 + 40 * (1 - tramo(t, 0.1, 0.8))), 'MENOS MENSAJES.', f, CREMA, tramo(t, 0.1, 0.8))
    texto(c, (150, 470 + 40 * (1 - tramo(t, 0.5, 1.2))), 'MÁS MINISTERIO.', f, FLAME, tramo(t, 0.5, 1.2))
    d = ImageDraw.Draw(c)
    k = tramo(t, 1.2, 1.9)
    d.rectangle((160, 740, 160 + int(120 * k), 744), fill=FLAME)
    texto(c, (310, 724), 'MANAGEMENT · TIEMPO DE DIOS', fuente('IBMPlexMono-Medium', 30), (201, 199, 192), k)
    return c


def musico(t, dur):
    c = fondo(CREMA)
    a2, a3 = tramo(t, 2.3, 2.7), tramo(t, 4.7, 5.1)
    toques = []
    if 1.6 <= t < 2.4:
        toques.append((0.735, 0.418, (t - 1.6) / 0.8))  # toca "Luis"
    if 4.0 <= t < 4.8:
        toques.append((0.265, 0.523, (t - 4.0) / 0.8))  # toca "Voy"
    telefono(c, [('musico-1', 1), ('musico-2', a2), ('musico-3', a3)], toques)
    rotulo(c, t, 3, 'Cada quien contesta', 'Desde su celular, sin cuenta ni app: toca su nombre y contesta.')
    return c


def cliente(t, dur):
    c = fondo(CREMA)
    telefono(c, [('cliente', 1), ('cliente-2', tramo(t, 3.0, 3.6))])
    rotulo(c, t, 5, 'El cliente llena su solicitud', 'Con su propio link: fecha, lugar, misa, sonido y quién cubre qué.')
    return c


ESCENAS = [
    (3.5, intro),
    (5.0, escena_ventana(1, 'Crea tus eventos', 'Fecha, lugar y en qué va cada uno, en una sola lista.', 'tablero', (430, 440, 1290, 924))),
    (5.5, escena_ventana(2, 'Arma la comitiva', 'Marca los puestos y manda un solo link al grupo por WhatsApp.', 'evento', (540, 225, 1640, 844))),
    (7.0, musico),
    (3.5, escena_ventana(4, 'Ves quién va', 'Quién confirmó y qué puesto falta cubrir.', 'evento-2', (570, 515, 1570, 1077))),
    (6.0, cliente),
    (6.0, escena_ventana(6, 'Cotiza, firma y cobra', 'Tus tarifas sugieren el total; el contrato se firma en línea y llevas los pagos.', 'cotizacion', (600, 320, 1600, 883))),
    (4.5, escena_ventana(7, 'Ajusta una sola vez', 'Tarifas, plan de pagos y cláusulas, en Ajustes.', 'ajustes', (420, 215, 1620, 890))),
    (4.0, cierre),
]
FUNDIDO = 0.4  # segundos de cruce entre escenas


def cuadro(i):
    t = i / FPS
    inicio = 0.0
    for k, (dur, f) in enumerate(ESCENAS):
        if t < inicio + dur or k == len(ESCENAS) - 1:
            local = t - inicio
            img = f(local, dur)
            if k > 0 and local < FUNDIDO:  # se cruza con el final de la escena anterior
                pdur, pf = ESCENAS[k - 1]
                img = Image.blend(pf(pdur, pdur), img, suave(local / FUNDIDO))
            return img.convert('RGB')
        inicio += dur


def main():
    total = round(sum(d for d, _ in ESCENAS) * FPS)
    assert total == 45 * FPS, total
    ff = subprocess.Popen(
        ['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
         '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', str(SALIDA)],
        stdin=subprocess.PIPE)
    for i in range(total):
        ff.stdin.write(cuadro(i).tobytes())
        if i % 150 == 0:
            print(f'{i / FPS:.0f}s', flush=True)
    ff.stdin.close()
    assert ff.wait() == 0
    print('listo', SALIDA)


if __name__ == '__main__':
    main()
