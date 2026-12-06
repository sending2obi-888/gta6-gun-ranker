#!/usr/bin/env python3
import html as htmlmod
import json
import re

base = "/home/antigravity/.gemini/jetski/brain/c779fea535984374d3123d5db281d08e/browser_sandbox/outputs"

def clean_tags(s):
    return htmlmod.unescape(re.sub(r"<[^>]+>", "", s or "")).strip()

s16 = json.load(open(f"{base}/step_16.json"))["value"]
s18 = json.load(open(f"{base}/step_18.json"))["value"]
s24 = json.load(open(f"{base}/step_24.json"))["value"]
s34 = json.load(open(f"{base}/step_34.json"))["value"]

mark_ids = s18["markIds"]
raw_popups = (
    [s16["popupHtml"]]
    + [x["html"] if isinstance(x, dict) else x for x in s24["popups"]]
    + [x["html"] if isinstance(x, dict) else x for x in s34["popups"]]
)

print(f"=== ALL {len(mark_ids)} AMMU-NATION STORES ===")
for m, h in zip(mark_ids, raw_popups):
    desc_m = re.search(r'class="gtab-popup-desc"[^>]*>(.*?)</div>', h, re.S)
    inv_m = re.search(r"Inventory</span>\s*<b[^>]*>(.*?)</b>", h, re.S)
    desc = clean_tags(desc_m.group(1)) if desc_m else ""
    inv = clean_tags(inv_m.group(1)) if inv_m else "Standard"
    print(f"  {m['num']:>2}. {m['id']} | {m['name']} | Inv={inv} | {desc}")

print("\n=== ALL WEAPON PICKUP PINS ===")
ws_items = []
for s in [89, 91, 68, 70, 72, 74, 76, 78, 80, 83, 85, 87]:
    val = json.load(open(f"{base}/step_{s}.json"))["value"]
    ws_items.extend(val.get("items") or val.get("batch") or [])
print("Total WS items:", len(ws_items))
for i, it in enumerate(ws_items):
    nav = it.get("nav") or it.get("num")
    sp = it.get("spawn", "")
    print(f"  [{i+1:3d}] nav={nav} ({sp}) | {it.get('title')} | url={it.get('url')} | {str(it.get('desc',''))[:100]}")

print("\n=== ILLEGAL OPERATIONS WITH WEAPONS ===")
for s in [97, 99, 101]:
    val = json.load(open(f"{base}/step_{s}.json"))["value"]
    for it in (val.get("items") or val.get("batch") or []):
        print(f"  IO {it.get('id')}: {it.get('title')} | {it.get('desc')}")
