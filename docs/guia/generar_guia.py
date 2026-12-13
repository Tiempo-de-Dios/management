# Genera Guia-Management.pdf (4 páginas, carta) con los lineamientos de diseño TdD.
# Uso: python generar_guia.py   (necesita reportlab y pillow; toma fuentes/ y capturas/ de esta misma carpeta)
from io import BytesIO
from pathlib import Path

from PIL import Image as PImage
from reportlab.lib.colors import HexColor, white
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (CondPageBreak, Image, KeepTogether, PageBreak, Paragraph, SimpleDocTemplate, Spacer,
                                Table, TableStyle)

BASE = Path(__file__).parent
SALIDA = Path(__file__).with_name('Guia-Management.pdf')

NIGHT, FLAME, CREMA = HexColor('#1B1C1A'), HexColor('#FF3D1A'), HexColor('#FEF9ED')
TENUE, LINEA = HexColor('#6B6A65'), HexColor('#DCD8CD')

for nombre, archivo in {
    'Cond': 'ArchivoCond-ExtraBold', 'Body': 'Archivo-Regular', 'BodySemi': 'Archivo-SemiBold', 'BodyBold': 'Archivo-Bold',
    'Mono': 'IBMPlexMono-Regular', 'MonoMed': 'IBMPlexMono-Medium', 'MonoSemi': 'IBMPlexMono-SemiBold',
}.items():
    pdfmetrics.registerFont(TTFont(nombre, str(BASE / 'fuentes' / f'{archivo}.ttf')))
pdfmetrics.registerFontFamily('Body', normal='Body', bold='BodyBold', italic='Body', boldItalic='BodyBold')

ANCHO, ALTO = letter
MARGEN = 16 * mm
UTIL = ANCHO - 2 * MARGEN - 12  # el marco de platypus deja 6 pt de cada lado

E = {
    'kicker': ParagraphStyle('kicker', fontName='MonoMed', fontSize=8, leading=10, textColor=FLAME, spaceAfter=3),
    'h1': ParagraphStyle('h1', fontName='Cond', fontSize=46, leading=42, textColor=white),
    'sub': ParagraphStyle('sub', fontName='Mono', fontSize=9.5, leading=13, textColor=HexColor('#C9C7C0')),
    'h2': ParagraphStyle('h2', fontName='Cond', fontSize=21, leading=21, textColor=NIGHT, spaceBefore=8, spaceAfter=5),
    'h3': ParagraphStyle('h3', fontName='BodyBold', fontSize=10.5, leading=13, textColor=NIGHT, spaceBefore=4, spaceAfter=2),
    'p': ParagraphStyle('p', fontName='Body', fontSize=9.4, leading=13.2, textColor=NIGHT, spaceAfter=4),
    'li': ParagraphStyle('li', fontName='Body', fontSize=9.2, leading=12.6, textColor=NIGHT, leftIndent=10, bulletIndent=0, bulletFontName='Body',
                         spaceAfter=2.2),
    'nota': ParagraphStyle('nota', fontName='Body', fontSize=8.6, leading=12, textColor=TENUE, spaceAfter=3),
    'num': ParagraphStyle('num', fontName='Cond', fontSize=20, leading=20, textColor=FLAME),
    'celda': ParagraphStyle('celda', fontName='Body', fontSize=9, leading=12.4, textColor=NIGHT),
    'celdaT': ParagraphStyle('celdaT', fontName='BodyBold', fontSize=9.6, leading=12.4, textColor=NIGHT, spaceAfter=1),
    'flujo': ParagraphStyle('flujo', fontName='MonoMed', fontSize=8.8, leading=13, textColor=white),
}

P = lambda txt, e='p': Paragraph(txt, E[e])  # noqa: E731
B = lambda txt: Paragraph(txt, E['li'], bulletText='—')  # noqa: E731


def kicker(txt):
    return P(txt.upper(), 'kicker')


def h2(txt):
    return P(txt.upper(), 'h2')


