# Genera «Matematica-Intensificacion-guia-de-presentacion3.pdf» (guía para presentar el proyecto).
# Uso: pip install reportlab && python scripts/guia_presentacion.py [salida.pdf]
# Para actualizar la guía se edita el contenido de este archivo y se vuelve a generar (los PDF 1 y 2 quedan como historial).
import sys
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.lib import colors
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.enums import TA_LEFT
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import BaseDocTemplate, PageTemplate, Frame, Paragraph, Spacer, Table, TableStyle, PageBreak, KeepTogether

OUT = sys.argv[1] if len(sys.argv) > 1 else 'Matematica-Intensificacion-guia-de-presentacion3.pdf'
FECHA = '8 de diciembre de 2026'
FD = '/usr/share/fonts/truetype/dejavu/'
pdfmetrics.registerFont(TTFont('DV', FD + 'DejaVuSans.ttf'))
pdfmetrics.registerFont(TTFont('DVB', FD + 'DejaVuSans-Bold.ttf'))
pdfmetrics.registerFont(TTFont('DVI', FD + 'DejaVuSans-Oblique.ttf'))
pdfmetrics.registerFontFamily('DV', normal='DV', bold='DVB', italic='DVI', boldItalic='DVB')

INDIGO, TEAL, INK, MUTED = colors.HexColor('#3730a3'), colors.HexColor('#0f766e'), colors.HexColor('#1f2937'), colors.HexColor('#64748b')
LINE, ZEBRA, SOFT = colors.HexColor('#cbd5e1'), colors.HexColor('#f8fafc'), colors.HexColor('#eef2ff')
OK, BLUE, WARN, BAD = '#15803d', '#1d4ed8', '#c2410c', '#b91c1c'

S = lambda name, **k: ParagraphStyle(name, fontName=k.pop('fontName', 'DV'), textColor=k.pop('textColor', INK), **k)
body = S('body', fontSize=9, leading=13.2, spaceAfter=5)
small = S('small', fontSize=7.8, leading=10.6)
cell = S('cell', fontSize=7.8, leading=10.4)
cellb = S('cellb', fontSize=7.8, leading=10.4, fontName='DVB')
head = S('head', fontSize=7.8, leading=10, fontName='DVB', textColor=colors.white)
title = S('title', fontSize=25, leading=29, fontName='DVB', textColor=INDIGO, spaceAfter=4)
sub = S('sub', fontSize=11.5, leading=15, textColor=TEAL, spaceAfter=10)
h1 = S('h1', fontSize=15, leading=19, fontName='DVB', textColor=INDIGO, spaceBefore=4, spaceAfter=6)
h2 = S('h2', fontSize=11, leading=14, fontName='DVB', textColor=INDIGO, spaceBefore=8, spaceAfter=4)
bul = S('bul', fontSize=9, leading=13, leftIndent=11, bulletIndent=0, spaceAfter=2.5)
box_t = S('box_t', fontSize=9, leading=12, fontName='DVB', textColor=INDIGO, spaceAfter=3)
box_b = S('box_b', fontSize=8.6, leading=12.4)


def P(t, st=body): return Paragraph(t, st)
def B(items): return [Paragraph(t, bul, bulletText='•') for t in items]
def st(txt, color): return Paragraph(f'<font color="{color}"><b>{txt}</b></font>', cell)


def tabla(rows, widths, header=True, zebra=True, first_bold=True, pad=4):
    data = []
    for i, r in enumerate(rows):
        line = []
        for j, c in enumerate(r):
            if isinstance(c, str):
                c = Paragraph(c, head if (header and i == 0) else (cellb if first_bold and j == 0 else cell))
            line.append(c)
        data.append(line)
    t = Table(data, colWidths=widths, repeatRows=1 if header else 0)
    sty = [('VALIGN', (0, 0), (-1, -1), 'TOP'), ('LEFTPADDING', (0, 0), (-1, -1), 5), ('RIGHTPADDING', (0, 0), (-1, -1), 5),
           ('TOPPADDING', (0, 0), (-1, -1), pad), ('BOTTOMPADDING', (0, 0), (-1, -1), pad), ('BOX', (0, 0), (-1, -1), 0.6, LINE),
           ('INNERGRID', (0, 0), (-1, -1), 0.4, LINE)]
    if header: sty.append(('BACKGROUND', (0, 0), (-1, 0), INDIGO))
    if zebra:
        for i in range(1 if header else 0, len(rows)):
            if (i % 2 == 0): sty.append(('BACKGROUND', (0, i), (-1, i), ZEBRA))
    t.setStyle(TableStyle(sty))
    return t


