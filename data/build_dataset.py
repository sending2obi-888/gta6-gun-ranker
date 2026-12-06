#!/usr/bin/env python3
import html as htmlmod
import json
import os
import re

FINAL_7 = [
  {
    "id": 7119,
    "name": "W-10",
    "url": "https://www.gtabase.com/weapons/gta-6/mac-11",
    "full_image_url": "https://www.gtabase.com/images/gta-6/weapons/wortham-w-10.jpg",
    "description": "Lightweight SMG manufactured by Wortham. Quick to draw, quicker to shoot.",
    "summary": "The Wortham W-10 is a weapon in the SMG class featured in Grand Theft Auto VI.\n\nThe design of the W-10 in GTA 6 is based on a real life Ingram MAC-11. The in-game version of the weapon is manufactured by Wortham. This weapon can be customized with various attachments and tints.",
    "details": {
      "Manufacturer": "Wortham",
      "Weapon Class": "SMG",
      "Required for 100%": "Yes",
      "Based on (Real Life)": "Ingram MAC-11",
      "Ammo Capacity": "20",
      "Acquisition Method": "Ammu-Nation",
      "Story Mode Price": "$825",
      "Modifications": "Can be modified",
      "Variant / Conversion": [
        "Bae-Luxe's W-10",
        "Chromium W-10",
        "Little Friend W-10",
        "Moneymaker W-10",
        "Roxy's W-10",
        "Tyrone's W-10"
      ],
      "Damage": "4.2",
      "Accuracy": "3.2",
      "Handling": "7.5",
      "Range": "3.5",
      "Overall": "4.6"
    }
  },
  {
    "id": 7522,
    "name": "W-14",
    "url": "https://www.gtabase.com/gta-6/weapons/w-14",
    "full_image_url": "https://www.gtabase.com/images/gta-6/weapons/wortham-w-14.jpg",
    "description": "Miniature tactical rifle produced by Wortham. Accurate and tough as nails.",
    "summary": "The Wortham W-14 is a weapon in the Tactical Rifles class featured in Grand Theft Auto VI.\n\nThe design of the W-14 in GTA 6 is based on a real life Ruger Mini-14 GB-F. The in-game version of the weapon is manufactured by Wortham. This weapon can be customized with various attachments and tints.",
    "details": {
      "Manufacturer": "Wortham",
      "Weapon Class": "Tactical Rifles",
      "Required for 100%": "Yes",
      "Based on (Real Life)": "Ruger Mini-14 GB-F",
      "Ammo Capacity": "20",
      "Acquisition Method": "Ammu-Nation",
      "Story Mode Price": "$1,400",
      "Modifications": "Can be modified",
      "Variant / Conversion": [
        "Copperheads W-14",
        "Shack Attack W-14"
      ],
      "Damage": "5.8",
      "Accuracy": "7.5",
      "Handling": "5.2",
      "Range": "7.2",
      "Overall": "6.4"
    }
  },
  {
    "id": 7132,
    "name": "W-22",
    "url": "https://www.gtabase.com/weapons/gta-6/wortham-w22",
    "full_image_url": "https://www.gtabase.com/images/gta-6/weapons/w-22.jpg",
    "description": "Small game rifle from Wortham. Perfect for hunting critters.",
    "summary": "The Wortham W-22 is a weapon in the Sniper Rifles class featured in Grand Theft Auto VI.\n\nThe design of the W-22 in GTA 6 is based on a real life Ruger 10/22. The in-game version of the weapon is manufactured by Wortham. This weapon can be customized with various attachments and tints.",
    "details": {
      "Manufacturer": "Wortham",
      "Weapon Class": "Sniper Rifles",
      "Required for 100%": "Yes",
      "Based on (Real Life)": "Ruger 10/22",
      "Ammo Capacity": "15",
      "Acquisition Method": "Ammu-Nation",
      "How To Unlock": "Sold only at Ammu-Nation stores with a Hunting inventory.",
      "Modifications": "Can be modified",
      "Variant / Conversion": [
        "Kingfishers W-22",
        "Redneck W-22"
      ],
      "Damage": "1.5",
      "Accuracy": "8.0",
      "Handling": "5.8",
      "Range": "7.0",
      "Overall": "5.6"
    }
  },
  {
    "id": 7629,
    "name": "Watcher Pro Moreland 850",
    "url": "https://www.gtabase.com/gta-6/weapons/watcher-pro-moreland-850",
    "map_link": "https://www.gtabase.com/gta-6/map/?feature=ammu-nation#ammu-nation-022",
    "full_image_url": "https://www.gtabase.com/images/gta-6/weapons/watcher-pro-moreland-850.jpg",
    "description": "Heavily modded pump-action shotgun, purchased at Tactical Outlet Guns in Belville.",
    "summary": "The Fortune & Son Watcher Pro Moreland 850 is a Unique Weapon Variant in the Shotguns class featured in Grand Theft Auto VI.",
    "details": {
      "Manufacturer": "Fortune & Son",
      "Weapon Class": "Shotguns",
      "Base Model": ["Moreland 850"],
      "Ammo Capacity": "8",
      "Acquisition Method": "Ammu-Nation",
      "How To Unlock": "Sold only at Tactical Outlet Guns",
      "Story Mode Price": "$1,470",
      "Modifications": "Cannot be modified",
      "Damage": "7.5",
      "Accuracy": "4.4",
      "Handling": "5.0",
      "Range": "2.5",
      "Overall": "4.9"
    }
  },
  {
    "id": 7508,
    "name": "WCR1",
    "url": "https://www.gtabase.com/gta-6/weapons/wcr1",
    "full_image_url": "https://www.gtabase.com/images/gta-6/weapons/wortham-wcr1-v2.jpg",
    "description": "Small, snubnose revolver manufactured by Wortham. Easy to conceal.",
    "summary": "The Wortham WCR1 is a weapon in the Handguns class featured in Grand Theft Auto VI.",
    "details": {
      "Manufacturer": "Wortham",
      "Weapon Class": "Handguns",
      "Required for 100%": "Yes",
      "Based on (Real Life)": "Smith & Wesson Model 642",
      "Ammo Capacity": "5",
      "Acquisition Method": "Ammu-Nation",
      "Story Mode Price": "$600",
      "Modifications": "Can be modified",
      "Variant / Conversion": ["Iron & Oak WCR-1"],
      "Damage": "2.2",
      "Accuracy": "3.8",
      "Handling": "9.0",
      "Range": "4.5",
      "Overall": "4.9"
    }
  },
  {
    "id": 7640,
    "name": "Woodhatch Longshot",
    "url": "https://www.gtabase.com/gta-6/weapons/woodhatch-longshot",
    "map_link": "https://www.gtabase.com/gta-6/map/?feature=ammu-nation#ammu-nation-009",
    "full_image_url": "https://www.gtabase.com/images/gta-6/weapons/woodhatch-longshot.jpg",
    "description": "Custom double-barrelled shotgun with blue highlights, purchased from Woodhatch in Capri.",
    "summary": "The Mason & Keen Woodhatch Longshot is a Unique Weapon Variant in the Shotguns class featured in Grand Theft Auto VI.",
    "details": {
      "Manufacturer": "Mason & Keen",
      "Weapon Class": "Shotguns",
      "Base Model": ["Longshot"],
      "Ammo Capacity": "2",
      "Acquisition Method": "Ammu-Nation",
      "How To Unlock": "Sold only at Woodhatch",
      "Story Mode Price": "$2,990",
      "Modifications": "Cannot be modified",
      "Damage": "8.0",
      "Accuracy": "4.4",
      "Handling": "5.0",
      "Range": "2.5",
      "Overall": "5.0"
    }
  },
  {
    "id": 7572,
    "name": "Zodiac Nipper .38",
    "url": "https://www.gtabase.com/gta-6/weapons/zodiac-nipper-38",
    "map_link": "https://www.gtabase.com/gta-6/map/?feature=unique-weapon#weapon-spawn-064",
    "full_image_url": "https://www.gtabase.com/images/gta-6/weapons/zodiac-nipper-38.jpg",
    "description": "Custom pistol with a stellar-themed design. Found in a hidden ecstasy lab in Ocean Beach.",
    "summary": "The Scorpio Zodiac Nipper .38 is a Unique Weapon Variant in the Handguns class featured in Grand Theft Auto VI.",
    "details": {
      "Manufacturer": "Scorpio",
      "Weapon Class": "Handguns",
      "Base Model": ["Nipper .38"],
      "Ammo Capacity": "8",
      "How To Unlock": "Looted during the Ocean Beach Lab Illegal Operation in Ocean City.",
      "Modifications": "Cannot be modified",
      "Damage": "2.8",
      "Accuracy": "3.5",
      "Handling": "8.8",
      "Range": "3.0",
      "Overall": "4.5"
    }
  }
]

