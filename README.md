# GTA 6 Gun Ranker

Minimalist dark obsidian & burnt-orange sorting and ranking app for all **175 guns** (and **208 total weapons**) in *Grand Theft Auto VI*, powered by the complete [GTABase GTA 6 Weapons Database](https://www.gtabase.com/gta-6/weapons/#sort=name&sortdir=asc).

## Features
- **Zero-Key Google Single Sign-On & Personal Google Drive Sync**:
  - Sign in with Google in one tap — **no OAuth Client IDs or API keys required**.
  - Supports browser Google Identity Services (`drive.file`), native Android OS Google Account Picker (`AccountManager` + `GoogleAuthUtil` + zero-key loopback GIS fallback), connected Google Workspace SSO, and serverless Google Apps Script (`USER_ACCESSING`).
  - Attaches **Favorites**, **Personal Notes**, **S–D Tiers**, and **Rankings** to each user's login and stores them privately inside each individual user's own Google Drive (`GTA 6 Gun Ranker/gta6_gun_ranker_user_data.json`).
- **Weapon Favorites (`★`) & Personal Notes (`📝`)**:
  - Star favorite guns from any list row, spotlight card, or detail sheet and filter/sort by `Favorites`.
  - Write, edit, search, and auto-sync personal loadout notes on any weapon.
- **Instant Multi-Stat Sorting**: Sort by `Overall`, `Favorites`, `My Rank`, `Damage`, `Accuracy`, `Range`, `Handling`, `Ammo Capacity`, `Story Mode Price`, `Locations`, `Duel ELO`, or `Name (A–Z / Z–A)`.
- **Every Location Found (1,887 Map Entries)**: Shows every GTA 6 location where each item can be found across **24 Ammu-Nation / Gun Stores** (`Standard`, `Expanded`, `Limited`, `Hunting` inventories), **174 Open-World Pickups**, **125 Unique Weapon Spawns**, and **40 Illegal Operations**, complete with neighborhood areas, spawn notes, full-text location search, and direct interactive GTABase map pin links.
- **Firearms Focus + Full 208 Toggle**: Defaults to all **175 firearms & launchers** with a 1-tap toggle to include `Melee` & `Throwable` weapons (`All 208`), plus `★ Favorites`, `📝 Notes`, `Base Only`, and `Unique Variants` filters.
- **S–D Tier Board, Custom Order & 1v1 Duel Ranker**: Assign tiers in 1 tap (`+` → `S` → `A` → `B` → `C` → `D`), reorder manually, auto-rank by custom stat weights, or duel pairs head-to-head via ELO.
- **Cross-Platform**:
  - `web_app/` + `backend/` — Zero-dependency Web App & Google SSO Drive Sync Server (`node backend/server.mjs`)
  - `google_apps_script/` — Ready-to-deploy serverless Google Apps Script Web App (`USER_ACCESSING`)
  - `flutter_app/` — Native Flutter Android app (`v1.3.0+4`) with custom `GTAGR` launcher icon, permanent signing keystore, and automatic Google Drive APK release sync (`scripts/upload-apk-to-drive.mjs`)