def caja(titulo, texto, ancho=174 * mm):
    inner = [Paragraph(titulo, box_t)] + [Paragraph(x, box_b) for x in (texto if isinstance(texto, list) else [texto])]
    t = Table([[inner]], colWidths=[ancho])
    t.setStyle(TableStyle([('BACKGROUND', (0, 0), (-1, -1), SOFT), ('BOX', (0, 0), (-1, -1), 0.8, INDIGO), ('LEFTPADDING', (0, 0), (-1, -1), 9),
                           ('RIGHTPADDING', (0, 0), (-1, -1), 9), ('TOPPADDING', (0, 0), (-1, -1), 7), ('BOTTOMPADDING', (0, 0), (-1, -1), 6)]))
    return t


def pasos(items, ancho=174 * mm):
    rows = [[Paragraph(f'<font color="white"><b>{i}</b></font>', S('n', fontSize=9, leading=11, alignment=1)), Paragraph(t, cell)] for i, t in enumerate(items, 1)]
    t = Table(rows, colWidths=[7 * mm, ancho - 7 * mm])
    sty = [('VALIGN', (0, 0), (-1, -1), 'TOP'), ('TOPPADDING', (0, 0), (-1, -1), 3.5), ('BOTTOMPADDING', (0, 0), (-1, -1), 3.5), ('LINEBELOW', (1, 0), (1, -1), 0.4, LINE)]
    for i in range(len(rows)): sty.append(('BACKGROUND', (0, i), (0, i), INDIGO))
    t.setStyle(TableStyle(sty))
    return t


def decorar(c, doc):
    w, h = A4
    c.setFillColor(INDIGO); c.rect(0, h - 9 * mm, w, 9 * mm, stroke=0, fill=1)
    c.setFillColor(colors.white); c.setFont('DVB', 7.5); c.drawString(18 * mm, h - 5.9 * mm, 'Matemática · Intensificación y Mis cursos')
    c.setFont('DV', 7.5); c.drawRightString(w - 18 * mm, h - 5.9 * mm, 'Guía para presentar el proyecto')
    c.setFillColor(MUTED); c.setFont('DV', 6.8)
    c.drawString(18 * mm, 10 * mm, f'{FECHA} · Documento de trabajo: lo marcado como pendiente no está disponible todavía')
    c.drawRightString(w - 18 * mm, 10 * mm, f'Página {doc.page}')


doc = BaseDocTemplate(OUT, pagesize=A4, leftMargin=18 * mm, rightMargin=18 * mm, topMargin=17 * mm, bottomMargin=17 * mm,
                      title='Matemática · Intensificación y Mis cursos: guía para presentar el proyecto (3.ª versión)', author='Matemática · Intensificación')
doc.addPageTemplates([PageTemplate(id='p', frames=[Frame(doc.leftMargin, doc.bottomMargin, doc.width, doc.height, id='f', leftPadding=0, rightPadding=0, topPadding=0, bottomPadding=0)], onPage=decorar)])
W = doc.width
E = []