FIREARM_CLASSES = {
    "Handguns",
    "SMG",
    "Assault Rifles",
    "Tactical Rifles",
    "Shotguns",
    "Sniper Rifles",
    "LMG",
    "Launchers",
}

STORE_AREAS = {
    "ammu-nation-005": "Southwind",
    "ammu-nation-024": "Ambrosia",
    "ammu-nation-010": "Hamlet",
    "ammu-nation-018": "Balsero",
    "ammu-nation-006": "Key Lento",
    "ammu-nation-023": "Port Gellhorn",
    "ammu-nation-007": "Watson Bay",
    "ammu-nation-011": "Hamlet",
    "ammu-nation-004": "Stockyard",
    "ammu-nation-015": "Balsero",
    "ammu-nation-014": "Little Cuba",
    "ammu-nation-016": "Crosstown",
    "ammu-nation-002": "Port Gellhorn",
    "ammu-nation-001": "Southside",
    "ammu-nation-021": "Vice Beach",
    "ammu-nation-017": "Downtown, Vice City",
    "ammu-nation-008": "Big Pine",
    "ammu-nation-025": "Kalaga Reservoir",
    "ammu-nation-022": "Belville",
    "ammu-nation-012": "Tequesta",
    "ammu-nation-013": "Salton, Vice City",
    "ammu-nation-003": "Rockridge, Vice City",
    "ammu-nation-009": "Capri",
    "ammu-nation-019": "La Perle",
}

