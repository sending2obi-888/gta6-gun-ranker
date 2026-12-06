#!/usr/bin/env python3
"""Bundles web_app into a single self-contained HTML file for Google Apps Script & standalone preview."""
import json
import pathlib
import re

ROOT = pathlib.Path("/home/antigravity/gta6-gun-ranker")
ARTIFACT_HTML = pathlib.Path(
    "/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/34fba466-16de-4ffa-9d9f-9a38488e5842/gta6-gun-ranker.html"
)
GAS_INDEX = ROOT / "google_apps_script" / "Index.html"

prev_html = ARTIFACT_HTML.read_text(encoding="utf-8")
icon_match = re.search(r'(data:image/webp;base64,[A-Za-z0-9+/=]+)', prev_html)
icon_data_uri = icon_match.group(1) if icon_match else "./icon-192.png"

dataset = json.loads((ROOT / "data" / "gta6_weapons.json").read_text(encoding="utf-8"))
stores_json = json.dumps(dataset.get("stores", []), separators=(",", ":"))
weapons_json = json.dumps(dataset.get("weapons", []), separators=(",", ":"))

css = (ROOT / "web_app" / "styles.css").read_text(encoding="utf-8")
app_js = (ROOT / "web_app" / "app.js").read_text(encoding="utf-8")
index_html = (ROOT / "web_app" / "index.html").read_text(encoding="utf-8")

bundled = index_html
bundled = bundled.replace('./favicon.png', icon_data_uri)
bundled = bundled.replace('./icon-192.png', icon_data_uri)
bundled = re.sub(r'\s*<link rel="manifest" href="\./manifest\.json" />\s*', '\n', bundled)
bundled = bundled.replace(
    '<link rel="stylesheet" href="./styles.css" />',
    f"<style>\n{css}\n</style>",
)
bundled = bundled.replace(
    '<script src="./weapons-data.js"></script>\n  <script src="./app.js"></script>',
    f"<script>\nwindow.GTA6_STORES={stores_json};\nwindow.GTA6_WEAPONS={weapons_json};\n</script>\n<script>\n{app_js}\n</script>",
)

GAS_INDEX.write_text(bundled, encoding="utf-8")
ARTIFACT_HTML.write_text(bundled, encoding="utf-8")
print(f"Wrote {GAS_INDEX} ({GAS_INDEX.stat().st_size} bytes) and {ARTIFACT_HTML} ({ARTIFACT_HTML.stat().st_size} bytes)")