# ---------------------------------------------------------------- 1. Portada y resumen
E += [P('Matemática · Intensificación y Mis cursos', title), P('Qué hay, qué se puede hacer, qué no, y cómo se da de alta a cada persona', sub)]
E.append(P('<b>En una frase.</b> Un sitio web donde el docente de Matemática reúne la práctica de los alumnos, las notas, la asistencia, los avisos y el boletín, y donde cada persona de la escuela ve <b>solo lo que le corresponde</b>: el docente lo suyo, el preceptor lo de su curso, el directivo lo de toda la escuela, y cada alumno y cada familia lo propio.'))
E.append(P('Nació como una herramienta de intensificación (recuperar contenidos de años anteriores) que los alumnos ya usan, y hoy es también una herramienta de gestión: ingreso por QR, estructura de la escuela, calificaciones por materia, aprobación del preceptor y boletín oficial por curso. Esta tercera versión suma <b>cómo se da de alta a cada persona</b> y <b>cómo circulan las calificaciones</b>.', small))
E.append(P('Lo que hay, de un vistazo', h2))
E.append(tabla([
    ['Parte', 'Qué es', 'Estado'],
    ['Intensificación', 'Práctica, Examen 1 y 2 por curso y cuatrimestre: corrección automática, puntaje, PDF para imprimir y avatar.', st('En uso por los alumnos', OK)],
    ['Panel del docente', 'Progreso de cada curso, puntajes, ingresos, ejercicios a mostrar u ocultar, Examen 2, aprobación de alumnos y lista de alumnos compacta en el celular.', st('En uso', OK)],
    ['Ingreso por QR', 'Alumnos y familias entran con un QR del cuaderno de comunicaciones, sin contraseña. Lista del curso, hoja de QR y aprobación de familias.', st('Hecho y publicado; falta probarlo con cuentas reales', BLUE)],
    ['Roles y estructura', 'Directivo, preceptor, docente de materia y familia; cursos, materias, quién dicta cada una, preceptor, Educación Física e inscripciones.', st('Hecho y publicado; en prueba', BLUE)],
    ['Calificaciones por materia', 'Valoración (TEA, TEP, TED), nota final, parciales e intensificación de diciembre y febrero; la final se calcula con la regla del 7/12.', st('Hecho; falta probarlo', BLUE)],
    ['Pedido de calificaciones y fecha límite', 'El preceptor las pide y ve quién leyó; el directivo fija la fecha límite de cada cuatrimestre.', st('Hecho; falta probarlo', BLUE)],
    ['Aprobación y boletín oficial por curso', 'El preceptor aprueba o pide revisar; boletín con todas las materias, vista previa, impresión, publicar y despublicar.', st('Hecho; falta probarlo', BLUE)],
    ['Boletín y notas para alumno y familia', 'Al publicar se guarda una copia por alumno. Alumno y familia la leen, y ven el mini boletín que cada docente autoriza.', st('Hecho; cerrado hasta abrir el candado', WARN)],
    ['Mis cursos (consultas, entregas, asistencia, avisos, material…)', 'Herramientas del curso: las usa el docente; los alumnos todavía no las ven.', st('Hecho; cerrado a los alumnos', WARN)],
    ['Pedido de parciales del directivo', 'El directivo pide ver las notas sueltas de una materia; el docente acepta o rechaza.', st('Reglas hechas; sin pantalla', WARN)],
    ['Archivo del ciclo lectivo, avisos al celular o por correo, subida de archivos', 'Mejoras de una etapa futura.', st('Pendiente', BAD)],
], [38 * mm, 98 * mm, 38 * mm], pad=2.6))
E.append(Spacer(1, 5))
E.append(caja('Qué cambió desde la versión del 7 de diciembre', [
    'El <b>ingreso por QR</b> y la <b>aprobación de familias</b> están publicados; el boletín oficial por curso <b>ya existe con todas las materias</b> y se publica con una copia por alumno; el docente decide <b>por separado</b> si se ven las notas parciales y la asistencia de su materia; el preceptor <b>pide las calificaciones desde la app</b> y el directivo pone la <b>fecha límite</b>; hay <b>intensificación y nota final</b> con la regla nueva. Además, el celular quedó más cómodo (lista de alumnos y asistencia compactas, solapas que se deslizan, sesión siempre arriba) y, si alguien abre un QR con una cuenta que ya está registrada, la app se lo avisa.']))
E.append(Spacer(1, 6))
E.append(caja('Regla de oro del proyecto', 'Nada nuevo se muestra ni se escribe desde la cuenta de un alumno hasta que se abre a propósito. Primero se prueban los permisos, después se hace la pantalla y recién entonces se enciende el rol o se abre el candado.'))
E.append(PageBreak())

