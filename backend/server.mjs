#!/usr/bin/env node
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WEB_APP_DIR = path.resolve(__dirname, '../web_app');

const PRIMARY_PORT = Number(process.env.PORT || 8080);
const MIRROR_PORT = Number(process.env.MIRROR_PORT || 8090);

const EMBEDDED_GOOGLE_WEB_CLIENT_ID =
  process.env.GOOGLE_WEB_CLIENT_ID ||
  '950017495663-me7m8thd9sf9mssvcaga1ceqbacf7r0o.apps.googleusercontent.com';

const DRIVE_ROOT_FOLDER = 'GTA 6 Gun Ranker';
const DRIVE_USER_FILE = 'gta6_gun_ranker_user_data.json';
const SESSION_CACHE_FILE = path.join(os.tmpdir(), 'gta6_gun_ranker_sso_session.json');

const MIME_MAP = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
};

let cachedWorkspaceAccount = null;
let cachedWorkspaceFolderId = '';
let cachedWorkspaceDataFileId = '';

function parseJsonSafe(raw, fallback = null) {
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function readLocalSessionState() {
  try {
    if (!fs.existsSync(SESSION_CACHE_FILE)) return { signedIn: false };
    return parseJsonSafe(fs.readFileSync(SESSION_CACHE_FILE, 'utf8'), { signedIn: false }) || {
      signedIn: false,
    };
  } catch {
    return { signedIn: false };
  }
}

function writeLocalSessionState(stateObj) {
  try {
    fs.writeFileSync(SESSION_CACHE_FILE, JSON.stringify(stateObj, null, 2), 'utf8');
  } catch {}
}

function setCorsHeaders(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
}

function sendJson(res, status, payload) {
  setCorsHeaders(res);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(JSON.stringify(payload));
}

function extractBearer(req) {
  const raw = String(req.headers.authorization || '').trim();
  return raw.toLowerCase().startsWith('bearer ') ? raw.slice(7).trim() : '';
}

function readJsonBody(req, maxBytes = 8 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error('Payload too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const str = Buffer.concat(chunks).toString('utf8');
        resolve(str.trim() ? JSON.parse(str) : {});
      } catch {
        reject(new Error('Invalid JSON payload'));
      }
    });
    req.on('error', reject);
  });
}

function defaultEmptyUserData(user = null) {
  return {
    schemaVersion: 1,
    app: 'GTA 6 Gun Ranker',
    updatedAt: new Date().toISOString(),
    account: user
      ? { email: user.email || '', displayName: user.displayName || user.email || '' }
      : { email: '', displayName: '' },
    favorites: {},
    notes: {},
    tiers: {},
    customOrder: [],
    elo: {},
    duelCount: 0,
    weights: { damage: 35, accuracy: 25, range: 20, handling: 20 },
  };
}

export function mergeUserDataConflictFree(baseData = {}, incomingData = {}, user = null) {
  const base = { ...defaultEmptyUserData(user), ...(baseData || {}) };
  const inc = incomingData || {};

  // Per-item timestamped merge for favorites
  const mergedFavorites = {};
  const allFavIds = new Set([
    ...Object.keys(base.favorites || {}),
    ...Object.keys(inc.favorites || {}),
  ]);
  for (const id of allFavIds) {
    const a = base.favorites?.[id];
    const b = inc.favorites?.[id];
    if (a && !b) mergedFavorites[id] = a;
    else if (!a && b) mergedFavorites[id] = b;
    else if (a && b) {
      mergedFavorites[id] =
        String(b.updatedAt || '') >= String(a.updatedAt || '') ? b : a;
    }
  }

  // Per-item timestamped merge for notes
  const mergedNotes = {};
  const allNoteIds = new Set([
    ...Object.keys(base.notes || {}),
    ...Object.keys(inc.notes || {}),
  ]);
  for (const id of allNoteIds) {
    const a = base.notes?.[id];
    const b = inc.notes?.[id];
    if (a && !b) mergedNotes[id] = a;
    else if (!a && b) mergedNotes[id] = b;
    else if (a && b) {
      mergedNotes[id] =
        String(b.updatedAt || '') >= String(a.updatedAt || '') ? b : a;
    }
  }

  const incomingNewer = String(inc.updatedAt || '') >= String(base.updatedAt || '');
  const pickNewer = (incVal, baseVal) => (incomingNewer && incVal !== undefined ? incVal : baseVal);

  return {
    schemaVersion: 1,
    app: 'GTA 6 Gun Ranker',
    updatedAt: new Date().toISOString(),
    account: user
      ? { email: user.email || '', displayName: user.displayName || user.email || '' }
      : inc.account?.email
        ? inc.account
        : base.account || { email: '', displayName: '' },
    favorites: mergedFavorites,
    notes: mergedNotes,
    tiers: pickNewer(inc.tiers, base.tiers) || {},
    customOrder:
      Array.isArray(inc.customOrder) && inc.customOrder.length > 0 && incomingNewer
        ? inc.customOrder
        : Array.isArray(base.customOrder) && base.customOrder.length > 0
          ? base.customOrder
          : inc.customOrder || [],
    elo: pickNewer(inc.elo, base.elo) || {},
    duelCount: Math.max(Number(base.duelCount || 0), Number(inc.duelCount || 0)),
    weights: pickNewer(inc.weights, base.weights) || {
      damage: 35,
      accuracy: 25,
      range: 20,
      handling: 20,
    },
  };
}