def imagen(nombre, ancho, recorte=None):
    """Captura con borde de 1 px. recorte = (arriba, abajo) en píxeles."""
    ruta = BASE / 'capturas' / f'{nombre}.jpg'
    fuente = str(ruta)
    if recorte:
        im = PImage.open(ruta)
        fuente = BytesIO()  # en memoria, para no dejar recortes en el repo
        im.crop((0, recorte[0], im.width, recorte[1])).save(fuente, 'JPEG', quality=92)
        fuente.seek(0)
    w, h = PImage.open(fuente).size
    if not isinstance(fuente, str):
        fuente.seek(0)
    t = Table([[Image(fuente, width=ancho, height=ancho * h / w)]], colWidths=[ancho])
    t.setStyle(TableStyle([('BOX', (0, 0), (-1, -1), 0.6, LINEA), ('LEFTPADDING', (0, 0), (-1, -1), 0),
                           ('RIGHTPADDING', (0, 0), (-1, -1), 0), ('TOPPADDING', (0, 0), (-1, -1), 0),
                           ('BOTTOMPADDING', (0, 0), (-1, -1), 0)]))
    return t


def pasos(filas, ancho=UTIL, col=9 * mm):
    """Pasos numerados: número Flame grande, título y texto."""
    datos = [[P(str(i + 1), 'num'), [P(t, 'celdaT'), P(x, 'celda')]] for i, (t, x) in enumerate(filas)]
    t = Table(datos, colWidths=[col, ancho - col])
    t.setStyle(TableStyle([('VALIGN', (0, 0), (-1, -1), 'TOP'), ('LEFTPADDING', (0, 0), (-1, -1), 0),
                           ('RIGHTPADDING', (0, 0), (-1, -1), 0), ('TOPPADDING', (0, 0), (-1, -1), 4),
                           ('BOTTOMPADDING', (0, 0), (-1, -1), 5), ('LINEBELOW', (0, 0), (-1, -2), 0.5, LINEA)]))
    return t


def dos_columnas(izq, der, ancho_izq, sep=7 * mm):
    t = Table([[izq, der]], colWidths=[ancho_izq + sep, UTIL - ancho_izq - sep])
    t.setStyle(TableStyle([('VALIGN', (0, 0), (-1, -1), 'TOP'), ('LEFTPADDING', (0, 0), (-1, -1), 0),
                           ('RIGHTPADDING', (0, 0), (0, -1), sep), ('RIGHTPADDING', (1, 0), (1, -1), 0),
                           ('TOPPADDING', (0, 0), (-1, -1), 0), ('BOTTOMPADDING', (0, 0), (-1, -1), 0)]))
    return t


def rejilla(celdas, columnas=2):
    """Celdas con título y texto, separadas por líneas finas (sin cajas)."""
    ancho = UTIL / columnas
    filas = [celdas[i:i + columnas] for i in range(0, len(celdas), columnas)]
    datos = [[[P(t, 'celdaT'), P(x, 'celda')] for t, x in f] for f in filas]
    t = Table(datos, colWidths=[ancho] * columnas)
    t.setStyle(TableStyle([('VALIGN', (0, 0), (-1, -1), 'TOP'), ('LINEABOVE', (0, 0), (-1, -1), 0.5, LINEA),
                           ('LEFTPADDING', (0, 0), (-1, -1), 0), ('RIGHTPADDING', (0, 0), (-1, -1), 12),
                           ('TOPPADDING', (0, 0), (-1, -1), 6), ('BOTTOMPADDING', (0, 0), (-1, -1), 7)]))
    return t


def bloque_night(contenido, pad=14):
    t = Table([[contenido]], colWidths=[UTIL])
    t.setStyle(TableStyle([('BACKGROUND', (0, 0), (-1, -1), NIGHT), ('ROUNDEDCORNERS', [10, 10, 10, 10]),
                           ('LEFTPADDING', (0, 0), (-1, -1), pad + 4), ('RIGHTPADDING', (0, 0), (-1, -1), pad),
                           ('TOPPADDING', (0, 0), (-1, -1), pad), ('BOTTOMPADDING', (0, 0), (-1, -1), pad + 2)]))
    return t


def fondo(c, doc):
    c.saveState()
    c.setFillColor(CREMA)
    c.rect(0, 0, ANCHO, ALTO, stroke=0, fill=1)
    c.setStrokeColor(LINEA)
    c.setLineWidth(0.5)
    c.line(MARGEN, 12 * mm, ANCHO - MARGEN, 12 * mm)
    c.setFont('Mono', 7.5)
    c.setFillColor(TENUE)
    c.drawString(MARGEN, 8 * mm, 'TIEMPO DE DIOS · MANAGEMENT · GUÍA RÁPIDA · DICIEMBRE 2026')
    c.drawRightString(ANCHO - MARGEN, 8 * mm, f'{doc.page} / 4')
    c.restoreState()