# ---------------------------------------------------------------- 2. Altas
E += [P('Cómo se da de alta a cada persona', h1)]
E.append(P('Hay tres caminos y ninguno deja que alguien se asigne un rol solo. El <b>alumno</b> y la <b>familia</b> entran con un QR; el <b>personal</b> (docentes, preceptores y directivos) entra por invitación a su email; y el <b>docente principal</b> es la cuenta que administra todo.'))
E.append(tabla([
    ['Quién', 'Cómo ingresa', 'Quién le da el acceso'],
    ['Alumno', '<b>Con el QR de su cuaderno</b> (recomendado): entra aprobado, con el nombre, el curso y la sección que cargó la escuela. También puede registrarse solo con su email verificado: queda <i>pendiente</i> y ve solo «Esperando aprobación».', 'El código lo emite el docente principal o el directivo. Si se registró solo, lo aprueba el docente en Panel docente → Alumnos.'],
    ['Familia', '<b>Con el QR de la familia</b> (uno por familia; los hermanos comparten código, hasta 4 hijos). Solo puede ingresar después de que ingresaron sus hijos. Alternativa: invitación por email con los hijos cargados (Ajustes → Familias, pegada o desde un CSV).', 'Queda pendiente hasta que la apruebe el directivo o el docente (solapa «Aprobar familias»). Hasta entonces no ve nada de sus hijos.'],
    ['Docente de materia, preceptor, directivo', 'Ingresa con su cuenta de Google o email verificado. Entra directo a su pantalla y ve solo lo suyo.', 'El docente principal carga antes su email y su rol (Ajustes → Roles); la escuela le asigna cursos o materias en Estructura.'],
    ['Docente principal', 'Cuenta de administración del proyecto: ve todo y arma la estructura. Hoy es la misma cuenta que dicta clases.', 'Se crea a mano en la consola de Firebase (una sola vez).'],
    ['Cuenta de prueba', 'Un alumno que cambia de curso con un selector y ve también las herramientas cerradas. Un script crea una cuenta de prueba de cada rol con 1.º A armado.', 'El docente principal, a mano en la consola o con el script.'],
], [32 * mm, 92 * mm, 50 * mm]))
E.append(P('Paso a paso: dar de alta un curso con QR', h2))
E.append(pasos([
    '<b>Armar la estructura</b> (Ajustes → Estructura): crear el curso, las materias, el docente de cada materia, el preceptor y los días de Educación Física, y los periodos del ciclo.',
    '<b>Cargar la lista del curso</b> (Ajustes → Códigos de ingreso, o la solapa del directivo): elegir curso y año y pegar un alumno por línea, con nombre y apellido reales. Se puede agregar una clave de familia (los hermanos llevan la misma). Los cursos son los del proyecto (1.º A, 2.º A, 3.º A, 5.º A y B, 6.º B).',
    '<b>Imprimir la hoja de QR</b>: 8 tarjetas por hoja, alumnos primero y familias después, solo con los códigos sin usar; «Imprimir o guardar como PDF». Cada QR se pega en el cuaderno de comunicaciones. «Copiar enlace» sirve para probar sin imprimir.',
    '<b>El alumno escanea</b> y entra con Google o email: queda aprobado en su curso, con su perfil, su inscripción y su lugar en el listado del curso. No elige ni cambia el curso.',
    '<b>La familia escanea después</b> de que ingresaron sus hijos: queda «Esperando aprobación». El directivo o el docente la aprueban en «Aprobar familias» y recién entonces ve a su hijo o hija.',
    '<b>Control</b>: la pantalla muestra el estado de cada código y el docente puede revisar el directorio y la lista del curso. Si un cuaderno se pierde antes de usarse, se borra ese código sin usar y se emite otro.',
]))
E.append(Spacer(1, 6))
E.append(caja('Qué hay que tener presente con el QR', [
    '• <b>No vence</b>: gana el primero que lo escanea. Si se pierde un cuaderno antes de que el alumno ingrese, conviene borrar el código sin usar y emitir uno nuevo. Una cuenta de alumno equivocada se borra en Panel docente → Alumnos.',
    '• Un código usado no se puede borrar; uno sin usar, sí. Nadie puede listar los códigos: solo se lee uno cuando se conoce su identificador.',
    '• <b>Aviso nuevo</b>: si alguien abre un QR con una cuenta que ya tiene perfil o rol (o con la cuenta docente), la app no usa el código y avisa «Esta cuenta ya está registrada…» para que pida ayuda a la escuela.']))
