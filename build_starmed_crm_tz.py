from pathlib import Path
from datetime import date
import textwrap

from PIL import Image, ImageDraw, ImageFont
from docx import Document
from docx.enum.section import WD_SECTION
from docx.enum.style import WD_STYLE_TYPE
from docx.enum.table import WD_ALIGN_VERTICAL, WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_BREAK
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Inches, Pt, RGBColor


ROOT = Path(__file__).resolve().parent
OUT_DIR = ROOT / "Документы"
TMP_DIR = ROOT / ".doc_build"
OUT_DIR.mkdir(exist_ok=True)
TMP_DIR.mkdir(exist_ok=True)
OUTPUT = OUT_DIR / "STARMED_CRM_Техническое_задание_MVP.docx"

NAVY = "10384A"
TEAL = "0D7182"
PALE = "EAF4F6"
PALE_2 = "F5F8F9"
GRAY = "D9D9D9"
MID_GRAY = "6B7280"
BLACK = "000000"
WHITE = "FFFFFF"


def font_path(bold=False):
    candidates = [
        Path("C:/Windows/Fonts/arialbd.ttf" if bold else "C:/Windows/Fonts/arial.ttf"),
        Path("C:/Windows/Fonts/calibrib.ttf" if bold else "C:/Windows/Fonts/calibri.ttf"),
    ]
    for candidate in candidates:
        if candidate.exists():
            return str(candidate)
    return None


def pil_font(size, bold=False):
    fp = font_path(bold)
    return ImageFont.truetype(fp, size) if fp else ImageFont.load_default()


def wrap_draw(draw, text, font, max_width):
    words = text.split()
    lines, current = [], ""
    for word in words:
        candidate = (current + " " + word).strip()
        if draw.textbbox((0, 0), candidate, font=font)[2] <= max_width:
            current = candidate
        else:
            if current:
                lines.append(current)
            current = word
    if current:
        lines.append(current)
    return lines


def centered_text(draw, box, title, subtitle=None, fill=BLACK, title_size=36, subtitle_size=25):
    x1, y1, x2, y2 = box
    tf = pil_font(title_size, True)
    sf = pil_font(subtitle_size, False)
    title_lines = wrap_draw(draw, title, tf, x2 - x1 - 36)
    subtitle_lines = wrap_draw(draw, subtitle, sf, x2 - x1 - 36) if subtitle else []
    title_h = sum(draw.textbbox((0, 0), line, font=tf)[3] + 5 for line in title_lines)
    sub_h = sum(draw.textbbox((0, 0), line, font=sf)[3] + 4 for line in subtitle_lines)
    gap = 14 if subtitle_lines else 0
    y = y1 + (y2 - y1 - title_h - sub_h - gap) / 2
    for line in title_lines:
        bbox = draw.textbbox((0, 0), line, font=tf)
        draw.text(((x1 + x2 - (bbox[2] - bbox[0])) / 2, y), line, font=tf, fill=fill)
        y += bbox[3] - bbox[1] + 7
    if subtitle_lines:
        y += gap
        for line in subtitle_lines:
            bbox = draw.textbbox((0, 0), line, font=sf)
            draw.text(((x1 + x2 - (bbox[2] - bbox[0])) / 2, y), line, font=sf, fill=fill)
            y += bbox[3] - bbox[1] + 5


def rounded_box(draw, box, title, subtitle=None, fill="#FFFFFF", outline="#10384A", width=4,
                title_color="#000000", title_size=34, subtitle_size=24):
    x1, y1, x2, y2 = box
    draw.rounded_rectangle((x1 + 8, y1 + 10, x2 + 8, y2 + 10), radius=24, fill="#DDE5E8")
    draw.rounded_rectangle(box, radius=24, fill=fill, outline=outline, width=width)
    centered_text(draw, box, title, subtitle, fill=title_color,
                  title_size=title_size, subtitle_size=subtitle_size)


def arrow(draw, start, end, color="#0D7182", width=7, label=None, label_offset=(0, -34)):
    draw.line([start, end], fill=color, width=width)
    import math
    angle = math.atan2(end[1] - start[1], end[0] - start[0])
    length = 22
    for shift in (0.6, -0.6):
        p = (end[0] - length * math.cos(angle + shift), end[1] - length * math.sin(angle + shift))
        draw.line([end, p], fill=color, width=width)
    if label:
        f = pil_font(23, True)
        mx, my = (start[0] + end[0]) / 2 + label_offset[0], (start[1] + end[1]) / 2 + label_offset[1]
        bbox = draw.textbbox((0, 0), label, font=f)
        pad = 8
        draw.rounded_rectangle((mx - (bbox[2] - bbox[0]) / 2 - pad, my - pad,
                                mx + (bbox[2] - bbox[0]) / 2 + pad, my + (bbox[3] - bbox[1]) + pad),
                               radius=8, fill="#FFFFFF")
        draw.text((mx - (bbox[2] - bbox[0]) / 2, my), label, font=f, fill="#334155")


def create_architecture_diagram(path):
    img = Image.new("RGB", (2100, 1180), "white")
    d = ImageDraw.Draw(img)
    d.text((70, 42), "Архитектура CRM STARMED", font=pil_font(52, True), fill="#000000")
    d.text((70, 108), "Прямой и обратный путь данных через единый Backend", font=pil_font(28), fill="#52606D")

    user = (55, 295, 305, 545)
    frontend = (385, 205, 725, 635)
    api = (805, 305, 1055, 535)
    backend = (1135, 150, 1695, 690)
    db = (1775, 300, 2050, 540)

    rounded_box(d, user, "Пользователь", "администратор\nврач\nруководитель", fill="#F5F8F9")
    rounded_box(d, frontend, "Frontend", "React + TypeScript\nстраницы и формы\nсостояние интерфейса\nREST API клиент", fill="#EAF4F6")
    rounded_box(d, api, "REST API", "HTTPS + JSON\nмаршруты Express", fill="#FDF4E7", outline="#B56A12")
    d.rounded_rectangle((backend[0] + 8, backend[1] + 10, backend[2] + 8, backend[3] + 10), radius=24, fill="#DDE5E8")
    d.rounded_rectangle(backend, radius=24, fill="#EDF7F2", outline="#207B55", width=4)
    d.text((backend[0] + 30, backend[1] + 25), "Backend Node.js + Express", font=pil_font(34, True), fill="#000000")
    d.text((backend[0] + 30, backend[1] + 76), "Авторизация, роли, проверка данных и бизнес-правила", font=pil_font(22), fill="#425466")
    module_names = [
        "Заявки", "Пациенты", "Расписание", "Задачи",
        "Общение", "Отчёты", "Услуги", "Аудит"
    ]
    mw, mh = 235, 76
    sx, sy = backend[0] + 30, backend[1] + 135
    for i, name in enumerate(module_names):
        col, row = i % 2, i // 2
        box = (sx + col * 260, sy + row * 92, sx + col * 260 + mw, sy + row * 92 + mh)
        d.rounded_rectangle(box, radius=14, fill="#FFFFFF", outline="#7BA993", width=2)
        centered_text(d, box, name, fill="#000000", title_size=25)
    rounded_box(d, db, "MongoDB", "рабочие данные CRM\nпациенты, заявки, записи", fill="#F1F5E8", outline="#568322")

    y_forward = 250
    arrow(d, (305, y_forward), (385, y_forward), label="действие")
    arrow(d, (725, y_forward), (805, y_forward), label="запрос")
    arrow(d, (1055, y_forward), (1135, y_forward), label="проверка")
    arrow(d, (1695, y_forward), (1775, y_forward), label="чтение / запись")

    y_back = 590
    arrow(d, (385, y_back), (305, y_back), color="#557A95", label="результат", label_offset=(0, 18))
    arrow(d, (805, y_back), (725, y_back), color="#557A95", label="JSON", label_offset=(0, 18))
    arrow(d, (1135, y_back), (1055, y_back), color="#557A95", label="ответ", label_offset=(0, 18))
    arrow(d, (1775, y_back), (1695, y_back), color="#557A95", label="данные", label_offset=(0, 18))

    note_box = (285, 790, 1815, 1080)
    d.rounded_rectangle(note_box, radius=20, fill="#FAFBFC", outline="#CBD5E1", width=3)
    d.text((330, 825), "Ключевое правило", font=pil_font(32, True), fill="#000000")
    note = ("React не подключается к MongoDB напрямую. Frontend знает только адрес REST API. "
            "Backend проверяет пользователя и данные, выполняет правила клиники, обращается к базе и "
            "возвращает только разрешённый результат.")
    lines = wrap_draw(d, note, pil_font(28), note_box[2] - note_box[0] - 90)
    y = 885
    for line in lines:
        d.text((330, y), line, font=pil_font(28), fill="#334155")
        y += 42
    img.save(path, quality=96, dpi=(180, 180))