# Known URL tail aliases on GTABase map popups -> canonical weapon name
URL_SLUG_ALIASES = {
    "service-carbine": "556 Assault Rifle",
    "girardi-es9": "ES9",
    "moreland-850": "Moreland 850",
    "grenade": "Frag Grenade",
    "grenade-launcher": "GLR40",
    "rpg-rocket-launcher": "H-AT",
    "heavy-duty-blade": "Heavy-Duty Blade (Machete)",
    "assault-rifle": "KZ-59",
    "bolt-action-sniper": "Laird 350",
    "combat-mg": "M350",
    "mustang-357-revolver": "Mustang .357",
    "nipper-38": "Nipper .38",
    "pipe-wrench": "Pipe Wrench",
    "micro-smg": "Vatra",
    "mac-11": "W-10",
    "wortham-w22": "W-22",
    "klose-k17": "K17",
}

def clean_tags(s):
    return htmlmod.unescape(re.sub(r"<[^>]+>", "", s or "")).strip()

def norm(s):
    s = (s or "").lower()
    s = s.replace("’", "'").replace("ñ", "n")
    return re.sub(r"[^a-z0-9]+", " ", s).strip()

def to_float(v):
    if v is None:
        return None
    if isinstance(v, (int, float)):
        return float(v)
    m = re.search(r"-?\d+(?:\.\d+)?", str(v))
    return float(m.group(0)) if m else None

def to_int_price(v):
    if not v:
        return None
    s = str(v).replace(",", "")
    m = re.search(r"\d+", s)
    return int(m.group(0)) if m else None

def as_str(v):
    if v is None:
        return None
    if isinstance(v, list):
        return ", ".join(str(x) for x in v if x)
    return str(v).strip() or None

def as_list(v):
    if not v:
        return []
    if isinstance(v, list):
        return [str(x).strip() for x in v if str(x).strip()]
    return [str(v).strip()]

def full_gtabase_url(u):
    if not u:
        return ""
    if u.startswith("http"):
        return u
    return "https://www.gtabase.com" + (u if u.startswith("/") else "/" + u)