E.append(PageBreak())

# ---------------------------------------------------------------- 3. Calificaciones
E += [P('Cómo circulan las calificaciones', h1)]
E.append(P('Es el circuito más importante del proyecto. Cada persona hace una sola cosa y el sistema deja registro de quién hizo qué. <b>El preceptor aprueba pero nunca corrige</b>: si algo está mal, avisa al docente para que lo revise.'))
E.append(tabla([
    ['Paso', 'Quién', 'Qué hace', 'Dónde'],
    ['1', 'Directivo', 'Fija la <b>fecha límite de carga</b> de cada cuatrimestre (informativa; la ven preceptores y docentes).', '#/directivo → Fechas de carga'],
    ['2', 'Preceptor', '<b>Pide las calificaciones</b> a los docentes del curso y ve quién las leyó y cuántas hay cargadas («Cargadas X de N»).', '#/preceptor → Aprobar notas'],
    ['3', 'Docente de materia', 'Ve el pedido y lo marca como leído. Carga por cuatrimestre la <b>valoración</b> (TEA, TEP o TED), la <b>nota final</b> y las parciales; en diciembre y febrero, la <b>intensificación</b>. Decide qué ven alumnos y familias.', '#/materias'],
    ['4', 'Preceptor', '<b>Aprueba</b> cada nota o <b>pide revisión</b> con un aviso breve (hasta 200 caracteres). Si el docente cambia algo ya aprobado, la nota vuelve a «cargada» y hay que aprobarla de nuevo.', '#/preceptor → Aprobar notas'],
    ['5', 'Preceptor o directivo', 'Arma el <b>boletín del curso</b>: una hoja por alumno con todas las materias, solo con lo aprobado, y avisa lo que quedó afuera. Vista previa, impresión y <b>Publicar</b> (o despublicar).', 'Boletín del curso'],
    ['6', 'Alumno y familia', 'Leen <b>su</b> hoja cuando el curso está publicado y el candado <i>boletinEscuela</i> está abierto (hoy cerrado). Para ver un cambio hay que <b>publicar de nuevo</b>.', 'Mis notas · #/familia'],
], [12 * mm, 27 * mm, 99 * mm, 36 * mm]))
E.append(Spacer(1, 6))
E.append(P('Estados de una nota: <b>cargada</b> (la dejó el docente), <b>a revisar</b> (el preceptor pidió revisarla, con un aviso) y <b>aprobada</b> (entra al boletín). El directivo ve siempre las notas finales y las valoraciones de todos los cursos, sin cargar nada.', small))
E.append(P('La nota final (regla vigente desde el 7 de diciembre)', h2))
E.append(tabla([
    ['Instancia', 'Cómo se aprueba'],
    ['Cursada y 1.ª intensificación (solo 1.er cuatrimestre)', 'Con <b>7</b> o más.'],
    ['Intensificación de diciembre y de febrero', 'Con <b>4</b> o más.'],
    ['Nota final del año', 'Es el promedio de la nota con que aprobó <b>cada cuatrimestre</b>. Si debe los dos, puede rendir la <b>materia completa</b> en diciembre o febrero y esa es la final. Si le queda algo sin aprobar, la final queda en blanco.'],
    ['Nota del 1.er cuatrimestre para la final', 'Si lo aprobó en el año, cuenta esa nota; si lo desaprobó y aprobó en la intensificación de diciembre, cuenta la de la intensificación.'],
    ['Otras reglas', 'El docente puede poner la final a mano (esa gana). El preceptor la aprueba en «Nota final e intensificación».'],
], [62 * mm, 112 * mm]))
E.append(Spacer(1, 5))
E.append(caja('Para confirmar con la escuela', 'Qué pasa con un <b>cuatrimestre aprobado con 4</b> en diciembre o febrero: hoy entra en el promedio de la final tal como se aprobó. Conviene que la escuela lo valide antes de usar notas reales.'))
E.append(P('Lo que decide cada docente sobre su materia', h2))
E += B(['<b>Tres casillas por materia</b> (y por cuatrimestre): <i>mini boletín</i> (nota final, valoración y faltas de la materia), <i>notas parciales</i> y <i>asistencia de la materia</i>. Alumnos y familias ven solo lo que el docente marca, y solo si la escuela abrió el candado correspondiente.',
        'Las parciales se cargan sin un número fijo (por ejemplo «7 8,5 6»). Sin nota final a mano, la del cuatrimestre es el promedio de las parciales.',
        'Los <b>días hábiles</b> del boletín salen del Calendario escolar (lunes a viernes entre el inicio y el fin de cada cuatrimestre, sin feriados): hay que cargarlo una vez por año.'])