def create_deployment_diagram(path):
    img = Image.new("RGB", (1800, 1120), "white")
    d = ImageDraw.Draw(img)
    d.text((70, 42), "Развёртывание CRM STARMED", font=pil_font(52, True), fill="#000000")
    d.text((70, 108), "GitHub хранит код, рабочие данные находятся только в MongoDB", font=pil_font(28), fill="#52606D")

    dev = (70, 225, 390, 430)
    gh = (600, 170, 1200, 400)
    vercel = (220, 585, 610, 805)
    railway = (760, 585, 1150, 805)
    mongo = (1310, 585, 1700, 805)
    user = (70, 890, 450, 1050)

    rounded_box(d, dev, "Разработчик", "готовит и проверяет изменения", fill="#F5F8F9")
    rounded_box(d, gh, "GitHub", "исходный код\nистория изменений\nавтоматический запуск развёртывания", fill="#EEF1F5")
    rounded_box(d, vercel, "Vercel", "React + TypeScript\nпубличный Frontend", fill="#EAF4F6")
    rounded_box(d, railway, "Railway", "Node.js + Express\nзакрытые секреты и REST API", fill="#FDF4E7", outline="#B56A12")
    rounded_box(d, mongo, "MongoDB", "рабочая база STARMED\nрезервные копии", fill="#F1F5E8", outline="#568322")
    rounded_box(d, user, "Пользователь CRM", "открывает Frontend в браузере", fill="#F5F8F9")

    arrow(d, (390, 320), (600, 285), label="push кода")
    arrow(d, (760, 400), (470, 585), label="deploy Frontend")
    arrow(d, (1040, 400), (955, 585), label="deploy Backend")
    arrow(d, (450, 940), (415, 805), label="HTTPS")
    arrow(d, (610, 690), (760, 690), label="REST API")
    arrow(d, (1150, 690), (1310, 690), label="защищённое соединение")
    arrow(d, (1310, 755), (1150, 755), color="#557A95", label="данные", label_offset=(0, 18))
    arrow(d, (760, 755), (610, 755), color="#557A95", label="JSON", label_offset=(0, 18))

    d.text((1240, 250), "В GitHub запрещено хранить:", font=pil_font(28, True), fill="#000000")
    banned = ["данные пациентов", "экспорты базы", "пароли и токены", "строку подключения MongoDB"]
    y = 300
    for item in banned:
        d.ellipse((1244, y + 9, 1257, y + 22), fill="#B42318")
        d.text((1270, y), item, font=pil_font(24), fill="#475569")
        y += 45
    img.save(path, quality=96, dpi=(180, 180))


def set_repeat_table_header(row):
    tr_pr = row._tr.get_or_add_trPr()
    tbl_header = OxmlElement('w:tblHeader')
    tbl_header.set(qn('w:val'), 'true')
    tr_pr.append(tbl_header)


def set_cell_shading(cell, fill):
    tc_pr = cell._tc.get_or_add_tcPr()
    shd = tc_pr.find(qn('w:shd'))
    if shd is None:
        shd = OxmlElement('w:shd')
        tc_pr.append(shd)
    shd.set(qn('w:fill'), fill)


def set_cell_margins(cell, top=100, start=110, bottom=100, end=110):
    tc = cell._tc
    tc_pr = tc.get_or_add_tcPr()
    tc_mar = tc_pr.first_child_found_in('w:tcMar')
    if tc_mar is None:
        tc_mar = OxmlElement('w:tcMar')
        tc_pr.append(tc_mar)
    for m, v in [('top', top), ('start', start), ('bottom', bottom), ('end', end)]:
        node = tc_mar.find(qn(f'w:{m}'))
        if node is None:
            node = OxmlElement(f'w:{m}')
            tc_mar.append(node)
        node.set(qn('w:w'), str(v))
        node.set(qn('w:type'), 'dxa')


def set_table_borders(table, color=GRAY, size='5'):
    tbl_pr = table._tbl.tblPr
    borders = tbl_pr.find(qn('w:tblBorders'))
    if borders is None:
        borders = OxmlElement('w:tblBorders')
        tbl_pr.append(borders)
    for edge in ('top', 'left', 'bottom', 'right', 'insideH', 'insideV'):
        tag = borders.find(qn(f'w:{edge}'))
        if tag is None:
            tag = OxmlElement(f'w:{edge}')
            borders.append(tag)
        tag.set(qn('w:val'), 'single')
        tag.set(qn('w:sz'), size)
        tag.set(qn('w:space'), '0')
        tag.set(qn('w:color'), color)


def set_repeat_and_no_split(row, repeat=False):
    tr_pr = row._tr.get_or_add_trPr()
    if repeat:
        header = OxmlElement('w:tblHeader')
        header.set(qn('w:val'), 'true')
        tr_pr.append(header)
    cant_split = OxmlElement('w:cantSplit')
    tr_pr.append(cant_split)


def set_run_font(run, name='Arial', size=None, bold=None, color=None, italic=None):
    run.font.name = name
    run._element.get_or_add_rPr().rFonts.set(qn('w:ascii'), name)
    run._element.get_or_add_rPr().rFonts.set(qn('w:hAnsi'), name)
    run._element.get_or_add_rPr().rFonts.set(qn('w:eastAsia'), name)
    if size is not None:
        run.font.size = Pt(size)
    if bold is not None:
        run.bold = bold
    if italic is not None:
        run.italic = italic
    if color:
        run.font.color.rgb = RGBColor.from_string(color)


def set_paragraph_spacing(p, before=0, after=6, line=1.08, keep_with_next=False):
    pf = p.paragraph_format
    pf.space_before = Pt(before)
    pf.space_after = Pt(after)
    pf.line_spacing = line
    pf.keep_with_next = keep_with_next


def add_body(doc, text='', bold_lead=None, align=None, keep=False):
    p = doc.add_paragraph(style='Body Text')
    if bold_lead and text.startswith(bold_lead):
        r1 = p.add_run(bold_lead)
        set_run_font(r1, size=10.5, bold=True)
        r2 = p.add_run(text[len(bold_lead):])
        set_run_font(r2, size=10.5)
    else:
        r = p.add_run(text)
        set_run_font(r, size=10.5)
    if align is not None:
        p.alignment = align
    set_paragraph_spacing(p, after=7, line=1.12, keep_with_next=keep)
    return p


def add_bullet(doc, text, level=0):
    p = doc.add_paragraph(style='List Bullet' if level == 0 else 'List Bullet 2')
    r = p.add_run(text)
    set_run_font(r, size=10.3)
    set_paragraph_spacing(p, after=3, line=1.08)
    return p


def add_number(doc, text, level=0, number=None):
    p = doc.add_paragraph(style='Body Text')
    prefix = f"{number}. " if number is not None else ""
    r = p.add_run(prefix + text)
    set_run_font(r, size=10.3)
    p.paragraph_format.left_indent = Cm(0.65 + level * 0.45)
    p.paragraph_format.first_line_indent = Cm(-0.65)
    set_paragraph_spacing(p, after=4, line=1.08)
    return p


def add_heading(doc, text, level=1, page_break_before=False):
    p = doc.add_paragraph(style=f'Heading {level}')
    r = p.add_run(text)
    set_run_font(r, size={1: 17, 2: 13, 3: 11.3}.get(level, 10.5), bold=True, color=BLACK)
    set_paragraph_spacing(p, before={1: 14, 2: 10, 3: 7}.get(level, 6),
                          after={1: 7, 2: 5, 3: 4}.get(level, 4), line=1.0, keep_with_next=True)
    p.paragraph_format.page_break_before = page_break_before
    return p


