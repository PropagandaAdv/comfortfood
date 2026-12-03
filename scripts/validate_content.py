#!/usr/bin/env python3
"""Valida content/posts/*.json rispetto alle regole editoriali di comfortfood.

Uso:  python3 scripts/validate_content.py
Esce con codice 1 se trova errori.
"""
import json
import re
import sys
from collections import Counter
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
POSTS = sorted((ROOT / "content" / "posts").glob("*.json"))

BRANDS = [
    "nutella", "philadelphia", "barilla", "bauli", "balocco", "motta", "alemagna",
    "galbusera", "saiwa", "pavesini", "pavesi", "kinder", "ferrero", "lindt", "mulino bianco",
    "de cecco", "rio mare", "bimby", "maldon", "galbani", "parmareggio", "buitoni",
    "findus", "knorr", "star ", "campari", "martini", "baileys", "pan di stelle", "oreo",
    "ikea", "heinz", "calvé", "calve", "hellmann", "sperlari", "loacker", "nestlé", "nestle",
]
SLIDE_TYPES = ["cover", "scheda", "ingredienti", "passaggio", "passaggio", "passaggio",
               "passaggio", "trucco", "cta"]
CTA = ("Salvala per quando ti serve 🔖 · Mandala a chi cucina con te · "
       "Segui @comfortfood per altre ricette di casa")
CATEGORIES = {"dolce", "antipasto", "primo", "secondo", "riciclo avanzi", "idea regalo"}
REQUIRED = ["date", "title", "category", "times", "servings", "difficulty", "slides",
            "caption_ig", "caption_tiktok", "hashtags", "cover_image_prompt"]

errors, warnings = [], []


def err(f, msg):
    errors.append(f"{f}: {msg}")


def words(s):
    return len(re.findall(r"\S+", s))


posts = []
for p in POSTS:
    d = json.loads(p.read_text(encoding="utf-8"))
    posts.append((p, d))
    f = p.name
    for k in REQUIRED:
        if k not in d:
            err(f, f"campo mancante: {k}")
    if d.get("category") not in CATEGORIES:
        err(f, f"categoria non valida: {d.get('category')}")
    sl = d["slides"]
    if [s["type"] for s in sl] != SLIDE_TYPES:
        err(f, "struttura slide diversa da 9 slide fisse")
        continue
    # --- copertina
    cover = sl[0]
    if words(cover["hook"]) > 8:
        err(f, f"hook > 8 parole ({words(cover['hook'])})")
    # --- CTA
    if sl[8]["text"] != CTA:
        err(f, "CTA diversa da quella fissa")
    # --- tempi
    steps = [it for s in sl[3:7] for it in s["items"]]
    t = d["times"]
    sums = Counter()
    for it in steps:
        sums[it["kind"]] += it["minutes"]
        if it["minutes"] <= 0:
            err(f, f"passo {it['n']} senza tempo")
    if (sums["prep"], sums["cook"], sums["rest"]) != (t["prep"], t["cook"], t["rest"]):
        err(f, f"tempi scheda {t} != somma passaggi {dict(sums)}")
    if t["prep"] + t["cook"] + t["rest"] != t["total"]:
        err(f, "total != prep+cook+rest")
    nums = [it["n"] for it in steps]
    if nums != list(range(1, len(steps) + 1)):
        err(f, f"numerazione passi non continua: {nums}")
    # --- 1-2 passaggi per slide, max 25 parole
    for i, s in enumerate(sl[3:7], start=4):
        n = len(s["items"])
        if n not in (1, 2):
            err(f, f"slide {i}: {n} passaggi (ammessi 1-2)")
        w = sum(words(it["text"]) for it in s["items"])
        if w > 25:
            err(f, f"slide {i}: {w} parole (max 25)")
    # --- ingredienti
    steps_text = " ".join(it["text"] for it in steps).lower()
    ing_text = " ".join(f"{i['qty']} {i['name']}" for i in sl[2]["items"]).lower()
    ing_nums = set(re.findall(r"(\d+(?:[.,]\d+)?)\s?(g|ml)\b", ing_text))
    for i in sl[2]["items"]:
        q = i["qty"].strip()
        if q.lower() == "q.b.":
            if not re.search(r"\b(sale|pepe)\b", i["name"].lower()):
                err(f, f"q.b. ammesso solo per sale/pepe: {i['name']}")
        elif not re.match(r"^\d+([.,]\d+)?( ?(g|ml|kg|l))?( \([^)]*\))?$", q):
            err(f, f"quantità non precisa: '{q}' ({i['name']})")
        kw = i.get("kw")
        if kw and not any(k.lower() in steps_text for k in kw if k):
            err(f, f"ingrediente non citato nei passaggi: {i['name']}")
    qty_ok = {x.lower() for x in d.get("step_quantity_exceptions", [])}
    for m in re.finditer(r"(\d+(?:[.,]\d+)?)\s?(g|ml)\b", steps_text):
        if m.groups() not in ing_nums and m.group(0) not in qty_ok:
            err(f, f"quantità nel passaggio non presente negli ingredienti: {m.group(0)}")
    # --- forno
    for it in steps:
        low = it["text"].lower().replace("carta forno", "carta-da-cucina")
        if re.search(r"\b(forno|infornate|infornare)\b", low):
            if not (re.search(r"statico|ventilato", low) and "°c" in low):
                if "già caldo" not in low:
                    err(f, f"passo {it['n']}: forno senza statico/ventilato + °C")
    # --- niente marchi
    blob = json.dumps(d, ensure_ascii=False).lower()
    for b in BRANDS:
        if b in blob:
            err(f, f"possibile marchio: {b.strip()}")
    # --- niente uova crude
    if re.search(r"uov\w+ crud|crema.*uov\w+ crud|tuorl\w+ crud", blob):
        err(f, "uova crude")
    # --- prompt immagine
    pr = d["cover_image_prompt"]
    for h in ("#566B3A", "#F2E6CE", "#E8A838", "#384725"):
        if h not in pr:
            err(f, f"HEX {h} mancante nel cover_image_prompt")
    # --- hashtag
    if not (5 <= len(d["hashtags"]) <= 8) or any(not h.startswith("#") for h in d["hashtags"]):
        err(f, "hashtag: servono 5-8 voci che iniziano con #")
    # --- date
    dd = date.fromisoformat(d["date"])
    if not (date(2026, 12, 4) <= dd <= date(2026, 12, 31)):
        err(f, "data fuori dal 4-31 dicembre 2026")

# --- regole di calendario
dates = [d["date"] for _, d in posts]
if len(set(dates)) != len(dates):
    errors.append("calendario: date duplicate")
ordered = sorted(posts, key=lambda x: x[1]["date"])
for (_, a), (_, b) in zip(ordered, ordered[1:]):
    if a["category"] == b["category"] == "dolce":
        errors.append(f"calendario: due dolci di fila ({a['date']}, {b['date']})")
bases = Counter(d.get("base") for _, d in posts if d.get("base"))
for b, n in bases.items():
    if n > 2:
        errors.append(f"calendario: base '{b}' usata {n} volte (max 2)")

print(f"{len(posts)} post validati")
for w in warnings:
    print("WARN", w)
if errors:
    print(f"\n{len(errors)} ERRORI:")
    for e in errors:
        print(" -", e)
    sys.exit(1)
print("OK: nessun errore")