E.append(PageBreak())

# ---------------------------------------------------------------- 4. Faltas + quién puede qué
E += [P('Faltas y asistencia', h1)]
E.append(tabla([
    ['', 'Faltas del boletín', 'Faltas de la materia'],
    ['Quién las carga', 'El <b>preceptor</b>, para los cursos a su cargo (tres años por preceptor).', 'El <b>docente de cada materia</b>.'],
    ['Adónde van', 'Al <b>boletín oficial</b> (inasistencias por cuatrimestre y días hábiles).', 'Al mini boletín de esa materia. <b>No suman</b> al boletín oficial.'],
    ['Regla', 'Día sin Educación Física: ausente 1, tarde ¼. Día con Educación Física: clase ½ (tarde ¼) y Educación Física ½ (la tarde no suma). Presente y justificado no suman. Se muestran como fracción (3 ¼).', 'Ausente y justificado valen 1; tarde vale ¼.'],
    ['Cómo se carga', 'Un renglón por alumno con botones <b>P · A · T · J</b>, «Todos presentes», aviso si el día es sábado o feriado y barra fija de «Guardar» con el resumen del día.', 'Igual que la del preceptor; «Recalcular el resumen» sirve para contar los días cargados antes.'],
], [30 * mm, 78 * mm, 66 * mm], first_bold=True))
E.append(Spacer(1, 4))
E.append(P('Además, el docente principal tiene en Mis cursos la asistencia por día o en grilla del mes (presente, ausente, tarde y justificado con motivo), con resumen del curso y CSV. Es un circuito aparte, anterior al del preceptor.', small))
E.append(P('Quién ve y quién puede hacer qué', h1))
cw = [48 * mm, 26 * mm, 26 * mm, 26 * mm, 24 * mm, 24 * mm]
E.append(tabla([
    ['', 'Docente', 'Preceptor', 'Directivo', 'Familia', 'Alumno'],
    ['Práctica y exámenes de intensificación', 'Sí, y ve el avance de todos', 'No necesita', 'No necesita', 'No', 'Sí'],
    ['Cargar valoración, nota final, parciales e intensificación', 'Solo de sus materias', 'No', 'No', 'No', 'No'],
    ['Pedir las calificaciones', 'Las recibe y marca leído', 'Sí', 'No', 'No', 'No'],
    ['Aprobar o pedir revisión de notas', 'No', 'Sí, en su curso (nunca corrige)', 'No', 'No', 'No'],
    ['Fecha límite de carga', 'La ve', 'La ve', 'La fija', 'No', 'No'],
    ['Faltas del boletín', 'No', 'Las carga', 'Las ve, todas', 'Las de su hijo, con el boletín publicado', 'Las suyas, con el boletín publicado'],
    ['Notas finales de cada cuatrimestre', 'Las de sus materias', 'Las de su curso', 'Sí, todas', 'Con el boletín publicado o si el docente autoriza', 'Con el boletín publicado o si el docente autoriza'],
    ['Notas parciales', 'Las suyas', 'Las de su curso', 'Solo con permiso del docente (sin pantalla aún)', 'Solo si el docente lo marca', 'Solo si el docente lo marca'],
    ['Boletín oficial del curso', 'No', 'Vista previa, impresión y publicar', 'Vista previa, impresión y publicar', 'Su hoja, si está publicado', 'Su hoja, si está publicado'],
    ['Estructura, códigos de ingreso y aprobar familias', 'Solo el docente principal', 'No', 'Sí', 'No', 'No'],
], cw))
E.append(P('«Si el docente autoriza» significa que el docente de esa materia marcó la casilla correspondiente <b>y</b> que la escuela abrió el candado de la herramienta; hasta entonces ni alumnos ni familias ven nada. La tabla describe lo que garantizan las reglas del servidor: las pantallas de alumno y familia ya existen, pero siguen cerradas hasta probarlas con cuentas reales.', small))
E.append(PageBreak())

