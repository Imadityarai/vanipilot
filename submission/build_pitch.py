"""Build the text-selectable pitch deck and fictitious PDF attachments."""

import os
from pathlib import Path
from xml.sax.saxutils import escape

from reportlab.lib.colors import HexColor
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas
from reportlab.platypus import Paragraph


ROOT = Path(__file__).resolve().parents[1]
WIDTH, HEIGHT = 960, 540
INK = "#131B32"
MUTED = "#475776"
BLUE = "#3159ED"
LINE = "#DCE4F4"
PALE = "#F4F7FF"
WHITE = "#FFFFFF"
UNFPA = "https://india.unfpa.org/en/publications/caring-our-elders-institutional-responses-india-ageing-report-2023"
SPEECH = "https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API/Using_the_Web_Speech_API"
ANDROID = "https://developer.android.com/reference/android/accessibilityservice/AccessibilityService"

fonts = Path(os.environ.get("WINDIR", "/")) / "Fonts"
REGULAR, BOLD = "Helvetica", "Helvetica-Bold"
if (fonts / "arial.ttf").exists() and (fonts / "arialbd.ttf").exists():
    pdfmetrics.registerFont(TTFont("DeckRegular", str(fonts / "arial.ttf")))
    pdfmetrics.registerFont(TTFont("DeckBold", str(fonts / "arialbd.ttf")))
    REGULAR, BOLD = "DeckRegular", "DeckBold"


def color(value):
    return HexColor(value)


def panel(canvas, x, y, width, height, fill=WHITE, outline=None, radius=18):
    canvas.setFillColor(color(fill))
    if outline:
        canvas.setStrokeColor(color(outline))
    canvas.roundRect(x, HEIGHT - y - height, width, height, radius, fill=1, stroke=bool(outline))


def label(canvas, value, x, y, size=15, fill=INK, bold=False):
    canvas.setFillColor(color(fill))
    canvas.setFont(BOLD if bold else REGULAR, size)
    canvas.drawString(x, HEIGHT - y - size, value)


def paragraph(canvas, value, x, y, width, size=18, fill=MUTED, leading=None):
    style = ParagraphStyle("deck", fontName=REGULAR, fontSize=size, leading=leading or size * 1.31,
                           textColor=color(fill), alignment=TA_LEFT)
    node = Paragraph(escape(value), style)
    _, height = node.wrap(width, HEIGHT)
    if y + height > HEIGHT - 25:
        raise ValueError(f"Text exceeds the page at {y}: {value}")
    node.drawOn(canvas, x, HEIGHT - y - height)
    return y + height


def link(canvas, value, url, x, y):
    label(canvas, value, x, y, 12, BLUE, True)
    width = pdfmetrics.stringWidth(value, BOLD, 12)
    canvas.linkURL(url, (x, HEIGHT - y - 16, x + width, HEIGHT - y), relative=0)


def background(canvas, section):
    canvas.setFillColor(color(PALE))
    canvas.rect(0, 0, WIDTH, HEIGHT, fill=1, stroke=0)
    label(canvas, "VaniPilot", 46, 25, 18, BLUE, True)
    label(canvas, section, 166, 28, 13, MUTED)
    canvas.setStrokeColor(color(LINE))
    canvas.line(46, 48, 914, 48)
    label(canvas, "Wispr Flow x Scaler Hackathon  /  Everyday access for all", 46, 502, 12, MUTED)


def card(canvas, title, body, x, y, width, height):
    panel(canvas, x, y, width, height, WHITE, LINE)
    label(canvas, title, x + 18, y + 13, 19, INK, True)
    end = paragraph(canvas, body, x + 18, y + 42, width - 36, 17)
    if end > y + height - 8:
        raise ValueError(f"Text exceeds card for {title}")