// ============================================================================
// Direct Google OAuth Bearer Token -> Individual User's Google Drive v3
// ============================================================================
async function fetchGoogleUserFromBearer(token) {
  const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error(`Google userinfo HTTP ${res.status}`);
  const u = await res.json();
  return {
    email: u.email || 'Google User',
    displayName: u.name || u.email || 'Google User',
    photoUrl: u.picture || '',
  };
}

async function driveFindBearer(token, { name, mimeType = '', parentId = '' }) {
  const parts = [`name = '${name.replace(/'/g, "\\'")}'`, 'trashed = false'];
  if (mimeType) parts.push(`mimeType = '${mimeType}'`);
  if (parentId) parts.push(`'${parentId}' in parents`);
  const q = encodeURIComponent(parts.join(' and '));
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${q}&orderBy=modifiedTime%20desc&spaces=drive&fields=files(id,name,webViewLink,modifiedTime)&pageSize=5`,
    { headers: { Authorization: `Bearer ${token}` } }
  );
  if (!res.ok) throw new Error(`Drive search HTTP ${res.status}`);
  const d = await res.json();
  return d?.files?.[0] || null;
}

async function driveEnsureFolderBearer(token, name) {
  const existing = await driveFindBearer(token, {
    name,
    mimeType: 'application/vnd.google-apps.folder',
  });
  if (existing?.id) return existing.id;
  const res = await fetch('https://www.googleapis.com/drive/v3/files?fields=id', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, mimeType: 'application/vnd.google-apps.folder' }),
  });
  if (!res.ok) throw new Error(`Drive create folder HTTP ${res.status}`);
  const created = await res.json();
  return created.id;
}

async function readUserDataFromBearerDrive(token, user) {
  const folderId = await driveEnsureFolderBearer(token, DRIVE_ROOT_FOLDER);
  const existing = await driveFindBearer(token, {
    name: DRIVE_USER_FILE,
    parentId: folderId,
  });
  if (!existing?.id) {
    const initial = defaultEmptyUserData(user);
    const saved = await writeUserDataToBearerDrive(token, initial, user, folderId, '');
    return saved;
  }
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(existing.id)}?alt=media`,
    { headers: { Authorization: `Bearer ${token}` } }
  );
  const parsed = res.ok ? await res.json().catch(() => null) : null;
  return {
    driveFileId: existing.id,
    driveWebViewLink:
      existing.webViewLink || `https://drive.google.com/file/d/${existing.id}/view`,
    userData: parsed || defaultEmptyUserData(user),
  };
}