# ---------------------------------------------------------------- 5. Qué se puede hacer
E += [P('Qué se puede hacer hoy, persona por persona', h1)]
E.append(tabla([
    ['Rol', 'Qué puede hacer', 'Dónde'],
    ['Docente principal', 'Ver el avance de cada curso, puntajes e ingresos; mostrar u ocultar ejercicios; habilitar el Examen 2 por curso; aprobar alumnos; asignar roles; armar la estructura; emitir los códigos de ingreso y aprobar familias; usar Mis cursos (consultas, entregas, asistencia, notas, avisos, calendario, material, actividades, materias pendientes, boletín RITE por alumno).', '#/docente · #/cursos'],
    ['Docente de materia', 'Ver solo las materias que le asignaron; cargar valoración, nota final, parciales e intensificación; cargar las faltas de su materia; leer los pedidos del preceptor; decidir qué ven alumnos y familias.', '#/materias'],
    ['Preceptor', 'Cargar la asistencia del boletín con la regla de Educación Física; pedir calificaciones; aprobar o pedir revisión; armar y publicar el boletín del curso.', '#/preceptor'],
    ['Directivo', 'Ver faltas, notas finales y valoraciones de toda la escuela; fijar la fecha límite de carga; armar la estructura; emitir códigos y aprobar familias; ver y publicar el boletín del curso. No carga ni modifica notas y no lee los perfiles de los alumnos.', '#/directivo'],
    ['Familia', 'Elegir a cuál de sus hijos mirar y ver su mini boletín y su boletín publicado, con el mismo diseño que el alumno.', '#/familia'],
    ['Alumno', 'Practicar, rendir los exámenes, ver su progreso y su avatar y seguir en otro dispositivo sin perder las respuestas. Mis notas y las herramientas del curso están hechas pero cerradas.', '#/intensificacion · #/progreso · #/mis-notas (cerrada)'],
], [30 * mm, 112 * mm, 32 * mm]))
E.append(P('Pensado para el celular', h2))
E += B(['Lista de alumnos del docente en filas compactas (una fila por alumno, filtros plegados), asistencia con un renglón por alumno y una barra fija de «Guardar».',
        'Solapas que se deslizan en una sola fila (Directivo, Ajustes, Preceptor, Materias y Estructura) y la sesión (email y «Cerrar sesión») siempre arriba, igual en todos los paneles.',
        'Diseño pensado para 375, 768 y 1280 px, con modo oscuro, foco visible y estados de cargando, vacío y error. <i>Falta revisar en un celular real las últimas mejoras.</i>'])
E.append(P('Lo que no se puede todavía', h1))
E += B(['<b>Alumnos y familias no ven sus notas ni las herramientas del curso desde su cuenta</b>: está hecho, pero cerrado a propósito hasta probarlo con cuentas reales.',
        '<b>El directivo no puede pedir las notas parciales desde su pantalla</b>: las reglas y la lógica están hechas; falta la pantalla.',
        '<b>No hay avisos al celular ni por correo</b>: las novedades se ven dentro de la aplicación.',
        '<b>No hay subida de archivos o fotos</b> en las entregas (solo texto y enlaces) hasta pasar a un plan de pago por uso.',
        '<b>No hay archivo por ciclo lectivo</b> ni se migraron las notas viejas: conviven dos circuitos de notas, la planilla de Mis cursos (de donde sale el boletín RITE por alumno) y las notas por materia y cuatrimestre (lo nuevo).',
        '<b>El administrador y el docente son hoy la misma cuenta</b>; separarlos queda para más adelante.',
        'El puntaje de los exámenes de intensificación se calcula en el dispositivo del alumno: sirve para practicar y orientar, <b>no para calificar de manera definitiva</b>.'])
E.append(PageBreak())