h = []

# ───────────── Página 1 · Qué es y para empezar ─────────────
h.append(bloque_night([
    kicker('Tiempo de Dios · Guía rápida'),
    Spacer(1, 4),
    P('MANAGEMENT', 'h1'),
    Spacer(1, 16),
    P('Para qué sirve y cómo se usa, en cuatro páginas.', 'sub'),
], pad=18))
h.append(Spacer(1, 6))
h.append(h2('¿Para qué sirve?'))
h.append(P('Management es la app donde el ministerio organiza sus eventos. En un solo lugar ves cada evento, '
           'lo que hace falta para cubrirlo y <b>quién va</b>. Si la prendes, también lleva la <b>contratación</b> '
           'con el cliente: sus respuestas, la cotización, el contrato firmado y los pagos.'))
h.append(Spacer(1, 3))
h.append(bloque_night([
    P('LA IDEA EN UNA LÍNEA', 'kicker'),
    P('Evento  →  puestos que hay que cubrir  →  comitiva  →  un solo link al grupo de WhatsApp  →  '
      'cada quien contesta  →  ves quién va', 'flujo'),
], pad=11))
h.append(h2('¿Quién la usa?'))
h.append(rejilla([
    ('Líder · con cuenta', 'Ve y hace todo: eventos, integrantes, coordinadores, ajustes y contratación. '
                           'Es el único que invita o quita coordinadores.'),
    ('Coordinadores · con cuenta', 'Ven todo, crean eventos, arman comitivas y mandan links. '
                                   'No pueden borrar el ministerio.'),
    ('Músicos y equipo técnico · sin cuenta', 'Contestan desde el link que les llega por WhatsApp: '
                                              'tocan su nombre y dicen <b>Voy</b> o <b>No puedo</b>.'),
    ('Cliente · sin cuenta', 'Desde su propio link cuenta cómo es su evento, acepta la cotización '
                             'y firma el contrato, todo desde el celular.'),
]))
h.append(h2('Para empezar'))
h.append(pasos([
    ('Entra', 'Escribe tu correo y toca <b>Mandarme el link para entrar</b>: te llega un link y con él entras, '
              'sin contraseña. También puedes <b>Entrar con Google</b>.'),
    ('Da de alta a tu gente', '<b>Integrantes › Nuevo integrante</b>: nombre, instrumento o función, y si es '
                              'Músico o Equipo técnico. Se hace una sola vez; después solo los eliges en cada evento.'),
    ('Invita a tus coordinadores (opcional)', '<b>Coordinadores</b>: escribe el correo de la persona y toca '
                                               '<b>Invitar</b>.'),
    ('Prende la contratación (opcional)', '<b>Ajustes › Contratación</b>: tus tarifas, lo que normalmente pone '
                                          'cada quien, el plan de pagos y el texto del contrato.'),
    ('Crea tu primer evento', '<b>Eventos › Nuevo evento</b>. Lo demás se explica en las páginas siguientes.'),
]))
h.append(Spacer(1, 4))
h.append(P('El menú está a la izquierda en la computadora y abajo en el celular: Eventos, Integrantes, Coordinadores '
           'y Ajustes. <b>ES / EN</b> cambia el idioma.', 'nota'))
h.append(PageBreak())

# ───────────── Página 2 · Eventos y comitiva ─────────────
h.append(kicker('2 · El día a día'))
h.append(h2('La lista de eventos'))
h.append(dos_columnas(
    imagen('tablero', 92 * mm),
    [
        B('Cada evento dice en una línea <b>qué sigue</b>: “→ Falta: Voz ×2”, “→ Falta armar la comitiva”, '
          '“→ Por cotizar”.'),
        B('Debajo: cuántos van (“2 de 4 van”), cuántos no han contestado y los pendientes.'),
        B('Arriba filtras por <b>Tentativo</b>, <b>Confirmado</b> o <b>Cancelado</b>.'),
        B('<b>Por contestar</b>: clientes que ya tienen su link y no han respondido.'),
        B('<b>Sin respuesta</b>: las personas que no han contestado, con su <b>Link personal</b> a la mano '
          'para mandárselo directo.'),
    ], 92 * mm))