async function writeUserDataToBearerDrive(
  token,
  userData,
  user,
  knownFolderId = '',
  knownFileId = ''
) {
  const folderId = knownFolderId || (await driveEnsureFolderBearer(token, DRIVE_ROOT_FOLDER));
  let existing = knownFileId ? { id: knownFileId } : null;
  if (!existing) {
    existing = await driveFindBearer(token, { name: DRIVE_USER_FILE, parentId: folderId });
  }
  const bodyJson = JSON.stringify(userData, null, 2);

  if (existing?.id) {
    const res = await fetch(
      `https://www.googleapis.com/upload/drive/v3/files/${encodeURIComponent(
        existing.id
      )}?uploadType=media&fields=id,webViewLink`,
      {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json; charset=utf-8',
        },
        body: bodyJson,
      }
    );
    if (!res.ok) throw new Error(`Drive update HTTP ${res.status}`);
    const out = await res.json();
    return {
      driveFileId: out.id || existing.id,
      driveWebViewLink:
        out.webViewLink || `https://drive.google.com/file/d/${out.id || existing.id}/view`,
      userData,
    };
  }

  const boundary = `gta6_ranker_${Date.now().toString(16)}`;
  const metadata = JSON.stringify({
    name: DRIVE_USER_FILE,
    mimeType: 'application/json',
    parents: [folderId],
  });
  const multipart =
    `--${boundary}\r\n` +
    `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
    `${metadata}\r\n` +
    `--${boundary}\r\n` +
    `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
    `${bodyJson}\r\n` +
    `--${boundary}--`;

  const res = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,webViewLink',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': `multipart/related; boundary=${boundary}`,
      },
      body: multipart,
    }
  );
  if (!res.ok) throw new Error(`Drive create HTTP ${res.status}`);
  const out = await res.json();
  return {
    driveFileId: out.id,
    driveWebViewLink: out.webViewLink || `https://drive.google.com/file/d/${out.id}/view`,
    userData,
  };
}

// ============================================================================
// Connected Google Workspace CLI Zero-Key SSO Fallback (Cloud Preview / Local)
// ============================================================================
function extractDriveId(stdout = '') {
  const parsed = parseJsonSafe(stdout);
  if (parsed?.id) return String(parsed.id);
  if (parsed?.file?.id) return String(parsed.file.id);
  const m = String(stdout).match(/\/(?:d|folders)\/([a-zA-Z0-9_-]{15,})/);
  if (m) return m[1];
  const line = String(stdout).match(/(?:ID|Id|id)\s*[:=]\s*([a-zA-Z0-9_-]{15,})/);
  return line ? line[1] : '';
}

async function detectWorkspaceGoogleAccount() {
  try {
    const { stdout, stderr } = await execFileAsync('gdrive', ['auth', 'status'], { timeout: 8000 });
    if (!/Authentication Status:\s*Logged in/i.test(`${stdout}\n${stderr}`)) {
      return { available: false };
    }
    if (!cachedWorkspaceAccount) {
      try {
        const { stdout: recOut } = await execFileAsync(
          'gdrive',
          ['readonly', 'recent', '--max', '5', '--json'],
          { timeout: 10000 }
        );
        const rec = parseJsonSafe(recOut, []);
        const files = Array.isArray(rec) ? rec : rec?.files || [];
        for (const f of files) {
          if (!f?.id) continue;
          const { stdout: infoOut } = await execFileAsync(
            'gdrive',
            ['readonly', 'info', String(f.id), '--json'],
            { timeout: 8000 }
          );
          const info = parseJsonSafe(infoOut, {});
          const owner = Array.isArray(info?.owners)
            ? info.owners.find((o) => o?.me) || info.owners[0]
            : null;
          if (owner?.emailAddress) {
            cachedWorkspaceAccount = {
              email: owner.emailAddress,
              displayName: owner.displayName || owner.emailAddress,
              photoUrl: owner.photoLink || '',
            };
            break;
          }
        }
      } catch {}
    }
    return {
      available: true,
      email: cachedWorkspaceAccount?.email || 'Connected Google Account',
      displayName: cachedWorkspaceAccount?.displayName || 'Google Account',
      photoUrl: cachedWorkspaceAccount?.photoUrl || '',
    };
  } catch {
    return { available: false };
  }
}

async function cliSearchExact({ name, mimeType = '', parentId = '' }) {
  const args = ['readonly', 'search', '--name-contains', name, '--json'];
  if (parentId) args.push('--parent-id', parentId);
  const { stdout } = await execFileAsync('gdrive', args, { timeout: 20000 });
  const parsed = parseJsonSafe(stdout, []);
  const list = Array.isArray(parsed) ? parsed : parsed?.files || [];
  return (
    list.find((f) => {
      if (!f || f.trashed || f.name !== name) return false;
      if (mimeType && f.mimeType && f.mimeType !== mimeType) return false;
      return true;
    }) || null
  );
}