# ---------------------------------------------------------------- 6. Seguridad, calidad, piloto
E += [P('Seguridad y calidad', h1)]
E.append(P('Las restricciones viven en las <b>reglas del servidor</b> (Firebase), no solo en esconder botones: aunque alguien pida datos que no le corresponden, el servidor se los niega. Esas reglas y la lógica de la aplicación tienen pruebas automáticas.'))
E.append(tabla([
    ['Qué se probó', 'Resultado al 8 de diciembre de 2026'],
    ['Reglas de seguridad con el emulador (permisos uno por uno: un alumno no lee a otro, la familia solo ve a su hijo, el directivo no carga notas ni lee perfiles, los códigos de ingreso se usan una sola vez…)', '<b>290 pruebas, todas pasan</b> (268 en la corrida completa y las 22 del directivo, sueltas). En Windows la corrida completa a veces se cierra; ese archivo se corre solo.'],
    ['Lógica de la aplicación (corrector, cursos, faltas, notas, boletín, QR, pantallas)', '<b>485 pruebas, todas pasan</b>, y el sitio compila.'],
    ['Publicación', 'Reglas y aplicación publicadas el 8/12 (<i>npm run deploy</i> correcto).'],
    ['Con cuentas reales', '<b>Falta</b>: QR, boletín publicado, candados por materia, pedido de calificaciones con fecha límite, e intensificación con nota final.'],
], [96 * mm, 78 * mm]))
E.append(P('Cómo empezar sin riesgo: un piloto chico', h1))
E.append(tabla([
    ['Etapa', 'Qué se hace', 'Quién participa'],
    ['1. Con el docente', 'Crear las cuentas de prueba y recorrer el circuito completo: QR de un curso de prueba, el docente carga notas y faltas, el preceptor aprueba, el directivo mira, se publica el boletín y la familia lo ve.', 'Docente'],
    ['2. Con un curso', 'Abrir una herramienta a la vez en un solo curso (por ejemplo consultas y entregas, y después «Mis notas») y mirar qué pasa.', 'Docente y un curso'],
    ['3. Con el personal', 'Con cuentas reales y por invitación: estructura, asistencia del boletín, pedido de calificaciones y aprobación de notas.', 'Directivo, preceptor y docentes'],
    ['4. Con las familias', 'Con la escuela, definir qué datos se publican, cuándo y con qué aviso; recién entonces repartir los QR de las familias.', 'Escuela, familias'],
], [30 * mm, 112 * mm, 32 * mm]))
E.append(P('Lo que hay que acordar con la escuela antes de abrir algo', h2))
E += B(['Quién carga y quién revisa las notas (hoy: el docente carga, el preceptor aprueba) y quién publica el boletín.',
        'La regla de la nota final, en especial el cuatrimestre aprobado con 4 en diciembre o febrero.',
        'La fecha límite de carga de cada cuatrimestre y qué se hace con quien no llega.',
        'Con qué datos reales de menores se trabaja y quién los autoriza (el boletín no guarda el DNI) y si la familia puede leer el perfil de su hijo o solo el nombre.',
        'Cómo se reparten los QR (cuadernos de comunicaciones) y qué se hace si uno se pierde.',
        'Cómo se avisa a las familias cuando algo se publica.'])
E.append(P('Qué sigue', h1))
E.append(tabla([
    ['Orden', 'Tarea', 'Para qué'],
    ['1', 'Probar con cuentas reales (QR, boletín publicado, candados, pedido de calificaciones, intensificación y final) y mirar las pantallas en un celular real.', 'Validar lo ya hecho antes de abrirlo a los alumnos.'],
    ['2', 'Ciclo lectivo y migración de las notas viejas a los periodos.', 'Poder archivar 2026 y empezar 2027.'],
    ['3', 'Pantalla del pedido de notas parciales del directivo.', 'Cerrar el circuito que ya tiene reglas.'],
    ['4', 'Separar la cuenta administradora de la docente.', 'Que el administrador sea una cuenta técnica.'],
    ['5', 'Avisos al celular o por correo; subida de archivos (plan Blaze).', 'Mejoras de comodidad.'],
], [16 * mm, 100 * mm, 58 * mm]))

doc.build(E)
print('listo', OUT)