h.append(h2('Dentro de un evento'))
h.append(dos_columnas(
    [
        P('Cada evento tiene tres secciones en el menú. Un círculo con palomita quiere decir que está lista; '
          'uno con <b>!</b>, que falta algo. Arriba siempre está el <b>Siguiente paso</b>, con un botón que te '
          'lleva a resolverlo.'),
        P('Si cambias la fecha o el lugar, antes de guardar la app te dice a cuántas personas se les pedirá '
          'volver a confirmar.', 'nota'),
    ],
    imagen('evento', 92 * mm), UTIL - 92 * mm - 7 * mm))
h.append(Spacer(1, 2))
h.append(P('Comitiva y puestos', 'h3'))
h.append(B('<b>Puestos que hay que cubrir</b>: agrega lo que necesita el evento (Voz ×2, Bajo…). Cada puesto dice si '
           'ya está cubierto o cuántos faltan.'))
h.append(B('<b>Propón quién va</b> de entre tus integrantes, o agrega un <b>invitado</b> que no es del ministerio y '
           'existe solo en ese evento.'))
h.append(B('<b>Link para el grupo</b>: <b>Mandar por WhatsApp</b> abre el chat con el link listo. Es un solo link '
           'para todo el grupo.'))
h.append(B('Si alguien no contesta, mándale su <b>Link personal</b> o márcalo tú con <b>Marcar: va</b> / '
           '<b>Marcar: no va</b>. El filtro <b>Faltan</b> te enseña solo lo pendiente.'))
h.append(B('<b>Historial</b>: quién contestó, cuándo y por dónde (link del grupo, link personal o el líder).'))
h.append(P('El día y pendientes', 'h3'))
h.append(B('Fecha, lugar, hora de llegada, estado y notas. Las <b>notas internas</b> no salen en el rider.'))
h.append(B('<b>Pendientes</b>: cosas por resolver, cada una con alguien a cargo.'))
h.append(B('<b>Conexión con Riders</b>: avisa si el rider no coincide con la comitiva (por ejemplo, alguien declinó '
           'y sigue en el rider). Se corrige en Riders con un toque desde el aviso.'))
h.append(PageBreak())

# ───────────── Página 3 · El músico y la contratación ─────────────
h.append(kicker('3 · Los links'))
h.append(h2('Lo que ve el músico'))
h.append(dos_columnas(
    imagen('musico', 44 * mm, recorte=(0, 900)),
    [
        pasos([
            ('Abre el link', 'El que mandaste al grupo de WhatsApp. No necesita cuenta ni instalar nada.'),
            ('Toca su nombre', 'Ve fecha, lugar (con mapa), hora de llegada y notas. Su teléfono lo recuerda '
                               'para la próxima vez.'),
            ('Contesta', '<b>Voy</b> o <b>No puedo</b>, con una nota opcional para el líder (“llego tarde a la '
                         'prueba”).'),
            ('Puede cambiar', 'Desde el mismo link, cuando quiera. Si el evento cambia después, el link le pide '
                              'volver a confirmar.'),
        ], ancho=UTIL - 44 * mm - 7 * mm),
        Spacer(1, 3),
        P('<b>Sacar link nuevo</b> apaga el link del grupo anterior; los links personales siguen sirviendo.', 'nota'),
    ], 44 * mm))
h.append(h2('Contratación'))
h.append(P('Para llevar con orden cada contratación: el cliente cuenta cómo es su evento, tú cotizas, él acepta y '
           'firma, y tú anotas los pagos. Se prende en <b>Ajustes › Contratación</b>.'))
h.append(B('<b>Desde un evento</b>: sección <b>Contratación y pagos › Agregar contratación</b>. Si el evento ya tiene '
           'fecha y lugar, el cliente los ve ya puestos.'))
h.append(B('<b>Sin evento todavía</b>: en la lista de eventos, <b>Nueva contratación</b>. El evento se crea solo '
           'cuando el cliente contesta.'))