async function cliEnsureFolder(name) {
  if (cachedWorkspaceFolderId) return cachedWorkspaceFolderId;
  const existing = await cliSearchExact({
    name,
    mimeType: 'application/vnd.google-apps.folder',
  });
  if (existing?.id) {
    cachedWorkspaceFolderId = existing.id;
    return existing.id;
  }
  const { stdout } = await execFileAsync('gdrive', ['mutate', 'mkdir', name, '--json'], {
    timeout: 20000,
  });
  const createdId = extractDriveId(stdout);
  cachedWorkspaceFolderId = createdId;
  return createdId;
}

async function readUserDataFromCliDrive(user) {
  const folderId = await cliEnsureFolder(DRIVE_ROOT_FOLDER);
  const existing = await cliSearchExact({ name: DRIVE_USER_FILE, parentId: folderId });
  if (!existing?.id) {
    const initial = defaultEmptyUserData(user);
    return writeUserDataToCliDrive(initial);
  }
  cachedWorkspaceDataFileId = existing.id;
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'gta6-user-dl-'));
  const tmpFile = path.join(tmpDir, DRIVE_USER_FILE);
  try {
    await execFileAsync('gdrive', ['readonly', 'download', existing.id, '--out', tmpFile], {
      timeout: 20000,
    });
    const raw = fs.readFileSync(tmpFile, 'utf8');
    const parsed = parseJsonSafe(raw, null) || defaultEmptyUserData(user);
    return {
      driveFileId: existing.id,
      driveWebViewLink:
        existing.webViewLink || `https://drive.google.com/file/d/${existing.id}/view`,
      userData: parsed,
    };
  } finally {
    try {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    } catch {}
  }
}

async function writeUserDataToCliDrive(userData) {
  const folderId = await cliEnsureFolder(DRIVE_ROOT_FOLDER);
  let fileId = cachedWorkspaceDataFileId;
  if (!fileId) {
    const existing = await cliSearchExact({ name: DRIVE_USER_FILE, parentId: folderId });
    if (existing?.id) fileId = existing.id;
  }

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'gta6-user-up-'));
  const tmpFile = path.join(tmpDir, DRIVE_USER_FILE);
  try {
    fs.writeFileSync(tmpFile, JSON.stringify(userData, null, 2), 'utf8');
    if (fileId) {
      await execFileAsync(
        'gdrive',
        [
          'mutate',
          'update',
          fileId,
          tmpFile,
          '--mime-type',
          'application/json',
          '--ignore-sharing-checks',
        ],
        { timeout: 25000 }
      );
    } else {
      const { stdout } = await execFileAsync(
        'gdrive',
        [
          'mutate',
          'upload',
          tmpFile,
          '--parent',
          folderId,
          '--mime-type',
          'application/json',
          '--ignore-sharing-checks',
          '--json',
        ],
        { timeout: 25000 }
      );
      fileId =
        extractDriveId(stdout) ||
        (await cliSearchExact({ name: DRIVE_USER_FILE, parentId: folderId }))?.id ||
        '';
    }
    cachedWorkspaceDataFileId = fileId;
    return {
      driveFileId: fileId,
      driveWebViewLink: fileId ? `https://drive.google.com/file/d/${fileId}/view` : '',
      userData,
    };
  } finally {
    try {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    } catch {}
  }
}

// ============================================================================
// HTTP Request Router
// ============================================================================
function serveStaticFile(res, subPath) {
  let cleanSub = decodeURIComponent(subPath.split('?')[0]);
  if (cleanSub === '' || cleanSub === '/') cleanSub = '/index.html';
  const resolved = path.resolve(WEB_APP_DIR, `.${cleanSub}`);
  if (!resolved.startsWith(WEB_APP_DIR)) {
    sendJson(res, 403, { error: 'Forbidden' });
    return;
  }
  let target = resolved;
  if (!fs.existsSync(target) || fs.statSync(target).isDirectory()) {
    target = path.join(WEB_APP_DIR, 'index.html');
  }
  if (!fs.existsSync(target)) {
    sendJson(res, 404, { error: 'Not found' });
    return;
  }
  const ext = path.extname(target).toLowerCase();
  setCorsHeaders(res);
  res.writeHead(200, {
    'Content-Type': MIME_MAP[ext] || 'application/octet-stream',
    'Cache-Control': 'no-cache',
  });
  fs.createReadStream(target).pipe(res);
}