def parse_map_data(weapons_by_name, weapons_by_slug):
    mbase = "/home/antigravity/.gemini/jetski/brain/c779fea535984374d3123d5db281d08e/browser_sandbox/outputs"

    # 1. All 24 Ammu-Nation / Gun Stores
    s16 = json.load(open(f"{mbase}/step_16.json"))["value"]
    s18 = json.load(open(f"{mbase}/step_18.json"))["value"]
    s24 = json.load(open(f"{mbase}/step_24.json"))["value"]
    s34 = json.load(open(f"{mbase}/step_34.json"))["value"]
    mark_ids = s18["markIds"]
    raw_popups = (
        [s16["popupHtml"]]
        + [x["html"] if isinstance(x, dict) else x for x in s24["popups"]]
        + [x["html"] if isinstance(x, dict) else x for x in s34["popups"]]
    )
    stores = []
    stores_by_id = {}
    for m, h in zip(mark_ids, raw_popups):
        desc_m = re.search(r'class="gtab-popup-desc"[^>]*>(.*?)</div>', h, re.S)
        inv_m = re.search(r"Inventory</span>\s*<b[^>]*>(.*?)</b>", h, re.S)
        img_m = re.search(r'class="gtab-popup-image"[^>]*src="([^"]+)"', h)
        inv = clean_tags(inv_m.group(1)) if inv_m else "Standard"
        desc = clean_tags(desc_m.group(1)) if desc_m else ""
        area = STORE_AREAS.get(m["id"], "Leonida")
        st = {
            "id": m["id"],
            "name": m["name"].replace("’", "'"),
            "area": area,
            "inventory": inv,
            "desc": desc,
            "mapUrl": f"https://www.gtabase.com/gta-6/map/?feature=ammu-nation#{m['id']}",
            "imageUrl": full_gtabase_url(img_m.group(1)) if img_m else "",
        }
        stores.append(st)
        stores_by_id[m["id"]] = st

    # 2. All Unique Weapons map pins (122 rows / 125 pins)
    uw_items = []
    for s in [46, 48, 50, 52, 54, 56, 58, 60]:
        uw_items.extend(json.load(open(f"{mbase}/step_{s}.json"))["value"]["batch"])
    s93 = json.load(open(f"{mbase}/step_93.json"))["value"]
    uw_items.extend(s93["finalItems"])
    s105 = json.load(open(f"{mbase}/step_105.json"))["value"]
    uw_id_by_num = {
        i + 1: (x["id"] if isinstance(x, dict) else str(x))
        for i, x in enumerate(s105["uwAllIds"])
    }
    # Replace multi-pin rows (#48 Gun Nut SMS-01 and #53 Hunter's Laird 350) with all sub-spawns
    uw_filtered = []
    for it in uw_items:
        nav_num = it.get("num")
        if not nav_num and it.get("nav"):
            m = re.match(r"(\d+)", str(it["nav"]))
            nav_num = int(m.group(1)) if m else None
        if nav_num in (48, 53):
            continue
        if not it.get("id") and nav_num in uw_id_by_num:
            it["id"] = uw_id_by_num[nav_num]
        uw_filtered.append(it)
    uw_filtered.extend(s105["multiItems"])

    # 3. All 40 Illegal Operations
    illegal_ops = []
    for s in [97, 99, 101]:
        val = json.load(open(f"{mbase}/step_{s}.json"))["value"]
        illegal_ops.extend(val.get("items") or val.get("batch") or [])

    # 4. All 65 Weapon Pickup rows (174 pins)
    s64 = json.load(open(f"{mbase}/step_64.json"))["value"]
    ws_id_by_num = {int(x["num"]): x["id"] for x in s64["wsList"]}
    raw_ws = []
    for s in [89, 91, 68, 70, 72, 74, 76, 78, 80, 83, 85, 87]:
        val = json.load(open(f"{mbase}/step_{s}.json"))["value"]
        raw_ws.extend(val.get("items") or val.get("batch") or [])

    # Deduplicate raw_ws
    seen_ws = set()
    ws_pins = []
    for it in raw_ws:
        nav_raw = str(it.get("nav") or it.get("num") or "")
        m = re.match(r"(\d+)", nav_raw)
        row_num = int(m.group(1)) if m else 0
        sp = str(it.get("spawn") or "").strip()
        title = str(it.get("title") or "").strip()
        desc = str(it.get("desc") or "").strip()
        if desc == "None":
            desc = ""
        key = (row_num, sp, title, desc)
        if key in seen_ws:
            continue
        seen_ws.add(key)
        pin_id = it.get("id") or ws_id_by_num.get(row_num) or ""
        it["row_num"] = row_num
        it["pin_id"] = pin_id
        it["clean_desc"] = desc
        ws_pins.append(it)

    return stores, stores_by_id, uw_filtered, illegal_ops, ws_pins