def add_table(doc, headers, rows, widths=None, font_size=8.6, center_cols=None):
    table = doc.add_table(rows=1, cols=len(headers))
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.autofit = False
    tbl_pr = table._tbl.tblPr
    layout = tbl_pr.find(qn('w:tblLayout'))
    if layout is None:
        layout = OxmlElement('w:tblLayout')
        tbl_pr.append(layout)
    layout.set(qn('w:type'), 'fixed')
    set_table_borders(table)
    if widths:
        for idx, width in enumerate(widths):
            table.columns[idx].width = Inches(width)
    hdr = table.rows[0]
    set_repeat_and_no_split(hdr, repeat=True)
    for idx, header in enumerate(headers):
        cell = hdr.cells[idx]
        set_cell_shading(cell, NAVY)
        set_cell_margins(cell, 110, 100, 110, 100)
        cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
        if widths:
            cell.width = Inches(widths[idx])
        p = cell.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p.paragraph_format.keep_with_next = True
        r = p.add_run(str(header))
        set_run_font(r, size=font_size, bold=True, color=WHITE)
        set_paragraph_spacing(p, after=0, line=1.0)
    center_cols = set(center_cols or [])
    for ridx, row_data in enumerate(rows):
        row = table.add_row()
        set_repeat_and_no_split(row)
        for idx, value in enumerate(row_data):
            cell = row.cells[idx]
            if widths:
                cell.width = Inches(widths[idx])
            cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
            set_cell_margins(cell, 90, 100, 90, 100)
            if ridx % 2 == 1:
                set_cell_shading(cell, PALE_2)
            p = cell.paragraphs[0]
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER if idx in center_cols else WD_ALIGN_PARAGRAPH.LEFT
            r = p.add_run(str(value))
            set_run_font(r, size=font_size, color=BLACK)
            set_paragraph_spacing(p, after=0, line=1.04)
    after = doc.add_paragraph()
    set_paragraph_spacing(after, after=2)
    return table


def add_caption(doc, text):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = p.add_run(text)
    set_run_font(r, size=8.8, italic=True, color=MID_GRAY)
    set_paragraph_spacing(p, before=3, after=8)
    return p


def add_mermaid(doc, source):
    for line in source.strip().splitlines():
        p = doc.add_paragraph()
        r = p.add_run(line.rstrip())
        set_run_font(r, name='Courier New', size=7.3, color='2F3B45')
        p.paragraph_format.left_indent = Cm(0.3)
        p.paragraph_format.right_indent = Cm(0.2)
        set_paragraph_spacing(p, after=0, line=1.0)
    p = doc.add_paragraph()
    set_paragraph_spacing(p, after=4)


def add_page_field(paragraph):
    paragraph.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r1 = paragraph.add_run("STARMED CRM  |  Техническое задание  |  ")
    set_run_font(r1, size=8, color=MID_GRAY)
    run = paragraph.add_run()
    fld_char1 = OxmlElement('w:fldChar')
    fld_char1.set(qn('w:fldCharType'), 'begin')
    instr_text = OxmlElement('w:instrText')
    instr_text.set(qn('xml:space'), 'preserve')
    instr_text.text = ' PAGE '
    fld_char2 = OxmlElement('w:fldChar')
    fld_char2.set(qn('w:fldCharType'), 'end')
    run._r.append(fld_char1)
    run._r.append(instr_text)
    run._r.append(fld_char2)
    set_run_font(run, size=8, color=MID_GRAY)


def configure_document(doc):
    section = doc.sections[0]
    section.page_width = Inches(8.5)
    section.page_height = Inches(11)
    section.top_margin = Inches(0.72)
    section.bottom_margin = Inches(0.68)
    section.left_margin = Inches(0.72)
    section.right_margin = Inches(0.72)

    styles = doc.styles
    normal = styles['Normal']
    normal.font.name = 'Arial'
    normal._element.rPr.rFonts.set(qn('w:ascii'), 'Arial')
    normal._element.rPr.rFonts.set(qn('w:hAnsi'), 'Arial')
    normal._element.rPr.rFonts.set(qn('w:eastAsia'), 'Arial')
    normal.font.size = Pt(10.5)
    normal.font.color.rgb = RGBColor(0, 0, 0)
    normal.paragraph_format.space_after = Pt(6)
    normal.paragraph_format.line_spacing = 1.1

    title = styles['Title']
    title.font.name = 'Arial'
    title._element.rPr.rFonts.set(qn('w:ascii'), 'Arial')
    title._element.rPr.rFonts.set(qn('w:hAnsi'), 'Arial')
    title._element.rPr.rFonts.set(qn('w:eastAsia'), 'Arial')
    title.font.size = Pt(28)
    title.font.bold = True
    title.font.color.rgb = RGBColor(0, 0, 0)
    title.paragraph_format.space_after = Pt(12)
    title_ppr = title._element.get_or_add_pPr()
    title_border = title_ppr.find(qn('w:pBdr'))
    if title_border is not None:
        title_ppr.remove(title_border)

    for level in (1, 2, 3):
        style = styles[f'Heading {level}']
        style.font.name = 'Arial'
        style._element.rPr.rFonts.set(qn('w:ascii'), 'Arial')
        style._element.rPr.rFonts.set(qn('w:hAnsi'), 'Arial')
        style._element.rPr.rFonts.set(qn('w:eastAsia'), 'Arial')
        style.font.color.rgb = RGBColor(0, 0, 0)
        style.font.bold = True
        style.paragraph_format.keep_with_next = True

    for list_style in ('List Bullet', 'List Bullet 2', 'List Number', 'List Number 2'):
        s = styles[list_style]
        s.font.name = 'Arial'
        s._element.rPr.rFonts.set(qn('w:ascii'), 'Arial')
        s._element.rPr.rFonts.set(qn('w:hAnsi'), 'Arial')
        s._element.rPr.rFonts.set(qn('w:eastAsia'), 'Arial')
        s.font.size = Pt(10.3)

    for sec in doc.sections:
        add_page_field(sec.footer.paragraphs[0])


def add_cover(doc):
    for _ in range(3):
        doc.add_paragraph()
    p_brand = doc.add_paragraph()
    p_brand.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = p_brand.add_run("STARMED")
    set_run_font(r, size=18, bold=True, color=NAVY)
    set_paragraph_spacing(p_brand, after=20)

    p = doc.add_paragraph(style='Title')
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = p.add_run("Техническое задание на CRM STARMED")
    set_run_font(r, size=28, bold=True, color=BLACK)

    p2 = doc.add_paragraph()
    p2.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = p2.add_run("Архитектура, страницы, данные и план MVP для частной ЛОР-клиники")
    set_run_font(r, size=14, color='334155')
    set_paragraph_spacing(p2, after=28)

    meta = [
        ("Версия", "1.0"),
        ("Статус", "Готово к оценке и декомпозиции разработки"),
        ("Дата", "22 ноября 2026 года"),
        ("Технологии", "React + TypeScript, Node.js + Express, MongoDB"),
        ("Размещение", "Vercel, Railway, GitHub"),
    ]
    table = doc.add_table(rows=0, cols=2)
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.autofit = False
    set_table_borders(table, color='E5E7EB', size='4')
    for idx, (key, value) in enumerate(meta):
        row = table.add_row()
        row.cells[0].width = Inches(1.55)
        row.cells[1].width = Inches(4.65)
        for cell in row.cells:
            set_cell_margins(cell, 120, 130, 120, 130)
            cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
            if idx % 2:
                set_cell_shading(cell, PALE_2)
        p0 = row.cells[0].paragraphs[0]
        rr = p0.add_run(key)
        set_run_font(rr, size=9.5, bold=True, color=NAVY)
        p1 = row.cells[1].paragraphs[0]
        rr = p1.add_run(value)
        set_run_font(rr, size=9.5)

    doc.add_paragraph()
    p3 = doc.add_paragraph()
    p3.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = p3.add_run("Документ объединяет бизнес-требования, функциональный объём, модель данных и техническую архитектуру первой рабочей версии CRM.")
    set_run_font(r, size=10.2, italic=True, color=MID_GRAY)
    set_paragraph_spacing(p3, before=22, after=0, line=1.15)
    doc.add_page_break()