async function handleRequest(req, res) {
  if (req.method === 'OPTIONS') {
    setCorsHeaders(res);
    res.writeHead(204);
    res.end();
    return;
  }

  const urlObj = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const pathname = urlObj.pathname;

  try {
    if (pathname === '/api/auth/status' && req.method === 'GET') {
      const bearer = extractBearer(req);
      if (bearer) {
        const user = await fetchGoogleUserFromBearer(bearer);
        const driveState = await readUserDataFromBearerDrive(bearer, user);
        sendJson(res, 200, {
          ok: true,
          signedIn: true,
          authMode: 'gis_bearer',
          webClientId: EMBEDDED_GOOGLE_WEB_CLIENT_ID,
          user,
          driveFileId: driveState.driveFileId,
          driveWebViewLink: driveState.driveWebViewLink,
          userData: driveState.userData,
          syncedAt: new Date().toISOString(),
        });
        return;
      }

      const ws = await detectWorkspaceGoogleAccount();
      const localSess = readLocalSessionState();
      if (localSess.signedIn && ws.available) {
        const user = {
          email: ws.email,
          displayName: ws.displayName,
          photoUrl: ws.photoUrl,
        };
        const driveState = await readUserDataFromCliDrive(user);
        sendJson(res, 200, {
          ok: true,
          signedIn: true,
          authMode: 'workspace_sso',
          webClientId: EMBEDDED_GOOGLE_WEB_CLIENT_ID,
          connectedWorkspaceAvailable: true,
          user,
          driveFileId: driveState.driveFileId,
          driveWebViewLink: driveState.driveWebViewLink,
          userData: driveState.userData,
          syncedAt: new Date().toISOString(),
        });
        return;
      }

      sendJson(res, 200, {
        ok: true,
        signedIn: false,
        webClientId: EMBEDDED_GOOGLE_WEB_CLIENT_ID,
        connectedWorkspaceAvailable: ws.available,
      });
      return;
    }

    if (pathname === '/api/auth/google-sso' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const bearer = extractBearer(req) || String(body.accessToken || '').trim();
      if (bearer) {
        const user = await fetchGoogleUserFromBearer(bearer);
        const existing = await readUserDataFromBearerDrive(bearer, user);
        let finalData = existing.userData;
        if (body.mergeUserData && typeof body.mergeUserData === 'object') {
          finalData = mergeUserDataConflictFree(existing.userData, body.mergeUserData, user);
          const saved = await writeUserDataToBearerDrive(
            bearer,
            finalData,
            user,
            '',
            existing.driveFileId
          );
          sendJson(res, 200, {
            ok: true,
            signedIn: true,
            authMode: 'gis_bearer',
            user,
            driveFileId: saved.driveFileId,
            driveWebViewLink: saved.driveWebViewLink,
            userData: saved.userData,
            syncedAt: finalData.updatedAt,
          });
          return;
        }
        sendJson(res, 200, {
          ok: true,
          signedIn: true,
          authMode: 'gis_bearer',
          user,
          driveFileId: existing.driveFileId,
          driveWebViewLink: existing.driveWebViewLink,
          userData: finalData,
          syncedAt: new Date().toISOString(),
        });
        return;
      }

      const ws = await detectWorkspaceGoogleAccount();
      if (!ws.available) {
        sendJson(res, 401, {
          ok: false,
          error: 'Google Single Sign-On requires selecting a Google account in the browser popup.',
        });
        return;
      }
      const user = {
        email: ws.email,
        displayName: ws.displayName,
        photoUrl: ws.photoUrl,
      };
      writeLocalSessionState({ signedIn: true, email: user.email, signedInAt: new Date().toISOString() });
      const existing = await readUserDataFromCliDrive(user);
      let finalData = existing.userData;
      if (body.mergeUserData && typeof body.mergeUserData === 'object') {
        finalData = mergeUserDataConflictFree(existing.userData, body.mergeUserData, user);
        const saved = await writeUserDataToCliDrive(finalData);
        sendJson(res, 200, {
          ok: true,
          signedIn: true,
          authMode: 'workspace_sso',
          user,
          driveFileId: saved.driveFileId,
          driveWebViewLink: saved.driveWebViewLink,
          userData: saved.userData,
          syncedAt: finalData.updatedAt,
        });
        return;
      }
      sendJson(res, 200, {
        ok: true,
        signedIn: true,
        authMode: 'workspace_sso',
        user,
        driveFileId: existing.driveFileId,
        driveWebViewLink: existing.driveWebViewLink,
        userData: finalData,
        syncedAt: new Date().toISOString(),
      });
      return;
    }

    if (pathname === '/api/auth/signout' && req.method === 'POST') {
      writeLocalSessionState({ signedIn: false });
      sendJson(res, 200, { ok: true, signedIn: false });
      return;
    }

    if (pathname === '/api/user-data' && req.method === 'GET') {
      const bearer = extractBearer(req);
      if (bearer) {
        const user = await fetchGoogleUserFromBearer(bearer);
        const driveState = await readUserDataFromBearerDrive(bearer, user);
        sendJson(res, 200, {
          ok: true,
          user,
          driveFileId: driveState.driveFileId,
          driveWebViewLink: driveState.driveWebViewLink,
          userData: driveState.userData,
          syncedAt: new Date().toISOString(),
        });
        return;
      }

      const localSess = readLocalSessionState();
      const ws = await detectWorkspaceGoogleAccount();
      if (!localSess.signedIn || !ws.available) {
        sendJson(res, 401, { ok: false, error: 'Not signed in' });
        return;
      }
      const user = { email: ws.email, displayName: ws.displayName, photoUrl: ws.photoUrl };
      const driveState = await readUserDataFromCliDrive(user);
      sendJson(res, 200, {
        ok: true,
        user,
        driveFileId: driveState.driveFileId,
        driveWebViewLink: driveState.driveWebViewLink,
        userData: driveState.userData,
        syncedAt: new Date().toISOString(),
      });
      return;
    }

    if (pathname === '/api/user-data' && (req.method === 'PUT' || req.method === 'POST')) {
      const body = await readJsonBody(req);
      const incoming = body.userData || body;
      const bearer = extractBearer(req);
      if (bearer) {
        const user = await fetchGoogleUserFromBearer(bearer);
        const remote = await readUserDataFromBearerDrive(bearer, user);
        const merged = mergeUserDataConflictFree(remote.userData, incoming, user);
        const saved = await writeUserDataToBearerDrive(
          bearer,
          merged,
          user,
          '',
          remote.driveFileId
        );
        sendJson(res, 200, {
          ok: true,
          user,
          driveFileId: saved.driveFileId,
          driveWebViewLink: saved.driveWebViewLink,
          userData: saved.userData,
          syncedAt: merged.updatedAt,
        });
        return;
      }

      const localSess = readLocalSessionState();
      const ws = await detectWorkspaceGoogleAccount();
      if (!localSess.signedIn || !ws.available) {
        sendJson(res, 401, { ok: false, error: 'Not signed in' });
        return;
      }
      const user = { email: ws.email, displayName: ws.displayName, photoUrl: ws.photoUrl };
      const remote = await readUserDataFromCliDrive(user);
      const merged = mergeUserDataConflictFree(remote.userData, incoming, user);
      const saved = await writeUserDataToCliDrive(merged);
      sendJson(res, 200, {
        ok: true,
        user,
        driveFileId: saved.driveFileId,
        driveWebViewLink: saved.driveWebViewLink,
        userData: saved.userData,
        syncedAt: merged.updatedAt,
      });
      return;
    }

    if (pathname.startsWith('/api/')) {
      sendJson(res, 404, { ok: false, error: 'API route not found' });
      return;
    }

    serveStaticFile(res, pathname);
  } catch (err) {
    sendJson(res, 500, { ok: false, error: err?.message || 'Internal server error' });
  }
}

const primaryServer = http.createServer(handleRequest);
primaryServer.listen(PRIMARY_PORT, '127.0.0.1', () => {
  console.log(`[GTA 6 Gun Ranker] Web & Google SSO Drive Server listening on http://127.0.0.1:${PRIMARY_PORT}`);
});

if (MIRROR_PORT && MIRROR_PORT !== PRIMARY_PORT) {
  const mirrorServer = http.createServer(handleRequest);
  mirrorServer.on('error', (err) => {
    console.warn(`[GTA 6 Gun Ranker] Mirror port ${MIRROR_PORT} skipped: ${err.message}`);
  });
  mirrorServer.listen(MIRROR_PORT, '127.0.0.1', () => {
    console.log(`[GTA 6 Gun Ranker] Mirror server listening on http://127.0.0.1:${MIRROR_PORT}`);
  });
}