def match_weapon_targets(pin, weapons_by_name, weapons_by_slug):
    targets = set()
    url = pin.get("url") or ""
    if url and "feature=weapon-spawn" not in url:
        tail = url.rstrip("/").split("/")[-1].lower()
        if tail in weapons_by_slug:
            targets.add(weapons_by_slug[tail]["name"])
        elif tail in URL_SLUG_ALIASES:
            targets.add(URL_SLUG_ALIASES[tail])

    t_low = (pin.get("title") or "").lower()
    d_low = (pin.get("clean_desc") or pin.get("desc") or "").lower()
    combined = f"{t_low} || {d_low}"

    # Multi-item & special world pickups
    row_num = pin.get("row_num")
    if row_num == 2:
        targets.add("556 Assault Rifle")
    elif row_num == 3:
        targets.update(["H-AT", "Hobo"])
    elif row_num == 5:
        targets.update(["Baseball Bat", "Pipe Wrench", "Hammer"])
    elif row_num == 9:
        targets.update(["DSG", "Super400", "Laird 350"])
    elif row_num == 18:
        targets.add("Golf Club")
    elif row_num == 20:
        targets.add("GLR40")
    elif row_num == 21:
        targets.update(["H-AT", "LMG 6"])
    elif row_num == 22:
        targets.update(["H-AT", "Frag Grenade"])
    elif row_num == 40:
        targets.update(["Molotov", "Hammer"])
    elif row_num == 46:
        targets.add("Pipe Wrench")
    elif row_num == 47:
        targets.add("DW-9")
    elif row_num == 48:
        targets.add("Akulus")
    elif row_num == 49:
        targets.update(["Moreland 850", "Laird 350"])
    elif row_num == 53:
        targets.add("Hammer")
    elif row_num in (55, 56, 57):
        targets.add("Laird 350")
    elif row_num == 59:
        targets.add("Sticky Bomb")
        if "molotov" in d_low:
            targets.add("Molotov")
    elif row_num == 61:
        targets.add("W-10")
    elif row_num == 62:
        targets.add("W-22")
    elif row_num == 63:
        targets.add("WCR1")
    elif row_num == 65:
        targets.update(["Pipe Wrench", "Jerry Can"])

    if not targets:
        # Exact normalized title match
        nt = norm(pin.get("title") or "")
        for wname in weapons_by_name:
            if norm(wname) == nt:
                targets.add(wname)

    return targets

