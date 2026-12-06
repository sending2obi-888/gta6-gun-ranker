/**
 * GTA 6 Gun Ranker — Serverless Google Apps Script Backend
 * Runs as USER_ACCESSING: zero OAuth keys, zero API keys.
 * Stores each individual signed-in user's favorites, notes, tiers, and rankings
 * inside their own personal Google Drive (`GTA 6 Gun Ranker/gta6_gun_ranker_user_data.json`).
 */

const DRIVE_ROOT_FOLDER_NAME = 'GTA 6 Gun Ranker';
const DRIVE_USER_FILE_NAME = 'gta6_gun_ranker_user_data.json';

function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('GTA 6 Gun Ranker — Armory, Favorites & Notes')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, viewport-fit=cover')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function getActiveGoogleUser_() {
  try {
    var email = Session.getActiveUser().getEmail() || 'Signed-in Google User';
    return {
      email: email,
      displayName: email.indexOf('@') > 0 ? email.split('@')[0] : email,
      photoUrl: '',
    };
  } catch (e) {
    return { email: 'Signed-in Google User', displayName: 'Google User', photoUrl: '' };
  }
}

function ensureUserDriveFolder_() {
  var iter = DriveApp.getFoldersByName(DRIVE_ROOT_FOLDER_NAME);
  while (iter.hasNext()) {
    var f = iter.next();
    if (!f.isTrashed()) return f;
  }
  return DriveApp.createFolder(DRIVE_ROOT_FOLDER_NAME);
}

function defaultUserData_(user) {
  return {
    schemaVersion: 1,
    app: 'GTA 6 Gun Ranker',
    updatedAt: new Date().toISOString(),
    account: { email: user.email, displayName: user.displayName },
    favorites: {},
    notes: {},
    tiers: {},
    customOrder: [],
    elo: {},
    duelCount: 0,
    weights: { damage: 35, accuracy: 25, range: 20, handling: 20 },
  };
}

function mergeConflictFree_(base, inc, user) {
  var b = base || defaultUserData_(user);
  var n = inc || {};
  var mergedFavs = {};
  Object.keys(b.favorites || {}).forEach(function (k) { mergedFavs[k] = b.favorites[k]; });
  Object.keys(n.favorites || {}).forEach(function (k) {
    var cur = mergedFavs[k];
    var nxt = n.favorites[k];
    if (!cur || String(nxt.updatedAt || '') >= String(cur.updatedAt || '')) {
      mergedFavs[k] = nxt;
    }
  });

  var mergedNotes = {};
  Object.keys(b.notes || {}).forEach(function (k) { mergedNotes[k] = b.notes[k]; });
  Object.keys(n.notes || {}).forEach(function (k) {
    var cur = mergedNotes[k];
    var nxt = n.notes[k];
    if (!cur || String(nxt.updatedAt || '') >= String(cur.updatedAt || '')) {
      mergedNotes[k] = nxt;
    }
  });

  var newer = String(n.updatedAt || '') >= String(b.updatedAt || '');
  return {
    schemaVersion: 1,
    app: 'GTA 6 Gun Ranker',
    updatedAt: new Date().toISOString(),
    account: { email: user.email, displayName: user.displayName },
    favorites: mergedFavs,
    notes: mergedNotes,
    tiers: (newer && n.tiers ? n.tiers : b.tiers) || {},
    customOrder:
      newer && Array.isArray(n.customOrder) && n.customOrder.length > 0
        ? n.customOrder
        : b.customOrder || [],
    elo: (newer && n.elo ? n.elo : b.elo) || {},
    duelCount: Math.max(Number(b.duelCount || 0), Number(n.duelCount || 0)),
    weights: (newer && n.weights ? n.weights : b.weights) || {
      damage: 35,
      accuracy: 25,
      range: 20,
      handling: 20,
    },
  };
}

function gasGetUserSession() {
  var user = getActiveGoogleUser_();
  var folder = ensureUserDriveFolder_();
  var files = folder.getFilesByName(DRIVE_USER_FILE_NAME);
  var file = null;
  while (files.hasNext()) {
    var cand = files.next();
    if (!cand.isTrashed()) {
      file = cand;
      break;
    }
  }
  var data = null;
  if (file) {
    try {
      data = JSON.parse(file.getBlob().getDataAsString('UTF-8'));
    } catch (e) {
      data = null;
    }
  }
  if (!data) {
    data = defaultUserData_(user);
    file = folder.createFile(DRIVE_USER_FILE_NAME, JSON.stringify(data, null, 2), MimeType.PLAIN_TEXT);
  }
  return {
    ok: true,
    signedIn: true,
    authMode: 'gas_sso',
    user: user,
    driveFileId: file.getId(),
    driveWebViewLink: file.getUrl(),
    userData: data,
    syncedAt: data.updatedAt || new Date().toISOString(),
  };
}

function gasSaveUserData(incoming) {
  var session = gasGetUserSession();
  var merged = mergeConflictFree_(session.userData, incoming, session.user);
  var file = DriveApp.getFileById(session.driveFileId);
  file.setContent(JSON.stringify(merged, null, 2));
  return {
    ok: true,
    signedIn: true,
    authMode: 'gas_sso',
    user: session.user,
    driveFileId: file.getId(),
    driveWebViewLink: file.getUrl(),
    userData: merged,
    syncedAt: merged.updatedAt,
  };
}