def build_document():
    arch_png = TMP_DIR / "architecture.png"
    deploy_png = TMP_DIR / "deployment.png"
    create_architecture_diagram(arch_png)
    create_deployment_diagram(deploy_png)

    doc = Document()
    configure_document(doc)
    add_cover(doc)

    add_heading(doc, "Назначение документа", 1)
    add_body(doc, "Этот документ задаёт согласованную основу для разработки CRM STARMED. Он описывает бизнес-задачу, роли, страницы, функции, структуру MongoDB, архитектуру React и Express, правила безопасности, критерии готовности и идеи развития после MVP.")
    add_body(doc, "Рекомендуемое решение: модульный монолит. Frontend, Backend и база данных остаются отдельными техническими компонентами, но Backend разворачивается как одно приложение с понятными внутренними модулями. Это снижает стоимость и сложность запуска, сохраняя возможность дальнейшего развития.")

    add_heading(doc, "Ключевые исходные предположения", 2)
    assumptions = [
        "STARMED — частная ЛОР-клиника в городе Сатпаев по адресу улица Абая 63.",
        "Клиника принимает взрослых и детей и оказывает консультационные, диагностические и процедурные ЛОР-услуги.",
        "Основные каналы обращения: сайт, телефон, WhatsApp, Instagram и рекомендации.",
        "На старте используется одна локация. Поддержка сети филиалов не входит в MVP.",
        "CRM управляет обращениями, записью и коммуникацией, но не заменяет медицинскую информационную систему и не хранит полную медицинскую карту.",
        "Текущий сайт содержит демонстрационную онлайн-запись без Backend; рабочая версия должна передавать заявки в CRM через REST API.",
    ]
    for item in assumptions:
        add_bullet(doc, item)

    add_heading(doc, "Содержание", 1)
    contents = [
        "1. Бизнес-задача и цели CRM",
        "2. Пользователи и права доступа",
        "3. Функциональный объём MVP",
        "4. Пользовательский сценарий",
        "5. Страницы и интерфейс",
        "6. Данные и коллекции MongoDB",
        "7. Операции Create Read Update Delete",
        "8. Архитектура приложения",
        "9. Развёртывание проекта",
        "10. Безопасность и персональные данные",
        "11. Нефункциональные требования",
        "12. Критерии приёмки MVP",
        "13. Этапы реализации",
        "14. Идеи развития и применение ИИ",
        "15. Ограничения риски и решения",
    ]
    for item in contents:
        add_body(doc, item)
    doc.add_page_break()

    add_heading(doc, "1 Бизнес задача и цели CRM", 1)
    add_heading(doc, "1.1 Проблема бизнеса", 2)
    add_body(doc, "Обращения пациентов могут находиться одновременно в телефоне, WhatsApp, Instagram, сообщениях сайта и записях сотрудников. Без единой системы заявка может потеряться, пациенту могут не перезвонить, запись не подтвердить, а руководитель не увидит, почему обращение не стало посещением.")
    add_body(doc, "CRM создаёт единый управляемый путь пациента: новое обращение, контакт администратора, подбор услуги и времени, запись, подтверждение, посещение и повторное взаимодействие.")

    add_heading(doc, "1.2 Для чего нужна система", 2)
    purposes = [
        "собирать все обращения в одном месте и назначать ответственного сотрудника;",
        "быстро находить пациента и видеть организационную историю общения;",
        "показывать свободные интервалы и исключать двойную запись;",
        "напоминать сотрудникам о звонках и повторных визитах;",
        "отправлять пациентам подтверждения и напоминания;",
        "показывать руководителю конверсию, отмены, неявки, источники заявок и загрузку врача.",
    ]
    for item in purposes:
        add_bullet(doc, item)

    add_heading(doc, "1.3 Польза для владельца", 2)
    benefits = [
        ["Меньше потерь", "Каждая заявка получает статус, ответственного и следующее действие."],
        ["Больше состоявшихся приёмов", "Подтверждения и напоминания уменьшают неявки."],
        ["Контроль сотрудников", "Видны скорость реакции, просроченные задачи и результат обработки."],
        ["Понятная реклама", "Источник сохраняется в заявке и сравнивается с посещениями."],
        ["Повторные визиты", "Система создаёт задачи на контроль и повторную запись."],
        ["Управленческие решения", "Руководитель видит факты, а не разрозненные таблицы и устные отчёты."],
    ]
    add_table(doc, ["Результат", "Практическая польза"], benefits, widths=[1.65, 5.15], font_size=9.0)

    add_heading(doc, "1.4 Границы CRM", 2)
    add_body(doc, "В CRM хранятся контактные и организационные данные. Диагнозы, назначения, результаты анализов, изображения обследований и полная медицинская история должны находиться в специализированной медицинской системе. Если такая система уже используется, CRM должна получать из неё только необходимый минимум через интеграцию.")

    add_heading(doc, "2 Пользователи и права доступа", 1)
    roles = [
        ["Администратор клиники", "Принимает обращения, создаёт пациентов, записывает на приём, подтверждает визиты, ведёт задачи и историю общения."],
        ["Врач", "Видит своё расписание и организационные данные записанных пациентов, отмечает результат посещения и необходимость повторного визита."],
        ["Старший администратор", "Распределяет заявки, контролирует просрочки, отмены, неявки и работу администраторов."],
        ["Руководитель", "Смотрит отчёты, конверсию, источники, загрузку и результаты сотрудников без доступа к лишним медицинским деталям."],
        ["Системный администратор", "Управляет пользователями, ролями, услугами, настройками и техническими интеграциями."],
    ]
    add_table(doc, ["Роль", "Что делает простыми словами"], roles, widths=[1.7, 5.1], font_size=8.9)

    access_rows = [
        ["Заявки", "Свои и назначенные", "Нет", "Все", "Отчёт", "Настройка"],
        ["Контакты пациентов", "Да", "Только записанные к врачу", "Да", "Ограниченно", "Без необходимости"],
        ["Расписание", "Да", "Своё", "Да", "Загрузка", "Настройка"],
        ["Запись на приём", "Создание и изменение", "Ограниченно", "Да", "Просмотр", "Настройка"],
        ["История общения", "Да", "Только по своим пациентам", "Да", "Ограниченно", "Нет"],
        ["Задачи", "Свои", "Свои", "Все по отделу", "Результаты", "Настройка"],
        ["Отчёты", "Личные", "Ограниченно", "По отделу", "Все", "Технические"],
        ["Пользователи и роли", "Нет", "Нет", "Нет", "Просмотр", "Да"],
    ]
    add_heading(doc, "2.1 Матрица доступа", 2)
    add_table(doc, ["Раздел", "Администратор", "Врач", "Старший", "Руководитель", "Системный"],
              access_rows, widths=[1.2, 1.15, 1.35, 1.0, 1.0, 1.1], font_size=7.4, center_cols=[1, 2, 3, 4, 5])
    add_body(doc, "Правило доступа: Backend проверяет роль при каждом защищённом действии. Скрыть кнопку во Frontend недостаточно, потому что пользователь может попытаться вызвать API напрямую.")

    add_heading(doc, "3 Функциональный объём MVP", 1)
    functions = [
        ["Единый список заявок", "Администратор и старший", "Собирает обращения с сайта, телефона и мессенджеров, назначает ответственного.", "MVP критический"],
        ["Карточка пациента", "Администратор и врач", "Хранит контакты, согласие и организационную историю без медицинской карты.", "MVP критический"],
        ["Воронка заявок", "Администратор и руководитель", "Показывает этап от новой заявки до посещения, отказа или неявки.", "MVP высокий"],
        ["Расписание и запись", "Администратор и врач", "Показывает свободное время, предотвращает двойную запись, поддерживает перенос и отмену.", "MVP критический"],
        ["Задачи", "Все рабочие роли", "Напоминает перезвонить, подтвердить визит или пригласить повторно.", "MVP высокий"],
        ["Уведомления", "Администратор и пациент", "Отправляет подтверждение, напоминание и сообщение об изменении записи.", "MVP высокий"],
        ["Базовые отчёты", "Старший и руководитель", "Показывает конверсию, источники, отмены, неявки и загрузку.", "MVP высокий"],
        ["ИИ помощник", "Администратор и руководитель", "Готовит сводки и черновики, но не принимает медицинские решения.", "После MVP"],
    ]
    add_table(doc, ["Функция", "Кто использует", "Для чего нужна", "Приоритет"], functions,
              widths=[1.45, 1.45, 3.25, 0.9], font_size=7.9, center_cols=[3])

    add_heading(doc, "3.1 Статусы заявки", 2)
    add_body(doc, "Основной путь: Новая → Связались → Подбираем время → Записан → Подтверждён → Пришёл → Завершено.")
    add_body(doc, "Дополнительные конечные состояния: Отказ, Не удалось связаться, Отмена, Неявка и Архив. Для отказа и отмены обязательно сохраняется причина.")

    add_heading(doc, "3.2 Что не входит в MVP", 2)
    exclusions = [
        "полноценная электронная медицинская карта и постановка диагноза;",
        "склад лекарств и расходных материалов;",
        "бухгалтерия, касса и расчёт заработной платы;",
        "сложная программа лояльности и массовый маркетинг;",
        "мобильное приложение пациента;",
        "несколько филиалов;",
        "самостоятельная ИИ-диагностика или медицинские рекомендации.",
    ]
    for item in exclusions:
        add_bullet(doc, item)

    add_heading(doc, "4 Пользовательский сценарий", 1)
    scenario = [
        "Алия выбирает на сайте услугу «Консультация ЛОР-врача», дату и время и оставляет имя и телефон.",
        "Сайт отправляет заявку в REST API. CRM проверяет телефон и связывает обращение с существующим пациентом либо создаёт новую карточку.",
        "В разделе «Заявки» появляется карточка со статусом «Новая», источником «Сайт» и ответственным администратором.",
        "Администратор звонит Алие, уточняет организационные детали и подтверждает выбранное время.",
        "CRM проверяет расписание врача и создаёт запись. Статус заявки меняется на «Записан».",
        "Пациент получает сообщение с датой, временем, адресом и способом отмены или переноса.",
        "За день до приёма CRM отправляет напоминание. После ответа статус записи меняется на «Подтверждена».",
        "В день приёма администратор отмечает приход. Врач проводит осмотр, а медицинскую информацию ведёт в медицинской системе.",
        "Если нужен контрольный визит, врач или администратор создаёт задачу связаться с пациентом через установленный срок.",
        "Руководитель видит путь заявки от сайта до состоявшегося посещения и источник результата.",
    ]
    for idx, item in enumerate(scenario, 1):
        add_number(doc, item, number=idx)

    add_heading(doc, "5 Страницы и интерфейс", 1)
    add_heading(doc, "5.1 Боковое меню", 2)
    for item in ["Главная", "Заявки", "Пациенты", "Расписание", "Задачи", "Отчёты", "Настройки только для системного администратора"]:
        add_bullet(doc, item)
    add_body(doc, "Вход, карточка заявки, карточка пациента и форма записи открываются из рабочих разделов и не занимают отдельные пункты бокового меню.")

    page_specs = [
        ("Вход", "Безопасный вход сотрудника.", "Логин, пароль, ошибка входа.", "Войти, показать пароль.", "Форма входа, кнопка Войти."),
        ("Главная", "Сводка текущего дня.", "Новые заявки, записи на сегодня, просроченные задачи, отмены и неявки.", "Открыть заявку, выполнить задачу, записать пациента.", "Карточки показателей, ближайшие записи, фильтр даты и сотрудника."),
        ("Заявки", "Основное рабочее место администратора.", "Воронка или таблица обращений, статус, источник, ответственный и следующее действие.", "Создать, назначить, изменить статус, записать, указать отказ, архивировать.", "Новая заявка, Воронка или Таблица, поиск и фильтры по статусу, источнику, услуге, сотруднику и периоду."),
        ("Карточка заявки", "Полная работа по одному обращению.", "Контакты, услуга, источник, история статусов, общение, задачи и записи.", "Изменить данные, оставить комментарий, создать задачу или запись.", "Статус, ответственный, лента истории, Сохранить, Записать, В архив."),
        ("Пациенты", "Единая база пациентов.", "Имя, телефон, последнее обращение, ближайшая запись, ответственный.", "Найти, создать, открыть, записать, архивировать.", "Таблица, поиск по имени и телефону, фильтры и кнопка Добавить пациента."),
        ("Карточка пациента", "Организационная история отношений.", "Контакты, согласие, заявки, посещения, задачи и общение.", "Изменить контакты, создать заявку, запись или задачу.", "Вкладки Обращения, Записи, Задачи, История общения."),
        ("Расписание", "Управление временем врача.", "Календарь, свободные и занятые интервалы, услуга и статус записи.", "Создать, перенести, отменить, подтвердить, отметить приход или неявку.", "День или Неделя, фильтры врача, услуги и даты, кнопка Новая запись."),
        ("Задачи", "Контроль следующих действий.", "Название, пациент, срок, ответственный, приоритет и статус.", "Создать, перенести, назначить, выполнить, открыть связанную сущность.", "Мои, Сегодня, Просроченные, Выполненные, фильтры и чекбокс выполнения."),
        ("Отчёты", "Управленческая аналитика.", "Заявки, записи, посещения, конверсия, источники, отмены, неявки и загрузка.", "Выбрать период и детализацию.", "Карточки показателей, простые графики и фильтры."),
        ("Настройки", "Пользователи и справочники.", "Сотрудники, роли, услуги и параметры уведомлений.", "Добавить, изменить, заблокировать, отключить услугу.", "Вкладки Пользователи, Услуги, Уведомления и формы редактирования."),
    ]
    for title, purpose, info, actions, elements in page_specs:
        add_heading(doc, title, 2)
        add_body(doc, f"Назначение. {purpose}")
        add_bullet(doc, f"Пользователь видит: {info}")
        add_bullet(doc, f"Действия: {actions}")
        add_bullet(doc, f"Элементы: {elements}")

    add_heading(doc, "5.2 Связь страниц и данных", 2)
    page_data = [
        ["Главная", "Заявки, записи, задачи и показатели дня", "requests, appointments, tasks, users", "Открывает записи, создаёт заявку, завершает задачу"],
        ["Заявки", "Воронка обращений", "requests, patients, services, users", "Создаёт, меняет статус, назначает и архивирует"],
        ["Карточка заявки", "Заявка, история, задачи и запись", "requests, patients, tasks, interactions, appointments", "Редактирует, создаёт задачу или запись"],
        ["Пациенты", "Контакты и ближайшие записи", "patients, appointments, users", "Создаёт и открывает карточки"],
        ["Карточка пациента", "Организационная история", "patients, requests, appointments, tasks, interactions", "Обновляет контакты и создаёт действия"],
        ["Расписание", "Время врачей и записи", "workSchedules, appointments, patients, users, services", "Создаёт, переносит, подтверждает и отменяет"],
        ["Задачи", "Задачи и сроки", "tasks, patients, requests, users", "Назначает и завершает"],
        ["Отчёты", "Конверсия, источники, отмены и загрузка", "requests, appointments, tasks, users, services", "Фильтрует и рассчитывает показатели"],
        ["Настройки", "Сотрудники, роли и услуги", "users, services", "Добавляет, изменяет и отключает"],
    ]
    add_table(doc, ["Страница", "Какие данные", "Коллекции", "Действия"], page_data,
              widths=[1.15, 2.05, 2.15, 1.45], font_size=7.4)

    add_heading(doc, "6 Данные и коллекции MongoDB", 1)
    add_body(doc, "MongoDB хранит документы в коллекциях. Поле ObjectId — это уникальный внутренний идентификатор. Ссылки между коллекциями хранят идентификатор связанной записи. Даты хранятся как Date, а на экране показываются в часовом поясе клиники.")

    collections_overview = [
        ["users", "Сотрудники, роли и доступ"],
        ["patients", "Контактные и организационные данные пациентов"],
        ["requests", "Обращения и этапы воронки"],
        ["appointments", "Записи на приём"],
        ["workSchedules", "Рабочие интервалы и исключения врачей"],
        ["tasks", "Задачи и сроки сотрудников"],
        ["interactions", "Звонки, сообщения, комментарии и уведомления"],
        ["services", "Справочник услуг ЛОР-клиники"],
        ["auditLogs", "Журнал важных действий"],
    ]
    add_table(doc, ["Коллекция", "Назначение"], collections_overview, widths=[1.7, 5.1], font_size=9.0)

    collections = [
        ("users", "Учётные записи сотрудников и права доступа.", [
            ["_id", "ObjectId", "Уникальный идентификатор"], ["fullName", "String", "Имя сотрудника"],
            ["email", "String", "Уникальный логин"], ["phone", "String", "Рабочий телефон"],
            ["passwordHash", "String", "Защищённое представление пароля"], ["role", "String", "Роль пользователя"],
            ["specialization", "String или пусто", "Специализация врача"], ["isActive", "Boolean", "Разрешён ли вход"],
            ["createdAt updatedAt", "Date", "Даты создания и изменения"],
        ], "Айгерим Садыкова, администратор, активна, a.sadykova@starmed.kz.", "Используется как ответственный в заявках, задачах и записях."),
        ("patients", "Контакты и организационная история пациента.", [
            ["_id", "ObjectId", "Идентификатор пациента"], ["fullName", "String", "Имя пациента"],
            ["phone", "String", "Нормализованный телефон"], ["email", "String или пусто", "Электронная почта"],
            ["birthDate", "Date или пусто", "Дата рождения"], ["preferredChannel", "String", "Телефон, WhatsApp, SMS или email"],
            ["consentGiven consentDate", "Boolean и Date", "Согласие на обработку данных"],
            ["responsibleUserId", "ObjectId", "Ответственный сотрудник"], ["notes", "String", "Только организационный комментарий"],
            ["isArchived", "Boolean", "Признак архива"], ["createdAt updatedAt", "Date", "Даты записи"],
        ], "Алия Нуржанова, +7 700 123 45 67, связь через WhatsApp, согласие получено.", "Один пациент связан с несколькими заявками, записями, задачами и событиями общения."),
        ("requests", "Каждое отдельное обращение в клинику.", [
            ["_id", "ObjectId", "Идентификатор заявки"], ["patientId", "ObjectId", "Пациент"],
            ["serviceId", "ObjectId или пусто", "Интересующая услуга"], ["source", "String", "Сайт, телефон, WhatsApp, Instagram или рекомендация"],
            ["status", "String", "Этап воронки"], ["responsibleUserId", "ObjectId", "Ответственный"],
            ["description", "String", "Организационное описание запроса"], ["nextActionAt", "Date или пусто", "Следующее действие"],
            ["lossReason", "String или пусто", "Причина отказа"], ["statusHistory", "Array", "Статусы, время и автор изменения"],
            ["isArchived", "Boolean", "Признак архива"], ["createdAt updatedAt", "Date", "Даты"],
        ], "Заявка Алиии на консультацию ЛОР-врача с сайта, статус «Записан», удобное время после 18:00.", "Относится к пациенту, услуге и сотруднику; может иметь запись, задачи и историю общения."),
        ("appointments", "Запланированные и завершённые посещения.", [
            ["_id", "ObjectId", "Идентификатор записи"], ["patientId", "ObjectId", "Пациент"],
            ["requestId", "ObjectId или пусто", "Исходная заявка"], ["serviceId", "ObjectId", "Услуга"],
            ["doctorId", "ObjectId", "Врач"], ["startAt endAt", "Date", "Начало и окончание"],
            ["status", "String", "Запланирована, подтверждена, завершена, отменена или неявка"],
            ["confirmationStatus", "String", "Ожидает, подтверждена или отклонена"],
            ["cancellationReason", "String или пусто", "Причина отмены"], ["createdBy", "ObjectId", "Кто создал"],
            ["createdAt updatedAt", "Date", "Даты"],
        ], "Алия записана 25 ноября 2026 года в 18:30 на консультацию ЛОР-врача, статус «Подтверждена».", "Связывает пациента, заявку, услугу и врача."),
        ("workSchedules", "Рабочее время врача и исключения для расчёта свободных интервалов.", [
            ["_id", "ObjectId", "Идентификатор расписания"], ["doctorId", "ObjectId", "Врач"],
            ["date", "Date", "Конкретная рабочая дата"], ["startTime endTime", "String", "Начало и окончание смены"],
            ["breaks", "Array", "Перерывы"], ["isWorkingDay", "Boolean", "Рабочий ли день"],
            ["note", "String или пусто", "Причина исключения"], ["createdAt updatedAt", "Date", "Даты"],
        ], "25 ноября 2026 года, врач работает с 09:00 до 18:00, перерыв с 13:00 до 14:00.", "Относится к врачу и используется вместе с appointments для показа свободного времени."),
        ("tasks", "Следующие действия сотрудников.", [
            ["_id", "ObjectId", "Идентификатор задачи"], ["title description", "String", "Название и описание"],
            ["type", "String", "Звонок, подтверждение, повторная запись или другое"],
            ["patientId requestId appointmentId", "ObjectId или пусто", "Связанные записи"],
            ["assignedTo", "ObjectId", "Ответственный"], ["dueAt", "Date", "Срок"],
            ["priority", "String", "Обычный или высокий"], ["status", "String", "Новая, в работе, выполнена или отменена"],
            ["completedAt", "Date или пусто", "Время выполнения"], ["createdBy createdAt", "ObjectId и Date", "Автор и дата"],
        ], "Задача подтвердить запись Алиии 24 ноября в 12:00, ответственный Айгерим.", "Может относиться к пациенту, заявке или записи."),
        ("interactions", "История контактов и автоматических уведомлений.", [
            ["_id", "ObjectId", "Идентификатор события"], ["patientId", "ObjectId", "Пациент"],
            ["requestId appointmentId", "ObjectId или пусто", "Связанная заявка или запись"],
            ["type", "String", "Звонок, сообщение, комментарий или уведомление"],
            ["channel", "String", "Телефон, WhatsApp, SMS, email или CRM"],
            ["direction", "String", "Входящее, исходящее или внутреннее"], ["content", "String", "Краткое содержание"],
            ["deliveryStatus", "String или пусто", "Отправлено, доставлено или ошибка"],
            ["createdBy createdAt", "ObjectId или system и Date", "Автор и время"],
        ], "Исходящий звонок Алие: согласовано время 18:30, сотрудник Айгерим.", "Относится к пациенту и при необходимости к заявке или записи."),
        ("services", "Справочник услуг STARMED.", [
            ["_id", "ObjectId", "Идентификатор услуги"], ["name", "String", "Название"],
            ["category", "String", "Консультация, диагностика или процедура"],
            ["durationMinutes", "Number", "Продолжительность"], ["price", "Number или пусто", "Стоимость, если утверждена"],
            ["doctorIds", "Array ObjectId", "Какие врачи оказывают услугу"], ["isActive", "Boolean", "Доступна ли услуга"],
            ["createdAt updatedAt", "Date", "Даты"],
        ], "Консультация ЛОР-врача, 30 минут, категория «Приём», услуга активна.", "Используется в заявках, записях и расписании."),
        ("auditLogs", "Неизменяемый журнал важных действий.", [
            ["_id", "ObjectId", "Идентификатор события"], ["userId", "ObjectId", "Кто выполнил действие"],
            ["action", "String", "Создание, изменение, архивирование или вход"],
            ["entityType entityId", "String и ObjectId", "Тип и идентификатор объекта"],
            ["changes", "Object", "Какие поля изменились"], ["createdAt", "Date", "Время"],
            ["ipAddress", "String", "Адрес устройства"],
        ], "Айгерим изменила статус заявки Алиии с «Новая» на «Связались» 22 ноября в 11:35.", "Может ссылаться на любую важную сущность CRM и не редактируется обычными пользователями."),
    ]

    for name, purpose, fields, example, relation in collections:
        add_heading(doc, name, 2, page_break_before=(name == 'appointments'))
        add_body(doc, purpose, keep=True)
        add_table(doc, ["Поле", "Тип", "Назначение"], fields, widths=[2.0, 1.35, 3.45], font_size=8.1)
        add_body(doc, f"Пример записи. {example}")
        add_body(doc, f"Связи. {relation}")

    add_heading(doc, "6.1 Правила качества данных", 2)
    rules = [
        "Телефон нормализуется до единого формата и используется для поиска возможного дубля.",
        "Email пользователя уникален; пароль никогда не хранится в открытом виде.",
        "Одновременно нельзя создать две активные записи к одному врачу на пересекающееся время.",
        "Для отказа, отмены и неявки сохраняется причина.",
        "Прошедшие записи и аудит не удаляются обычным пользователем.",
        "Все даты сохраняются в едином техническом формате и показываются в часовом поясе клиники.",
        "Свободные интервалы вычисляются из workSchedules за вычетом appointments.",
    ]
    for item in rules:
        add_bullet(doc, item)

    add_heading(doc, "7 Операции Create Read Update Delete", 1)
    add_body(doc, "Основная сущность CRM — заявка. CRUD означает четыре базовые операции с ней.")
    crud = [
        ["Create создание", "Алия отправляет форму на сайте. Backend находит или создаёт пациента, затем создаёт заявку со статусом «Новая», источником «Сайт» и ответственным."],
        ["Read просмотр", "Администратор открывает карточку и видит контакты, услугу, статус, историю общения, задачи и запись. Backend возвращает только данные, разрешённые роли."],
        ["Update изменение", "После звонка администратор добавляет комментарий, меняет статус, создаёт запись и задачу на подтверждение. Изменение попадает в историю и аудит."],
        ["Delete удаление", "Вместо физического удаления заявка архивируется с причиной, например «Дубликат». Она исчезает из основной воронки, но остаётся доступна для контроля и отчётов."],
    ]
    add_table(doc, ["Операция", "Пример в STARMED"], crud, widths=[1.45, 5.35], font_size=9.0)
    add_body(doc, "Физическое удаление персональных данных выполняется только по утверждённому регламенту и с учётом обязательных сроков хранения. В интерфейсе MVP используется безопасное архивирование.")

    add_heading(doc, "8 Архитектура приложения", 1)
    add_body(doc, "Архитектура состоит из пяти понятных частей: пользователь, React Frontend, REST API, Express Backend и MongoDB. Все бизнес-правила и доступ к базе находятся на Backend.")
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    arch_shape = p.add_run().add_picture(str(arch_png), width=Inches(7.0))
    arch_shape._inline.docPr.set(
        "descr",
        "Главная архитектура CRM STARMED: пользователь, React Frontend, REST API, "
        "Backend Node.js и Express, модули клиники и MongoDB с прямым и обратным потоком данных.",
    )
    add_caption(doc, "Схема 1. Главная архитектура и двустороннее движение данных")

    add_heading(doc, "8.1 Mermaid схема главной архитектуры", 2)
    mermaid_main = r'''flowchart LR
    U["Пользователь<br/>администратор, врач, руководитель"]
    subgraph FE["Frontend React + TypeScript"]
        UI["Страницы и формы"]
        STATE["Состояние интерфейса"]
        CLIENT["Клиент REST API"]
    end
    API["REST API<br/>HTTPS + JSON"]
    subgraph BE["Backend Node.js + Express"]
        AUTH["Авторизация и роли"]
        VALID["Проверка данных"]
        subgraph MOD["Модули STARMED"]
            LEADS["Заявки"]
            PAT["Пациенты"]
            APP["Расписание и записи"]
            TASK["Задачи"]
            COM["Общение и уведомления"]
            REP["Отчёты"]
            ADM["Услуги и аудит"]
        end
    end
    DB[("MongoDB<br/>данные CRM")]
    U -->|действие| UI
    UI --> STATE --> CLIENT
    CLIENT -->|HTTP запрос| API
    API --> AUTH --> VALID --> MOD
    MOD -->|чтение и запись| DB
    DB -->|данные| MOD
    MOD -->|результат| API
    API -->|HTTP ответ JSON| CLIENT
    CLIENT --> STATE --> UI
    UI -->|результат на экране| U'''
    add_mermaid(doc, mermaid_main)

    add_heading(doc, "8.2 Компоненты", 2)
    components = [
        ["Пользователь", "Сотрудник работает в браузере. Он вводит данные и получает только разрешённую его ролью информацию.", "Взаимодействует только с React-интерфейсом."],
        ["Frontend React + TypeScript", "Показывает страницы, формы, таблицы, календарь и ошибки ввода. Хранит временное состояние экрана.", "Отправляет HTTPS-запросы в REST API и показывает полученный ответ."],
        ["REST API", "Единый договор между Frontend и Backend: какие данные можно запросить и изменить.", "Получает JSON-запрос, направляет его в Express и возвращает JSON-ответ."],
        ["Backend Node.js + Express", "Проверяет пользователя, права и данные, выполняет бизнес-правила и формирует безопасный ответ.", "Принимает API-запросы, обращается к MongoDB и возвращает результат Frontend."],
        ["MongoDB", "Хранит рабочие данные CRM и связи между ними.", "Принимает запросы только от Backend. Прямого подключения Frontend нет."],
    ]
    add_table(doc, ["Компонент", "За что отвечает", "Как взаимодействует"], components,
              widths=[1.55, 3.0, 2.25], font_size=8.3)

    add_heading(doc, "8.3 Модули Backend", 2)
    modules = [
        ["Авторизация и роли", "Вход, сессия, роли и проверка доступа."],
        ["Заявки", "Воронка от обращения до посещения или отказа."],
        ["Пациенты", "Контакты, согласие и организационная история."],
        ["Расписание и записи", "Рабочие интервалы, свободное время, перенос, отмена и неявка."],
        ["Задачи", "Звонки, подтверждения и повторные визиты."],
        ["Общение и уведомления", "Звонки, комментарии, SMS или WhatsApp события и статус доставки."],
        ["Отчёты", "Расчёт конверсии, источников, отмен и загрузки из рабочих данных."],
        ["Справочники и аудит", "Пользователи, услуги и журнал важных действий."],
    ]
    add_table(doc, ["Модуль", "Назначение"], modules, widths=[2.05, 4.75], font_size=8.8)
    add_body(doc, "Все модули находятся внутри одного Backend-приложения. Они разделены в исходном коде, но не разворачиваются как отдельные микросервисы.")

    add_heading(doc, "8.4 Движение данных на примере новой заявки", 2)
    data_flow = [
        "Администратор или пациент заполняет имя, телефон, услугу и источник во Frontend.",
        "React проверяет очевидные ошибки, например пустое имя или неверный формат телефона.",
        "Frontend отправляет HTTPS-запрос с JSON в REST API Backend.",
        "Backend проверяет сессию и право пользователя создавать заявку.",
        "Backend повторно проверяет все входные данные. Проверке Frontend доверять нельзя.",
        "Backend нормализует телефон и ищет существующего пациента в MongoDB.",
        "Если пациент не найден, Backend создаёт patients; затем создаёт requests со статусом «Новая».",
        "MongoDB возвращает идентификаторы сохранённых документов.",
        "Backend записывает важное действие в auditLogs и формирует ответ без закрытых полей.",
        "React получает JSON, добавляет заявку в воронку и показывает подтверждение. При ошибке показывает понятное сообщение и не имитирует успешное сохранение.",
    ]
    for idx, item in enumerate(data_flow, 1):
        add_number(doc, item, number=idx)
    add_body(doc, "Обязательное правило: React-приложение никогда не получает строку подключения MongoDB и не обращается к базе напрямую. Единственная точка доступа к данным — Backend.")

    add_heading(doc, "9 Развёртывание проекта", 1)
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    deploy_shape = p.add_run().add_picture(str(deploy_png), width=Inches(7.0))
    deploy_shape._inline.docPr.set(
        "descr",
        "Схема развёртывания CRM STARMED: исходный код в GitHub, Frontend на Vercel, "
        "Backend на Railway и рабочие данные пациентов только в MongoDB.",
    )
    add_caption(doc, "Схема 2. Размещение Frontend, Backend, базы и исходного кода")

    add_heading(doc, "9.1 Mermaid схема развёртывания", 2)
    mermaid_deploy = r'''flowchart TB
    DEV["Команда разработки"] -->|загружает исходный код| GH["GitHub<br/>код и история изменений"]
    GH -->|развёртывание Frontend| V["Vercel<br/>React приложение"]
    GH -->|развёртывание Backend| R["Railway<br/>Node.js + Express API"]
    USER["Пользователь CRM"] <-->|HTTPS| V
    V <-->|HTTPS REST API| R
    R <-->|защищённое подключение| M[("MongoDB<br/>рабочие данные STARMED")]
    GH -.-> NOTE["GitHub не хранит<br/>рабочие данные пациентов"]
    M -.-> DATA["Пациенты, заявки, записи,<br/>задачи и история общения"]'''
    add_mermaid(doc, mermaid_deploy)

    deployment_components = [
        ["GitHub", "Хранит исходный код, историю изменений и настройки автоматического развёртывания.", "Не хранит рабочую базу, реальные выгрузки пациентов, пароли, токены или ключи."],
        ["Vercel", "Размещает собранное React-приложение и отдаёт его браузеру по HTTPS.", "Знает публичный адрес API, но не строку подключения MongoDB."],
        ["Railway", "Запускает Backend Node.js + Express и хранит серверные секреты в переменных окружения.", "Принимает запросы только от разрешённого Frontend и обращается к MongoDB."],
        ["MongoDB", "Хранит рабочие данные CRM и резервные копии.", "Доступна Backend по закрытой строке подключения. Рекомендуется управляемый облачный сервис."],
    ]
    add_table(doc, ["Площадка", "Что размещается", "Важное ограничение"], deployment_components,
              widths=[1.2, 3.1, 2.5], font_size=8.4)

    add_heading(doc, "9.2 Поток развёртывания", 2)
    deploy_steps = [
        "Разработчик отправляет проверенные изменения в GitHub.",
        "Vercel получает новую версию Frontend, собирает её и публикует.",
        "Railway получает новую версию Backend, запускает сборку и обновляет API.",
        "Секреты задаются в настройках Vercel и Railway, а не в исходном коде.",
        "Рабочие данные остаются в MongoDB и не копируются в GitHub при каждом развёртывании.",
    ]
    for idx, item in enumerate(deploy_steps, 1):
        add_number(doc, item, number=idx)

    add_heading(doc, "10 Безопасность и персональные данные", 1)
    security = [
        "Весь внешний обмен идёт только по HTTPS.",
        "Backend проверяет роль для каждого защищённого действия.",
        "Пароли хранятся только в виде стойкого хеша.",
        "Строка подключения MongoDB, секрет токена и ключи интеграций находятся в переменных окружения Railway.",
        "CORS разрешает запросы только с утверждённого домена Frontend.",
        "Данные каждого запроса проверяются на Backend, даже если React уже выполнил проверку.",
        "Частота попыток входа и чувствительных API-запросов ограничивается.",
        "Входы, смена статуса, изменение записи и архивирование попадают в auditLogs.",
        "Пользователь получает минимальный объём персональных данных, необходимый его роли.",
        "Резервные копии создаются автоматически, а восстановление периодически проверяется.",
        "Диагнозы и медицинские документы нельзя сохранять в обычных комментариях CRM.",
        "Экспорт данных доступен только уполномоченной роли и также журналируется.",
    ]
    for item in security:
        add_bullet(doc, item)

    add_heading(doc, "10.1 Рекомендуемая авторизация", 2)
    add_body(doc, "Для веб-CRM рекомендуется серверная сессия или короткоживущий токен, передаваемый в защищённой HttpOnly Secure cookie. Это снижает риск кражи токена через скрипт в браузере. Конкретный механизм выбирается при техническом проектировании, но роли всегда проверяются на Backend.")

    add_heading(doc, "10.2 Архивирование и удаление", 2)
    add_body(doc, "Заявки, пациенты, услуги и пользователи сначала переводятся в архив. Физическое удаление допускается только по отдельному регламенту, после проверки связанных данных, прав пользователя и требований к хранению.")

    add_heading(doc, "11 Нефункциональные требования", 1)
    nfr = [
        ["Удобство", "Основные действия доступны на настольном компьютере и планшете. Создание заявки занимает не более двух минут."],
        ["Скорость", "Обычные страницы и операции отвечают до 3 секунд при нормальной связи; тяжёлый отчёт — до 10 секунд."],
        ["Нагрузка MVP", "До 30 одновременно работающих сотрудников без изменения архитектуры."],
        ["Надёжность", "Ошибка уведомления не должна отменять уже сохранённую запись на приём."],
        ["Целостность", "Backend не допускает двойную запись врача на пересекающееся время."],
        ["Резервирование", "Ежедневная автоматическая резервная копия и документированная процедура восстановления."],
        ["Наблюдаемость", "Ошибки Backend регистрируются без записи паролей и лишних персональных данных."],
        ["Совместимость", "Актуальные версии Chrome, Edge и Safari; интерфейс на русском языке."],
        ["Масштабирование", "Модули разделены внутри Backend, чтобы позже добавить филиалы и интеграции без микросервисов на старте."],
    ]
    add_table(doc, ["Область", "Требование MVP"], nfr, widths=[1.45, 5.35], font_size=8.8)

    add_heading(doc, "12 Критерии приёмки MVP", 1)
    acceptance = [
        "Пользователь входит в CRM и видит только разрешённые ролью разделы.",
        "Заявка с сайта попадает в CRM и получает источник, статус и ответственного.",
        "Система находит пациента по нормализованному телефону и предупреждает о возможном дубле.",
        "Администратор создаёт, читает, изменяет и архивирует заявку.",
        "Заявка проходит все основные статусы, а их история сохраняется.",
        "Администратор создаёт запись только в свободный интервал врача.",
        "Нельзя создать две пересекающиеся активные записи одному врачу.",
        "Запись можно подтвердить, перенести, отменить, завершить или отметить неявку.",
        "Сотрудник создаёт задачу, видит просрочку и отмечает выполнение.",
        "Система сохраняет звонок, комментарий или уведомление в истории общения.",
        "Руководитель выбирает период и видит заявки, записи, посещения, конверсию, источники, отмены и неявки.",
        "Важные изменения отображаются в журнале аудита.",
        "Frontend не имеет прямого доступа к MongoDB и не содержит серверных секретов.",
        "Рабочие данные пациентов отсутствуют в GitHub.",
        "Резервная копия базы создаётся и тестовое восстановление успешно выполнено до запуска.",
    ]
    for item in acceptance:
        add_bullet(doc, item)

    add_heading(doc, "13 Этапы реализации", 1)
    roadmap = [
        ["0 Подготовка", "Утвердить роли, статусы, услуги, рабочие часы, причины отказов и способ интеграции текущей формы сайта."],
        ["1 Основа", "Создать репозитории или структуру монорепозитория, окружения, авторизацию, роли, users, services и auditLogs."],
        ["2 Заявки и пациенты", "Реализовать requests, patients, воронку, карточки, поиск дублей и историю статусов."],
        ["3 Расписание", "Реализовать workSchedules, appointments, проверку пересечений, перенос, отмену и неявку."],
        ["4 Задачи и общение", "Добавить tasks, interactions, уведомления и шаблоны подтверждения."],
        ["5 Отчёты и безопасность", "Добавить показатели, ограничения доступа, аудит, мониторинг и резервное копирование."],
        ["6 Пилот", "Перенести минимально нужные данные, обучить сотрудников, провести тест на реальных сценариях и исправить критические проблемы."],
        ["7 ИИ после стабилизации", "Подключать только функции, которые используют качественные данные и не принимают медицинских решений."],
    ]
    add_table(doc, ["Этап", "Результат"], roadmap, widths=[1.35, 5.45], font_size=8.8)

    add_heading(doc, "14 Идеи развития и применение ИИ", 1)
    ai_ideas = [
        ["Краткая сводка обращения", "ИИ собирает несколько сообщений и звонков в короткий организационный итог для администратора.", "После MVP"],
        ["Черновик ответа", "Предлагает вежливый текст ответа по утверждённым правилам клиники; сотрудник проверяет перед отправкой.", "После MVP"],
        ["Определение услуги", "По тексту обращения предлагает категорию ЛОР-услуги и передаёт выбор администратору.", "После MVP"],
        ["Контроль забытых заявок", "Находит обращения без следующего действия или с просроченным контактом.", "Можно начать правилами без ИИ"],
        ["Анализ причин отказов", "Группирует комментарии и показывает руководителю повторяющиеся причины потерь.", "После накопления данных"],
        ["Сводка руководителю", "Формирует ежедневный текстовый итог по заявкам, посещениям и проблемам.", "После MVP"],
        ["Расшифровка звонков", "После согласия переводит запись разговора в текст и создаёт черновик заметки.", "Отдельный этап"],
    ]
    add_table(doc, ["Идея", "Как работает", "Когда"], ai_ideas, widths=[1.65, 4.1, 1.05], font_size=8.4, center_cols=[2])
    add_body(doc, "Ограничение ИИ. Система не ставит диагноз, не назначает лечение, не оценивает срочность медицинского состояния без утверждённого клинического процесса и не отправляет важные сообщения без контроля сотрудника. Перед передачей данных внешней модели требуется проверить договор, место обработки, согласия и минимизацию персональных данных.")

    add_heading(doc, "15 Ограничения риски и решения", 1, page_break_before=True)
    risks = [
        ["Дубли пациентов", "Разные форматы телефона и повторные заявки.", "Нормализация номера, поиск совпадений и безопасное объединение после MVP."],
        ["Двойная запись", "Два сотрудника одновременно выбирают одно время.", "Проверка пересечения на Backend непосредственно перед сохранением."],
        ["Утечка секретов", "Ключ попадает в код или GitHub.", "Переменные окружения, проверка истории и немедленная смена скомпрометированного ключа."],
        ["Избыточный доступ", "Сотрудник видит больше данных, чем нужно.", "Ролевые правила на Backend и аудит просмотров чувствительных разделов."],
        ["Неверная доставка сообщения", "SMS или WhatsApp не отправлены.", "Статус доставки, повторная попытка и задача администратору; запись приёма сохраняется независимо."],
        ["Дублирование медицинской системы", "Два разных расписания расходятся.", "Определить систему-источник до разработки и использовать интеграцию."],
        ["Слишком ранний ИИ", "Автоматизация усиливает хаотичный процесс.", "Сначала стабилизировать статусы, данные и ответственность, затем подключать ИИ."],
        ["Потеря данных", "Ошибка пользователя или инфраструктуры.", "Архивирование, ежедневные копии и проверяемое восстановление."],
    ]
    add_table(doc, ["Риск", "Что может произойти", "Решение"], risks, widths=[1.35, 2.25, 3.2], font_size=8.2)

    add_heading(doc, "Итоговое архитектурное решение", 1)
    add_body(doc, "Первая версия CRM STARMED строится как модульный монолит: React + TypeScript на Vercel, REST API на Node.js + Express в Railway и MongoDB как отдельная управляемая база данных. GitHub хранит исходный код, но не рабочие данные пациентов.")
    add_body(doc, "Главный бизнес-процесс MVP: Заявка → Пациент → Контакт администратора → Запись → Подтверждение → Посещение → Повторная задача. Такой объём решает основную проблему клиники без перегрузки бухгалтерией, складом, полной медицинской картой и преждевременной ИИ-автоматизацией.")
    add_body(doc, "Следующий практический шаг — согласовать статусы, роли, услуги, рабочее расписание и систему-источник для календаря, затем разложить требования этого документа на задачи Frontend, Backend и тестирования.")

    # Keep the footer consistent on every section.
    for sec in doc.sections:
        if not sec.footer.paragraphs[0].text:
            add_page_field(sec.footer.paragraphs[0])

    doc.core_properties.title = "Техническое задание на CRM STARMED"
    doc.core_properties.subject = "Архитектура, страницы, данные и MVP частной ЛОР-клиники"
    doc.core_properties.author = "STARMED"
    doc.core_properties.keywords = "CRM, STARMED, ЛОР-клиника, React, Express, MongoDB, MVP"
    doc.save(OUTPUT)
    print(OUTPUT)


if __name__ == '__main__':
    build_document()