def main():
    base = "/home/antigravity/.gemini/jetski/brain/44a56cd98523f10e95e250ea8cdd354b/browser_sandbox/outputs"
    listing = []
    for s in [24, 26, 28, 30]:
        listing.extend(json.load(open(f"{base}/step_{s}.json"))["value"]["weapons"])

    detail_map = {}
    for s in [38, 42, 48, 50, 52, 54, 56, 58, 60, 62, 64, 66, 68, 70, 72, 74, 76, 78, 80, 82]:
        for it in json.load(open(f"{base}/step_{s}.json"))["value"]["items"]:
            detail_map[it["id"]] = it
    for it in FINAL_7:
        detail_map[it["id"]] = it

    base_real_life = {}
    weapons_by_name = {}
    weapons_by_slug = {}
    for w in listing:
        d_obj = detail_map.get(w["id"]) or {}
        det = d_obj.get("details") or {}
        rl = as_str(det.get("Based on (Real Life)"))
        if rl:
            base_real_life[w["name"].lower()] = rl
        weapons_by_name[w["name"]] = w
        url = w.get("url") or d_obj.get("url") or ""
        if url:
            weapons_by_slug[url.rstrip("/").split("/")[-1].lower()] = w

    stores, stores_by_id, uw_pins, illegal_ops, ws_pins = parse_map_data(weapons_by_name, weapons_by_slug)

    unique_names_desc = sorted(
        [w["name"] for w in listing if w.get("is_unique_variant") or (detail_map.get(w["id"]) or {}).get("details", {}).get("Base Model")],
        key=lambda n: len(n),
        reverse=True,
    )

    # Index Unique Weapon pins by weapon name (Unique Variants only)
    uw_by_weapon = {w["name"]: [] for w in listing}
    for pin in uw_pins:
        matched = {
            m for m in match_weapon_targets(pin, weapons_by_name, weapons_by_slug)
            if m in unique_names_desc
        }
        if not matched:
            nt = norm(pin.get("title") or "")
            for wname in unique_names_desc:
                if norm(wname) == nt or norm(wname) in nt:
                    matched.add(wname)
                    break
        for wname in matched:
            uw_by_weapon[wname].append(pin)

    # Index Weapon Pickup spawns by weapon name
    ws_by_weapon = {w["name"]: [] for w in listing}
    for pin in ws_pins:
        matched = match_weapon_targets(pin, weapons_by_name, weapons_by_slug)
        for wname in matched:
            ws_by_weapon[wname].append(pin)

    # Index Illegal Operations by Unique Variant weapon name (longest name first)
    io_by_weapon = {w["name"]: [] for w in listing}
    for op in illegal_ops:
        desc = op.get("desc") or ""
        if "Key valuables:" not in desc or "Key valuables: none" in desc:
            continue
        kv_part = desc.split("Key valuables:", 1)[1]
        norm_kv = norm(kv_part)
        for wname in unique_names_desc:
            nw = norm(wname)
            if len(nw) >= 4 and nw in norm_kv:
                io_by_weapon[wname].append(op)
        if "eris fresh dsg" in norm_kv and op not in io_by_weapon["Eris Fresh DSG"]:
            io_by_weapon["Eris Fresh DSG"].append(op)

    merged = []
    for w in listing:
        d_obj = detail_map.get(w["id"]) or {}
        det = d_obj.get("details") or {}
        wclass = as_str(det.get("Weapon Class")) or w.get("weapon_class") or "Other"
        base_models = as_list(det.get("Base Model"))
        real_life = as_str(det.get("Based on (Real Life)"))
        if not real_life and base_models:
            for bm in base_models:
                if bm.lower() in base_real_life:
                    real_life = base_real_life[bm.lower()]
                    break

        damage = to_float(det.get("Damage", w.get("damage")))
        accuracy = to_float(det.get("Accuracy"))
        range_val = to_float(det.get("Range"))
        handling = to_float(det.get("Handling"))
        overall = to_float(det.get("Overall"))
        if overall is None and damage is not None:
            vals = [x for x in [damage, accuracy, range_val, handling] if x is not None]
            overall = round(sum(vals) / len(vals), 1) if vals else None

        ammo_cap = to_float(det.get("Ammo Capacity"))
        ammo_cap_int = int(ammo_cap) if ammo_cap is not None else None
        price_str = as_str(det.get("Story Mode Price")) or w.get("price")
        price_num = to_int_price(price_str)

        acq = as_str(det.get("Acquisition Method"))
        unlock = as_str(det.get("How To Unlock"))
        mission = as_str(det.get("Available After Mission (Story Mode)"))
        game_edition = as_str(det.get("Game Edition"))
        map_link = d_obj.get("map_link") or ""

        # Build comprehensive `locations` list for this item!
        locations = []
        seen_loc_keys = set()

        def add_loc(loc_type, name, area, detail, map_url="", badge=""):
            key = (loc_type, norm(name), norm(detail)[:60])
            if key in seen_loc_keys:
                return
            seen_loc_keys.add(key)
            locations.append({
                "type": loc_type,      # "World Spawn" | "Unique Location" | "Illegal Operation" | "Exclusive Shop" | "Gun Store" | "Story Mission" | "Special"
                "name": name,
                "area": area or "",
                "detail": detail or "",
                "badge": badge or "",
                "mapUrl": map_url or "",
            })

        # A. Exclusive store check (via map_link=#ammu-nation-XXX or "Sold only at <Store>")
        exclusive_store_ids = set()
        if "#ammu-nation-" in map_link:
            sid = "ammu-nation-" + map_link.split("#ammu-nation-")[1].strip()
            if sid in stores_by_id:
                exclusive_store_ids.add(sid)

        if unlock and "sold only at" in unlock.lower():
            ulow = norm(unlock)
            if "hunting inventory" in ulow:
                for st in stores:
                    if st["inventory"].lower() == "hunting":
                        add_loc(
                            "Exclusive Shop",
                            st["name"],
                            st["area"],
                            f"Hunting Inventory Ammu-Nation distributor{f' ({price_str})' if price_str else ''}.",
                            st["mapUrl"],
                            price_str or "Hunting Shop",
                        )
            else:
                for st in stores:
                    if norm(st["name"]) in ulow or norm(st["name"].split("-")[0]) in ulow:
                        exclusive_store_ids.add(st["id"])

        for sid in exclusive_store_ids:
            st = stores_by_id[sid]
            add_loc(
                "Exclusive Shop",
                st["name"],
                st["area"],
                unlock or f"Exclusive weapon sold at {st['name']} in {st['area']}.",
                st["mapUrl"],
                price_str or "Shop Exclusive",
            )

        # B. Illegal Operation loot locations
        for op in io_by_weapon.get(w["name"], []):
            kv = op.get("kv") or {}
            gang = kv.get("Gang")
            sec = kv.get("Security")
            meta_bits = [b for b in [f"Gang: {gang}" if gang else None, f"Security: {sec}" if sec else None] if b]
            op_id = op.get("id") or ""
            op_url = f"https://www.gtabase.com/gta-6/map/?feature=gang-operation#{op_id}" if op_id else ""
            add_loc(
                "Illegal Operation",
                op.get("title") or "Illegal Operation",
                gang or "Leonida",
                " • ".join(meta_bits + ([op.get("desc")] if op.get("desc") else [])),
                op_url,
                "Robbery Loot",
            )

        # C. Unique Weapon map pins (world / building / stash / rooftop / shipwreck locations)
        for pin in uw_by_weapon.get(w["name"], []):
            pdesc = (pin.get("desc") or "").strip()
            # Skip redundant "Unique Weapon purchasable from this AMMU-NATION" if we already added Exclusive Shop
            if exclusive_store_ids and "ammu-nation" in pdesc.lower() and len(pdesc) < 70:
                continue
            sp_lbl = pin.get("spawn") or ""
            pid = pin.get("id") or ""
            purl = f"https://www.gtabase.com/gta-6/map/?feature=unique-weapon#{pid}" if pid else map_link
            title_lbl = pin.get("title") or w["name"]
            if sp_lbl:
                title_lbl = f"{title_lbl} ({sp_lbl})"
            add_loc(
                "Unique Location",
                title_lbl,
                "",
                pdesc or unlock or w.get("description") or "",
                purl,
                sp_lbl or "Map Pin",
            )

        # D. Open-World Weapon Pickup spawns (174 pins across Leonida!)
        w_spawns = ws_by_weapon.get(w["name"], [])
        for idx, pin in enumerate(w_spawns, 1):
            sp_lbl = pin.get("spawn") or (f"Spawn {idx}/{len(w_spawns)}" if len(w_spawns) > 1 else "Free Pickup")
            pid = pin.get("pin_id") or ""
            purl = f"https://www.gtabase.com/gta-6/map/?feature=weapon-spawn#{pid}" if pid else "https://www.gtabase.com/gta-6/map/?feature=weapon-spawn"
            ptitle = pin.get("title") or w["name"]
            pdesc = pin.get("clean_desc") or "Open-world weapon pickup on the GTA 6 map."
            add_loc(
                "World Spawn",
                ptitle,
                "",
                pdesc,
                purl,
                sp_lbl,
            )

        # E. Story Mission / Unlock note if not yet covered or adds mission context
        if mission:
            add_loc(
                "Story Mission",
                f"Mission: {mission}",
                "Story Mode",
                unlock or f"Unlocked during or after Story Mode mission {mission}.",
                map_link,
                "Mission",
            )
        elif unlock and not locations:
            add_loc(
                "Unique Location",
                w["name"],
                "Leonida",
                unlock,
                map_link,
                "Unlock",
            )

        # F. Standard Ammu-Nation Gun Stores (for base / catalog items sold across all 24 Ammu-Nation stores)
        is_hunting_only = bool(unlock and "hunting inventory" in unlock.lower())
        all_ammu_stores = bool(acq and "ammu-nation" in acq.lower() and not exclusive_store_ids and not is_hunting_only)

        # G. Remaining special / default items
        if not locations and not all_ammu_stores:
            if w["name"] == "Unarmed (Fist)":
                add_loc("Special", "Always Equipped", "Player Default", "Available at all times in your weapon wheel.", "", "Default")
            elif "raul" in w["name"].lower() and "yacht" in (d_obj.get("description") or "").lower():
                add_loc("Story Mission", "La Mano De La Suerte (Raul's Yacht)", "Ocean / Story Mode", d_obj.get("description") or "Taken from Raul's personal armory aboard his yacht.", "", "Yacht Armory")
            elif game_edition:
                add_loc("Special", f"{game_edition} Bonus", "Special / Ultimate Edition", unlock or d_obj.get("description") or f"Included with {game_edition}.", "", game_edition)
            else:
                desc_txt = d_obj.get("description") or ""
                add_loc(
                    "World Spawn",
                    "Leonida World / NPC & Store Loot",
                    "Leonida",
                    unlock or (desc_txt if ("found" in desc_txt.lower() or "stolen" in desc_txt.lower() or "taken" in desc_txt.lower() or "recovered" in desc_txt.lower() or "discovered" in desc_txt.lower()) else "Found in the open world, looted from enemies/containers, or stocked by local gun & tackle suppliers across Leonida."),
                    "https://www.gtabase.com/gta-6/map/?feature=weapon-spawn",
                    "World / Loot",
                )

        world_count = sum(1 for l in locations if l["type"] in ("World Spawn", "Unique Location", "Illegal Operation", "Story Mission", "Special"))
        excl_shop_count = sum(1 for l in locations if l["type"] == "Exclusive Shop")
        shop_count = excl_shop_count + (len(stores) if all_ammu_stores else 0)
        total_loc_count = len(locations) + (len(stores) if all_ammu_stores else 0)

        if shop_count == 1 and world_count == 0:
            loc_summary = f"{locations[0]['name']} ({locations[0]['area']})" if locations[0]["area"] else locations[0]["name"]
        elif world_count > 0 and shop_count > 0:
            loc_summary = f"{world_count} {'Spawn' if world_count == 1 else 'Spawns'} + {shop_count} {'Shop' if shop_count == 1 else 'Shops'}"
        elif shop_count > 0:
            loc_summary = f"All {shop_count} Gun Shops"
        elif world_count == 1:
            loc_summary = f"1 Location • {locations[0]['area'] or locations[0]['name']}"
        else:
            loc_summary = f"{total_loc_count} Locations"

        item = {
            "id": w["id"],
            "slug": w.get("slug") or str(w["id"]),
            "name": w["name"],
            "weaponClass": wclass,
            "isFirearm": wclass in FIREARM_CLASSES,
            "weaponType": w.get("weapon_type") or ("Unique Variant" if base_models else "Base Weapon"),
            "isUniqueVariant": bool(w.get("is_unique_variant") or base_models),
            "isMissable": bool(w.get("is_missable") or det.get("Missable") == "Yes"),
            "manufacturer": as_str(det.get("Manufacturer")) or w.get("manufacturer"),
            "realLife": real_life,
            "baseModel": base_models[0] if base_models else None,
            "variants": as_list(det.get("Variant / Conversion")),
            "price": price_str,
            "priceValue": price_num,
            "ammoCapacity": ammo_cap_int,
            "extendedAmmo": as_str(det.get("Extended Ammo")),
            "damage": damage,
            "accuracy": accuracy,
            "range": range_val,
            "handling": handling,
            "overall": overall,
            "modifications": as_str(det.get("Modifications")),
            "acquisition": acq,
            "unlock": unlock,
            "missionUnlock": mission,
            "notableOwners": as_list(det.get("Notable Owners")),
            "requiredFor100": det.get("Required for 100%") == "Yes",
            "description": d_obj.get("description") or "",
            "summary": d_obj.get("summary") or "",
            "thumbnailUrl": w.get("thumbnail_url") or d_obj.get("full_image_url") or "",
            "imageUrl": d_obj.get("full_image_url") or w.get("thumbnail_url") or "",
            "url": w.get("url") or d_obj.get("url") or "",
            "locationCount": total_loc_count,
            "worldSpawnCount": world_count,
            "shopCount": shop_count,
            "locationSummary": loc_summary,
            "allAmmuStores": all_ammu_stores,
            "locations": locations,
        }
        merged.append(item)

    merged.sort(key=lambda x: x["name"].lower())
    out_dir = "/home/antigravity/gta6-gun-ranker/data"
    os.makedirs(out_dir, exist_ok=True)
    bundle = {"stores": stores, "weapons": merged}
    out_path = os.path.join(out_dir, "gta6_weapons.json")
    with open(out_path, "w") as fp:
        json.dump(bundle, fp, indent=2)

    total_loc_entries = sum(m["locationCount"] for m in merged)
    print(f"Saved {len(merged)} weapons + {len(stores)} stores ({total_loc_entries} total weapon-locations) to {out_path} ({os.path.getsize(out_path)} bytes)")

if __name__ == "__main__":
    main()