h.append(B('Te da un <b>link para el cliente</b>: mándalo por WhatsApp. Ese mismo link le sirve para todo.'))
h.append(Spacer(1, 4))
h.append(dos_columnas(
    pasos([
        ('Solicitud', 'Las respuestas del cliente en tres grupos. Si no ha contestado, puedes '
                      '<b>Llenar y marcar como contestada</b> con lo que te dijo, o <b>Cotizar directo ya</b>.'),
        ('Acuerdos y cotización', '<b>¿Quién pone qué?</b> en sonido y logística, con atajos (“El organizador pone '
                                  'todo”, “Viaje por tierra”…). La cotización va por tarifa o con donativo: la app '
                                  'sugiere un total y tú decides el final.'),
        ('Contrato y firma', 'Plan de pagos, las cláusulas que corresponden a lo acordado y la vista previa. '
                             '<b>Mandar contrato</b> y el cliente firma desde su link.'),
        ('Pagos y cierre', 'Total acordado, recibido a la fecha y lo que resta por cobrar. Anota cada pago; '
                           'abajo queda el historial de todo lo mandado.'),
    ], ancho=UTIL - 84 * mm - 7 * mm),
    [imagen('contratacion', 84 * mm),
     Spacer(1, 4),
     P('La barra de cuatro pasos abre donde va la contratación, pero puedes consultar cualquier paso. '
       'El paso actual también sale en el menú y en la lista de eventos.', 'nota')],
    UTIL - 84 * mm - 7 * mm))
h.append(PageBreak())

# ───────────── Página 4 · El cliente, ajustes y dudas ─────────────
h.append(kicker('4 · El cliente y los ajustes'))
h.append(h2('Lo que ve el cliente'))
h.append(dos_columnas(
    imagen('cliente', 50 * mm, recorte=(0, 1180)),
    [
        pasos([
            ('Cuenta de su evento', 'Tres bloques cortos: quién los invita; sobre el evento; y sonido, apoyo y '
                                    'oración. Lo que escribe se guarda solo; al final toca <b>Enviar</b>.'),
            ('Acepta la cotización', 'Le llega en el mismo link. Toca <b>Acepto la cotización</b>.'),
            ('Firma el contrato', 'Escribe su nombre completo y firma con el dedo dentro del cuadro.'),
            ('Lo firmado', 'Lo descarga en PDF y consulta los <b>Datos de hoy</b>: si cambia una hora, la ve ahí '
                           'sin volver a firmar.'),
        ], ancho=UTIL - 50 * mm - 7 * mm),
        Spacer(1, 3),
        P('Puede dejar intenciones de oración. Solo se guardan si marca la casilla que lo autoriza.', 'nota'),
    ], 50 * mm))
h.append(h2('Ajustes de la contratación'))
h.append(rejilla([
    ('Tarifas', 'Precio por persona según cuántos van. Solo las ve el equipo: al cliente le llega un solo total.'),
    ('¿Quién pone qué? (lo normal)', 'Lo que normalmente pone tu ministerio y lo que pone el organizador. '
                                     'Cada evento arranca así y ahí se cambia.'),
    ('Plan de pagos', 'Cómo se divide el pago (al firmar, días antes, el día, al terminar). Tiene que sumar 100%.'),
    ('Textos', 'Contrato, IVA, qué incluye, repertorio y el link a tu aviso de privacidad.'),
]))
h.append(h2('Bueno saber'))
h.append(rejilla([
    ('¿Alguien no contesta?', 'Búscalo en <b>Sin respuesta</b>, en la lista de eventos, y mándale su link personal.'),
    ('¿El link del grupo llegó a quien no debía?', '<b>Sacar link nuevo</b>: el anterior deja de servir.'),
    ('¿Ya no sigue una contratación?', '<b>Cerrar contratación</b>. El líder también puede '
                                       '<b>Borrar datos del cliente</b>.'),
    ('¿Alguien pide que borren sus datos?', '<b>Integrantes › Borrar sus datos</b>. Se borran también de los riders '
                                            'emitidos y no se puede deshacer.'),
    ('¿Celular o computadora?', 'Las dos. Todo se puede hacer desde el celular.'),
    ('¿Y Riders?', 'Es la app hermana: comparten los datos. La comitiva confirmada es la que debe ir en el rider.'),
]))

doc = SimpleDocTemplate(str(SALIDA), pagesize=letter, leftMargin=MARGEN, rightMargin=MARGEN, topMargin=14 * mm,
                        bottomMargin=16 * mm, title='Guía de Management', author='Tiempo de Dios')
doc.build(h, onFirstPage=fondo, onLaterPages=fondo)
print(SALIDA)