def build_deck():
    path = ROOT / "output" / "pdf" / "VaniPilot-Round-2-Pitch.pdf"
    path.parent.mkdir(parents=True, exist_ok=True)
    canvas = Canvas(str(path), pagesize=(WIDTH, HEIGHT), pageCompression=1)
    canvas.setTitle("VaniPilot | Round 2 Pitch")
    canvas.setAuthor("Team VaniPilot")

    background(canvas, "Round 2 prototype")
    label(canvas, "VaniPilot", 45, 119, 79, INK, True)
    label(canvas, "Your phone, by voice.", 47, 225, 40, BLUE, True)
    paragraph(canvas, "A voice-first interface for everyday Android tasks in India.", 48, 290, 420, 23)
    paragraph(canvas, "The working demo uses sample data in a browser simulator.", 48, 391, 400, 16)
    panel(canvas, 529, 116, 384, 292, "#E4ECFF", LINE, 26)
    label(canvas, "The demo", 553, 143, 16, BLUE, True)
    paragraph(canvas, '"PhonePe mein 199 rupaye ka auto-pay band kar do."', 553, 180, 324, 25, INK)
    panel(canvas, 552, 278, 338, 92, WHITE)
    label(canvas, "Review this AutoPay", 571, 290, 16, MUTED)
    label(canvas, "JioCinema  /  INR 199 monthly", 571, 319, 19, INK, True)
    canvas.showPage()

    background(canvas, "Problem and solution")
    label(canvas, "A spoken command replaces a menu hunt", 46, 87, 36, INK, True)
    paragraph(canvas, "When an older adult wants to stop an unwanted recurring charge, small buttons and nested English menus can make it hard to find the right subscription. Handing over an unlocked phone can expose private information.", 46, 148, 832, 21)
    card(canvas, "Speak the task", "The user names the amount or subscription in Hindi, Hinglish or English.", 46, 260, 278, 153)
    card(canvas, "Review the match", "The simulator finds the sample mandate and reads back the provider and amount.", 341, 260, 278, 153)
    card(canvas, "Complete the action", "Approval and a separate demo keypad step are required before the sample mandate changes to Revoked.", 636, 260, 278, 153)
    paragraph(canvas, "If two charges match, VaniPilot asks which one. Saying Ruko stops the pending task.", 47, 445, 855, 18, INK)
    canvas.showPage()

    background(canvas, "Who it is for")
    label(canvas, "Older adults who rely on family for app tasks", 46, 87, 35, INK, True)
    panel(canvas, 46, 161, 345, 258, "#E4ECFF", LINE)
    label(canvas, "149 million", 67, 190, 50, BLUE, True)
    paragraph(canvas, "People aged 60 and above in India in 2022, about 10.5% of the population.", 68, 270, 290, 21, INK)
    link(canvas, "Source: India Ageing Report 2023", UNFPA, 68, 371)
    label(canvas, "Initial users", 426, 167, 23, INK, True)
    paragraph(canvas, "Hindi- and Hinglish-speaking smartphone users aged 55 and above who already send voice notes and sometimes ask family for help with bills or subscriptions.", 427, 209, 475, 21)
    label(canvas, "Pilot size", 426, 328, 23, INK, True)
    paragraph(canvas, "Start with 50 households. Aim for 500 households over 90 days if people can complete tasks independently.", 427, 367, 475, 20)
    paragraph(canvas, "The national figure describes the audience. Pilot adoption remains to be measured.", 47, 445, 854, 17)
    canvas.showPage()

    background(canvas, "Dependencies and fallback")
    label(canvas, "Browser speech and an optional model", 46, 87, 35, INK, True)
    card(canvas, "Speech recognition", "The browser transcribes the mic. Support and connectivity vary by device. Wispr Flow dictation and example transcripts feed the same engine.", 46, 153, 420, 136)
    card(canvas, "Spoken replies", "Browser speech synthesis reads replies at 0.85x when a voice is available. Text and Hindi/Hinglish captions stay visible.", 494, 153, 420, 136)
    card(canvas, "Task engine", "A local or hosted model can answer questions and propose actions. The key-free simulator keeps commands and approval checks available offline.", 46, 305, 420, 133)
    card(canvas, "Android pilot boundary", "Real actions depend on supported app integrations and Android permissions. Stop on unfamiliar screens and keep app authentication manual.", 494, 305, 420, 133)
    link(canvas, "Web Speech API", SPEECH, 46, 457)
    link(canvas, "Android AccessibilityService", ANDROID, 174, 457)
    canvas.showPage()

    background(canvas, "Launch plan")
    label(canvas, "Pilot one task, then expand by evidence", 46, 87, 37, INK, True)
    card(canvas, "Recruit", "Run assisted onboarding through senior groups, resident associations and family referrals. Recruit 50 households to try AutoPay cancellation.", 46, 155, 278, 172)
    card(canvas, "Measure", "Aim for 85% unassisted completion, a typical finish time under 60 seconds and zero unauthorized changes.", 341, 155, 278, 172)
    card(canvas, "Expand", "Work toward 500 households over 90 days. Add regional speech coverage and supported integrations after testing each flow.", 636, 155, 278, 172)
    panel(canvas, 46, 350, 868, 94, "#E4ECFF", LINE)
    label(canvas, "What we will learn first", 65, 365, 19, INK, True)
    paragraph(canvas, "Can someone find and stop the right recurring charge on their own after one guided try?", 65, 399, 824, 20, INK)
    canvas.showPage()

    canvas.save()
    return path


def build_samples():
    folder = ROOT / "public" / "samples"
    folder.mkdir(parents=True, exist_ok=True)
    for kind, title in (("aadhaar", "Aadhaar PDF fixture"), ("pan", "PAN PDF fixture")):
        canvas = Canvas(str(folder / f"{kind}-sample.pdf"), pagesize=(WIDTH, HEIGHT), pageCompression=1)
        canvas.setTitle(f"VaniPilot | {title}")
        background(canvas, "Sample attachment")
        label(canvas, title, 46, 129, 43, INK, True)
        label(canvas, "FICTITIOUS SAMPLE FOR THE VANIPILOT SIMULATOR", 47, 212, 20, BLUE, True)
        paragraph(canvas, "This attachment demonstrates a file preview and transfer between two simulated app screens. It contains no identity number, personal data or official markings.", 48, 277, 712, 22, INK)
        canvas.showPage()
        canvas.save()


if __name__ == "__main__":
    print(build_deck())
    build_samples()
