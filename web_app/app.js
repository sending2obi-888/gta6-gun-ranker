(function () {
  'use strict';

  const GUEST_STORAGE_KEY = 'gta6_gun_ranker_guest_v2';
  const LEGACY_STORAGE_KEY = 'gta6_gun_ranker_state_v1';
  const USER_STORAGE_PREFIX = 'gta6_gun_ranker_user_v2:';
  const GIS_SESSION_KEY = 'gta6_gun_ranker_gis_session_v1';
  const GIS_LAST_EMAIL_KEY = 'gta6_gun_ranker_gis_last_email_v1';

  // Pre-configured public Web OAuth Client ID so users NEVER enter OAuth keys
  const EMBEDDED_GOOGLE_WEB_CLIENT_ID =
    '950017495663-me7m8thd9sf9mssvcaga1ceqbacf7r0o.apps.googleusercontent.com';
  const GOOGLE_OAUTH_SCOPE =
    'https://www.googleapis.com/auth/drive.file https://www.googleapis.com/auth/userinfo.email https://www.googleapis.com/auth/userinfo.profile';
  const DRIVE_ROOT_FOLDER = 'GTA 6 Gun Ranker';
  const DRIVE_USER_FILE = 'gta6_gun_ranker_user_data.json';

  const TIERS = ['S', 'A', 'B', 'C', 'D'];

  const allStores = Array.isArray(window.GTA6_STORES) ? window.GTA6_STORES : [];
  const rawWeapons = Array.isArray(window.GTA6_WEAPONS) ? window.GTA6_WEAPONS : [];
  const weaponById = new Map(rawWeapons.map((w) => [w.id, w]));

  function googleGLogoSvg(size = 15) {
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" style="flex-shrink:0;"><path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.3-1.6 3.8-5.5 3.8-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.9 1.5l2.6-2.5C16.8 3.3 14.6 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12S6.7 21.6 12 21.6c6.9 0 9.2-4.9 9.2-7.4 0-.5-.1-.9-.1-1.3H12z"/><path fill="#34A853" d="M3.5 7.4l3.2 2.4C7.6 7.8 9.6 6 12 6c1.9 0 3.1.8 3.9 1.5l2.6-2.5C16.8 3.3 14.6 2.4 12 2.4 8.3 2.4 5.1 4.5 3.5 7.4z"/><path fill="#FBBC05" d="M12 21.6c2.5 0 4.7-.8 6.2-2.3l-2.9-2.4c-.8.6-1.9 1-3.3 1-3.8 0-5.2-2.5-5.5-3.7l-3.2 2.5c1.6 3 4.8 4.9 8.7 4.9z"/><path fill="#4285F4" d="M21.2 14.2c.1-.4.1-.8.1-1.3 0-.5-.1-.9-.1-1.3H12v3.9h5.5c-.3 1.1-1.1 2.1-2.2 2.8l2.9 2.4c1.7-1.6 2.8-4 3-6.5z"/></svg>`;
  }

  function getFullLocations(w) {
    const specific = Array.isArray(w.locations) ? w.locations : [];
    if (!w.allAmmuStores) return specific;
    const storeLocs = allStores.map((st) => ({
      type: 'Gun Store',
      name: st.name,
      area: st.area || 'Leonida',
      detail: `${st.inventory} Inventory Ammu-Nation distributor in ${st.area || 'Leonida'}.`,
      badge: w.price || st.inventory,
      mapUrl: st.mapUrl || '',
    }));
    return [...specific, ...storeLocs];
  }

  function buildDefaultOrder(items) {
    return [...items]
      .sort((a, b) => {
        if (a.isFirearm !== b.isFirearm) return a.isFirearm ? -1 : 1;
        const oa = a.overall ?? -1;
        const ob = b.overall ?? -1;
        if (ob !== oa) return ob - oa;
        const da = a.damage ?? -1;
        const db = b.damage ?? -1;
        if (db !== da) return db - da;
        return a.name.localeCompare(b.name);
      })
      .map((w) => w.id);
  }

  const defaultOrder = buildDefaultOrder(rawWeapons);

  function normalizeEmailKey(email) {
    return String(email || '')
      .trim()
      .toLowerCase();
  }

  function readJsonStorage(key) {
    try {
      const raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function writeJsonStorage(key, val) {
    try {
      if (val == null) window.localStorage.removeItem(key);
      else window.localStorage.setItem(key, JSON.stringify(val));
    } catch {}
  }

  function normalizeOrder(orderArr) {
    const base =
      Array.isArray(orderArr) && orderArr.length > 0 ? [...orderArr] : [...defaultOrder];
    const seen = new Set(base);
    for (const id of defaultOrder) {
      if (!seen.has(id)) base.push(id);
    }
    return base;
  }

  function loadInitialGuestProfile() {
    const guest = readJsonStorage(GUEST_STORAGE_KEY);
    if (guest) return guest;
    const legacy = readJsonStorage(LEGACY_STORAGE_KEY);
    if (legacy) return legacy;
    return null;
  }

  const initialGuest = loadInitialGuestProfile();

  const state = {
    activeTab: 'armory',
    gunsOnly: true,
    selectedClass: 'All',
    variantFilter: 'all', // 'all' | 'base' | 'unique' | 'favorites' | 'notes'
    searchQuery: '',
    sortBy: 'overall',
    sortDir: 'desc',
    rankSubView: 'tiers',
    showWeights: false,

    // User-attached profile state (synced to each individual user's Google Drive)
    favorites: initialGuest?.favorites || {}, // { [id]: { weaponId, weaponName, favorited, updatedAt } }
    notes: initialGuest?.notes || {}, // { [id]: { weaponId, weaponName, text, updatedAt } }
    weights: initialGuest?.weights || { damage: 35, accuracy: 25, range: 20, handling: 20 },
    tiers: initialGuest?.tiers || {},
    customOrder: normalizeOrder(initialGuest?.customOrder),
    elo: initialGuest?.elo || {},
    duelCount: initialGuest?.duelCount || 0,
    profileUpdatedAt: initialGuest?.updatedAt || '',

    // Google Single Sign-On & Google Drive Sync state
    signedIn: false,
    signingIn: false,
    syncing: false,
    authMode: '', // 'gis_direct' | 'workspace_sso' | 'gas_sso'
    accessToken: '',
    user: null, // { email, displayName, photoUrl }
    driveFolderId: '',
    driveFileId: '',
    driveWebViewLink: '',
    lastSyncedAt: '',
    ssoModalOpen: false,

    duelPair: [null, null],
    activeWeaponId: null,
  };

  function isFavorite(weaponId) {
    return state.favorites[weaponId]?.favorited === true;
  }

  function getNoteText(weaponId) {
    return String(state.notes[weaponId]?.text || '');
  }

  function getFavoriteCount() {
    let count = 0;
    for (const k of Object.keys(state.favorites)) {
      if (state.favorites[k]?.favorited === true) count += 1;
    }
    return count;
  }

  function getNoteCount() {
    let count = 0;
    for (const k of Object.keys(state.notes)) {
      if (String(state.notes[k]?.text || '').trim().length > 0) count += 1;
    }
    return count;
  }

  function exportCurrentProfileSnapshot() {
    return {
      schemaVersion: 1,
      app: 'GTA 6 Gun Ranker',
      updatedAt: state.profileUpdatedAt || new Date().toISOString(),
      account: state.user
        ? { email: state.user.email || '', displayName: state.user.displayName || '' }
        : { email: '', displayName: '' },
      favorites: state.favorites,
      notes: state.notes,
      tiers: state.tiers,
      customOrder: state.customOrder,
      elo: state.elo,
      duelCount: state.duelCount,
      weights: state.weights,
    };
  }

  function applyProfileSnapshotToState(snap) {
    const s = snap || {};
    state.favorites = s.favorites && typeof s.favorites === 'object' ? { ...s.favorites } : {};
    state.notes = s.notes && typeof s.notes === 'object' ? { ...s.notes } : {};
    state.tiers = s.tiers && typeof s.tiers === 'object' ? { ...s.tiers } : {};
    state.customOrder = normalizeOrder(s.customOrder);
    state.elo = s.elo && typeof s.elo === 'object' ? { ...s.elo } : {};
    state.duelCount = Number(s.duelCount || 0);
    state.weights =
      s.weights && typeof s.weights === 'object'
        ? {
            damage: Number(s.weights.damage ?? 35),
            accuracy: Number(s.weights.accuracy ?? 25),
            range: Number(s.weights.range ?? 20),
            handling: Number(s.weights.handling ?? 20),
          }
        : { damage: 35, accuracy: 25, range: 20, handling: 20 };
    state.profileUpdatedAt = s.updatedAt || '';
  }

  function mergeProfilesConflictFree(localSnap = {}, remoteSnap = {}, user = null) {
    const mergedFavorites = {};
    const favKeys = new Set([
      ...Object.keys(localSnap.favorites || {}),
      ...Object.keys(remoteSnap.favorites || {}),
    ]);
    for (const id of favKeys) {
      const loc = localSnap.favorites?.[id];
      const rem = remoteSnap.favorites?.[id];
      if (loc && !rem) mergedFavorites[id] = loc;
      else if (!loc && rem) mergedFavorites[id] = rem;
      else if (loc && rem) {
        mergedFavorites[id] =
          String(rem.updatedAt || '') >= String(loc.updatedAt || '') ? rem : loc;
      }
    }

    const mergedNotes = {};
    const noteKeys = new Set([
      ...Object.keys(localSnap.notes || {}),
      ...Object.keys(remoteSnap.notes || {}),
    ]);
    for (const id of noteKeys) {
      const loc = localSnap.notes?.[id];
      const rem = remoteSnap.notes?.[id];
      if (loc && !rem) mergedNotes[id] = loc;
      else if (!loc && rem) mergedNotes[id] = rem;
      else if (loc && rem) {
        mergedNotes[id] =
          String(rem.updatedAt || '') >= String(loc.updatedAt || '') ? rem : loc;
      }
    }

    const remoteNewer = String(remoteSnap.updatedAt || '') >= String(localSnap.updatedAt || '');
    return {
      schemaVersion: 1,
      app: 'GTA 6 Gun Ranker',
      updatedAt: new Date().toISOString(),
      account: user
        ? { email: user.email || '', displayName: user.displayName || '' }
        : remoteSnap.account || localSnap.account || { email: '', displayName: '' },
      favorites: mergedFavorites,
      notes: mergedNotes,
      tiers:
        (remoteNewer && remoteSnap.tiers && Object.keys(remoteSnap.tiers).length > 0
          ? remoteSnap.tiers
          : Object.keys(localSnap.tiers || {}).length > 0
            ? localSnap.tiers
            : remoteSnap.tiers) || {},
      customOrder: normalizeOrder(
        remoteNewer && Array.isArray(remoteSnap.customOrder) && remoteSnap.customOrder.length > 0
          ? remoteSnap.customOrder
          : localSnap.customOrder
      ),
      elo: (remoteNewer && remoteSnap.elo ? remoteSnap.elo : localSnap.elo || remoteSnap.elo) || {},
      duelCount: Math.max(Number(localSnap.duelCount || 0), Number(remoteSnap.duelCount || 0)),
      weights:
        (remoteNewer && remoteSnap.weights ? remoteSnap.weights : localSnap.weights) || {
          damage: 35,
          accuracy: 25,
          range: 20,
          handling: 20,
        },
    };
  }

  let cloudSyncTimer = null;

  function savePersistedState({ triggerCloud = true } = {}) {
    state.profileUpdatedAt = new Date().toISOString();
    const snap = exportCurrentProfileSnapshot();
    if (state.signedIn && state.user?.email) {
      const userKey = USER_STORAGE_PREFIX + normalizeEmailKey(state.user.email);
      writeJsonStorage(userKey, snap);
      if (triggerCloud) {
        scheduleCloudPush();
      }
    } else {
      writeJsonStorage(GUEST_STORAGE_KEY, snap);
    }
  }

  function hasMeaningfulGuestAdditions(snap) {
    if (!snap) return false;
    const favs = Object.values(snap.favorites || {}).some((f) => f?.favorited === true);
    const notes = Object.values(snap.notes || {}).some(
      (n) => String(n?.text || '').trim().length > 0
    );
    const tiers = Object.keys(snap.tiers || {}).length > 0;
    return favs || notes || tiers || Number(snap.duelCount || 0) > 0;
  }

  // ============================================================================
  // Direct Google Drive v3 Browser Client (Individual User's Google Drive)
  // ============================================================================
  function readSavedGisSession() {
    const s = readJsonStorage(GIS_SESSION_KEY);
    if (s?.accessToken && Number(s.expiresAtMs || 0) > Date.now() + 30000) {
      return s;
    }
    return null;
  }

  function saveGisSession(s) {
    if (!s) {
      writeJsonStorage(GIS_SESSION_KEY, null);
      return;
    }
    writeJsonStorage(GIS_SESSION_KEY, s);
    if (s.user?.email && s.user.email.includes('@')) {
      try {
        window.localStorage.setItem(GIS_LAST_EMAIL_KEY, s.user.email);
      } catch {}
    }
  }

  async function driveFindBrowser(token, { name, mimeType = '', parentId = '' }) {
    const parts = [`name = '${name.replace(/'/g, "\\'")}'`, 'trashed = false'];
    if (mimeType) parts.push(`mimeType = '${mimeType}'`);
    if (parentId) parts.push(`'${parentId}' in parents`);
    const q = encodeURIComponent(parts.join(' and '));
    const r = await fetch(
      `https://www.googleapis.com/drive/v3/files?q=${q}&orderBy=modifiedTime%20desc&spaces=drive&fields=files(id,name,webViewLink,modifiedTime)&pageSize=5`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    if (r.status === 401) {
      saveGisSession(null);
      throw new Error('AUTH_EXPIRED');
    }
    if (!r.ok) throw new Error(`Google Drive HTTP ${r.status}`);
    const d = await r.json();
    return d?.files?.[0] || null;
  }

  async function driveEnsureFolderBrowser(token) {
    if (state.driveFolderId) return state.driveFolderId;
    const found = await driveFindBrowser(token, {
      name: DRIVE_ROOT_FOLDER,
      mimeType: 'application/vnd.google-apps.folder',
    });
    if (found?.id) {
      state.driveFolderId = found.id;
      return found.id;
    }
    const r = await fetch('https://www.googleapis.com/drive/v3/files?fields=id', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: DRIVE_ROOT_FOLDER,
        mimeType: 'application/vnd.google-apps.folder',
      }),
    });
    if (!r.ok) throw new Error(`Google Drive folder HTTP ${r.status}`);
    const created = await r.json();
    state.driveFolderId = created.id;
    return created.id;
  }

  async function pullUserDriveDirectBrowser(token) {
    const folderId = await driveEnsureFolderBrowser(token);
    const existing = await driveFindBrowser(token, {
      name: DRIVE_USER_FILE,
      parentId: folderId,
    });
    if (!existing?.id) {
      return { driveFileId: '', driveWebViewLink: '', userData: null };
    }
    const r = await fetch(
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(existing.id)}?alt=media`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    const parsed = r.ok ? await r.json().catch(() => null) : null;
    return {
      driveFileId: existing.id,
      driveWebViewLink:
        existing.webViewLink || `https://drive.google.com/file/d/${existing.id}/view`,
      userData: parsed,
    };
  }

  async function pushUserDriveDirectBrowser(token, snapshot) {
    const folderId = await driveEnsureFolderBrowser(token);
    let fileId = state.driveFileId;
    if (!fileId) {
      const existing = await driveFindBrowser(token, {
        name: DRIVE_USER_FILE,
        parentId: folderId,
      });
      if (existing?.id) fileId = existing.id;
    }

    const bodyJson = JSON.stringify(snapshot, null, 2);
    if (fileId) {
      const r = await fetch(
        `https://www.googleapis.com/upload/drive/v3/files/${encodeURIComponent(
          fileId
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
      if (r.status === 401) {
        saveGisSession(null);
        throw new Error('AUTH_EXPIRED');
      }
      if (!r.ok) throw new Error(`Google Drive save HTTP ${r.status}`);
      const out = await r.json();
      return {
        driveFileId: out.id || fileId,
        driveWebViewLink:
          out.webViewLink || `https://drive.google.com/file/d/${out.id || fileId}/view`,
      };
    }

    const boundary = `gta6_user_${Date.now().toString(16)}`;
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

    const r = await fetch(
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
    if (!r.ok) throw new Error(`Google Drive create HTTP ${r.status}`);
    const out = await r.json();
    return {
      driveFileId: out.id,
      driveWebViewLink: out.webViewLink || `https://drive.google.com/file/d/${out.id}/view`,
    };
  }

  function isLikelyAuthorizedBrowserGisOrigin() {
    const host = String(window.location.hostname || '').toLowerCase();
    // Only https://sending2obi-888.github.io is pre-authorized on the embedded Web OAuth Client ID
    // unless localhost is explicitly added in Google Cloud Console.
    if (host.endsWith('.github.io')) return true;
    return false;
  }

  function launchBrowserGisPopup() {
    return new Promise((resolve, reject) => {
      if (!window.google?.accounts?.oauth2) {
        reject(new Error('GIS_UNAVAILABLE'));
        return;
      }
      let emailHint = '';
      try {
        emailHint = window.localStorage.getItem(GIS_LAST_EMAIL_KEY) || '';
      } catch {}
      const client = window.google.accounts.oauth2.initTokenClient({
        client_id: EMBEDDED_GOOGLE_WEB_CLIENT_ID,
        scope: GOOGLE_OAUTH_SCOPE,
        hint: emailHint || undefined,
        error_callback: (err) => {
          reject(new Error(err?.type || 'GIS_POPUP_ERROR'));
        },
        callback: async (resp) => {
          if (resp.error || !resp.access_token) {
            reject(new Error(resp.error_description || resp.error || 'SIGN_IN_CANCELED'));
            return;
          }
          const expiresAtMs = Date.now() + Number(resp.expires_in || 3500) * 1000;
          let user = { email: 'Google User', displayName: 'Google User', photoUrl: '' };
          try {
            const uRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
              headers: { Authorization: `Bearer ${resp.access_token}` },
            });
            if (uRes.ok) {
              const u = await uRes.json();
              user = {
                email: u.email || 'Google User',
                displayName: u.name || u.email || 'Google User',
                photoUrl: u.picture || '',
              };
            }
          } catch {}
          const sess = { accessToken: resp.access_token, expiresAtMs, user };
          saveGisSession(sess);
          resolve(sess);
        },
      });
      client.requestAccessToken({ prompt: '', hint: emailHint || undefined });
    });
  }

  function callGasAsync(fnName, arg) {
    return new Promise((resolve, reject) => {
      if (!window.google?.script?.run) {
        reject(new Error('NO_GAS'));
        return;
      }
      const runner = window.google.script.run
        .withSuccessHandler(resolve)
        .withFailureHandler((err) => reject(new Error(err?.message || String(err))));
      if (arg !== undefined) runner[fnName](arg);
      else runner[fnName]();
    });
  }

  async function completeLoginAndSyncDrive({ authMode, user, accessToken = '', serverPayload = null }) {
    const guestBeforeLogin = !state.signedIn ? readJsonStorage(GUEST_STORAGE_KEY) : null;
    const emailKey = USER_STORAGE_PREFIX + normalizeEmailKey(user.email);
    const cachedForUser = readJsonStorage(emailKey) || {};

    state.signedIn = true;
    state.authMode = authMode;
    state.user = user;
    state.accessToken = accessToken;
    state.driveFolderId = '';

    let baseLocal = cachedForUser;
    if (hasMeaningfulGuestAdditions(guestBeforeLogin)) {
      baseLocal = mergeProfilesConflictFree(cachedForUser, guestBeforeLogin, user);
      writeJsonStorage(GUEST_STORAGE_KEY, null);
    }

    if (authMode === 'gis_direct' && accessToken) {
      state.syncing = true;
      renderTopBar();
      const pulled = await pullUserDriveDirectBrowser(accessToken);
      const merged = pulled.userData
        ? mergeProfilesConflictFree(baseLocal, pulled.userData, user)
        : mergeProfilesConflictFree({}, baseLocal, user);
      applyProfileSnapshotToState(merged);
      writeJsonStorage(emailKey, merged);
      const pushed = await pushUserDriveDirectBrowser(accessToken, merged);
      state.driveFileId = pushed.driveFileId || pulled.driveFileId;
      state.driveWebViewLink = pushed.driveWebViewLink || pulled.driveWebViewLink;
      state.lastSyncedAt = new Date().toISOString();
      state.syncing = false;
    } else if (serverPayload) {
      const remoteData = serverPayload.userData || {};
      const merged = mergeProfilesConflictFree(baseLocal, remoteData, user);
      applyProfileSnapshotToState(merged);
      writeJsonStorage(emailKey, merged);
      state.driveFileId = serverPayload.driveFileId || '';
      state.driveWebViewLink = serverPayload.driveWebViewLink || '';
      state.lastSyncedAt = serverPayload.syncedAt || new Date().toISOString();
      if (hasMeaningfulGuestAdditions(guestBeforeLogin)) {
        await syncWithCloudNow({ pushLocal: true });
      }
    }

    render();
    if (state.activeWeaponId != null) renderDetailModal();
    if (state.ssoModalOpen) renderSsoModal();
  }

  async function signInWithGoogle() {
    if (state.signingIn) return;
    state.signingIn = true;
    renderTopBar();
    if (state.ssoModalOpen) renderSsoModal();

    try {
      // 1. Serverless Google Apps Script native Google SSO
      if (window.google?.script?.run) {
        const gasRes = await callGasAsync('gasGetUserSession');
        if (gasRes?.ok && gasRes.user) {
          await completeLoginAndSyncDrive({
            authMode: 'gas_sso',
            user: gasRes.user,
            serverPayload: gasRes,
          });
          showToast(`Signed in as ${gasRes.user.email}`);
          return;
        }
      }

      // 2. Direct Browser Google Identity Services (individual user's Google Drive)
      if (window.google?.accounts?.oauth2 && isLikelyAuthorizedBrowserGisOrigin()) {
        try {
          const gisSess = await launchBrowserGisPopup();
          await completeLoginAndSyncDrive({
            authMode: 'gis_direct',
            user: gisSess.user,
            accessToken: gisSess.accessToken,
          });
          showToast(`Signed in as ${gisSess.user.email} • Synced to Google Drive`);
          return;
        } catch (gisErr) {
          const msg = String(gisErr?.message || '');
          if (/popup_closed_by_user|access_denied|SIGN_IN_CANCELED/i.test(msg)) {
            showToast('Google Sign-In canceled');
            return;
          }
          // Fall through to zero-key backend SSO if origin isn't registered
        }
      }

      // 3. Zero-key Backend Google SSO (Cloud Preview / Local Workspace SSO)
      try {
        const guestSnap = !state.signedIn ? readJsonStorage(GUEST_STORAGE_KEY) : null;
        const r = await fetch('./api/auth/google-sso', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(
            hasMeaningfulGuestAdditions(guestSnap) ? { mergeUserData: guestSnap } : {}
          ),
        });
        if (r.ok) {
          const data = await r.json();
          if (data?.ok && data.signedIn && data.user) {
            await completeLoginAndSyncDrive({
              authMode: data.authMode || 'workspace_sso',
              user: data.user,
              serverPayload: data,
            });
            showToast(`Signed in as ${data.user.email} • Synced to Google Drive`);
            return;
          }
        }
      } catch {}

      // 4. Hosted Authorized-Origin Popup Bridge (works on any host or standalone HTML without Error 400)
      const bridgeSess = await new Promise((resolve, reject) => {
        let emailHint = '';
        try {
          emailHint = window.localStorage.getItem(GIS_LAST_EMAIL_KEY) || '';
        } catch {}
        const bridgeUrl =
          'https://sending2obi-888.github.io/gta6-gun-ranker/mobile-sso.html?mode=web_popup' +
          (emailHint ? '&hint=' + encodeURIComponent(emailHint) : '');
        const popup = window.open(
          bridgeUrl,
          'gta6_google_sso_bridge',
          'width=450,height=620,menubar=no,toolbar=no,status=no'
        );
        if (!popup) {
          reject(new Error('POPUP_BLOCKED'));
          return;
        }
        let settled = false;
        const onMsg = (ev) => {
          if (ev.origin !== 'https://sending2obi-888.github.io') return;
          const d = ev.data;
          if (!d || d.type !== 'GTA6_GOOGLE_SSO_RESULT' || !d.accessToken) return;
          settled = true;
          window.removeEventListener('message', onMsg);
          clearInterval(closedTimer);
          const sess = {
            accessToken: d.accessToken,
            expiresAtMs: Number(d.expiresAtMs || Date.now() + 3500000),
            user: d.user || { email: 'Google User', displayName: 'Google User', photoUrl: '' },
          };
          saveGisSession(sess);
          resolve(sess);
        };
        window.addEventListener('message', onMsg);
        const closedTimer = setInterval(() => {
          if (popup.closed && !settled) {
            clearInterval(closedTimer);
            window.removeEventListener('message', onMsg);
            reject(new Error('SIGN_IN_CANCELED'));
          }
        }, 500);
      });

      await completeLoginAndSyncDrive({
        authMode: 'gis_direct',
        user: bridgeSess.user,
        accessToken: bridgeSess.accessToken,
      });
      showToast(`Signed in as ${bridgeSess.user.email} • Synced to Google Drive`);
      return;
    } catch (err) {
      const m = String(err?.message || '');
      if (!/popup_closed|canceled/i.test(m)) {
        showToast('Allow popups or open the Web App to sign in with Google');
      }
    } finally {
      state.signingIn = false;
      renderTopBar();
      if (state.ssoModalOpen) renderSsoModal();
      if (state.activeTab === 'summary') render();
    }
  }

  async function signOutGoogle() {
    clearTimeout(cloudSyncTimer);
    const prevEmail = state.user?.email || '';
    saveGisSession(null);
    if (state.authMode === 'workspace_sso') {
      try {
        await fetch('./api/auth/signout', { method: 'POST', body: '{}' });
      } catch {}
    }

    state.signedIn = false;
    state.authMode = '';
    state.accessToken = '';
    state.user = null;
    state.driveFolderId = '';
    state.driveFileId = '';
    state.driveWebViewLink = '';
    state.lastSyncedAt = '';

    // Detach signed-in user's private favorites & notes from the active view
    const guestSnap = readJsonStorage(GUEST_STORAGE_KEY);
    applyProfileSnapshotToState(guestSnap || {});
    if (state.variantFilter === 'favorites' || state.variantFilter === 'notes') {
      state.variantFilter = 'all';
    }

    showToast(prevEmail ? `Signed out of ${prevEmail}` : 'Signed out');
    closeSsoModal();
    render();
    if (state.activeWeaponId != null) renderDetailModal();
  }

  function scheduleCloudPush() {
    if (!state.signedIn) return;
    clearTimeout(cloudSyncTimer);
    cloudSyncTimer = setTimeout(() => {
      syncWithCloudNow({ pushLocal: true });
    }, 550);
  }

  async function syncWithCloudNow({ pushLocal = true, silent = true } = {}) {
    if (!state.signedIn || state.syncing) return;
    state.syncing = true;
    renderTopBar();
    if (state.ssoModalOpen) renderSsoModal();

    try {
      const localSnap = exportCurrentProfileSnapshot();
      const emailKey = USER_STORAGE_PREFIX + normalizeEmailKey(state.user?.email);

      if (state.authMode === 'gas_sso' && window.google?.script?.run) {
        const res = pushLocal
          ? await callGasAsync('gasSaveUserData', localSnap)
          : await callGasAsync('gasGetUserSession');
        if (res?.ok && res.userData) {
          const merged = mergeProfilesConflictFree(localSnap, res.userData, state.user);
          applyProfileSnapshotToState(merged);
          writeJsonStorage(emailKey, merged);
          state.driveFileId = res.driveFileId || state.driveFileId;
          state.driveWebViewLink = res.driveWebViewLink || state.driveWebViewLink;
          state.lastSyncedAt = res.syncedAt || new Date().toISOString();
        }
      } else if (state.authMode === 'gis_direct' && state.accessToken) {
        const pulled = await pullUserDriveDirectBrowser(state.accessToken);
        const merged = pulled.userData
          ? mergeProfilesConflictFree(localSnap, pulled.userData, state.user)
          : localSnap;
        applyProfileSnapshotToState(merged);
        writeJsonStorage(emailKey, merged);
        if (pushLocal || !pulled.userData) {
          const pushed = await pushUserDriveDirectBrowser(state.accessToken, merged);
          state.driveFileId = pushed.driveFileId || pulled.driveFileId;
          state.driveWebViewLink = pushed.driveWebViewLink || pulled.driveWebViewLink;
        }
        state.lastSyncedAt = new Date().toISOString();
      } else if (state.authMode === 'workspace_sso') {
        const r = pushLocal
          ? await fetch('./api/user-data', {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ userData: localSnap }),
            })
          : await fetch('./api/user-data');
        if (r.ok) {
          const data = await r.json();
          if (data?.ok && data.userData) {
            const merged = mergeProfilesConflictFree(localSnap, data.userData, state.user);
            applyProfileSnapshotToState(merged);
            writeJsonStorage(emailKey, merged);
            state.driveFileId = data.driveFileId || state.driveFileId;
            state.driveWebViewLink = data.driveWebViewLink || state.driveWebViewLink;
            state.lastSyncedAt = data.syncedAt || new Date().toISOString();
          }
        }
      }

      if (!silent) showToast('Favorites & notes synced to Google Drive');
    } catch (err) {
      if (String(err?.message || '') === 'AUTH_EXPIRED') {
        state.signedIn = false;
        state.accessToken = '';
        showToast('Google session expired — tap Sign in to reconnect');
      } else if (!silent) {
        showToast('Sync retry queued');
      }
    } finally {
      state.syncing = false;
      renderTopBar();
      if (state.ssoModalOpen) renderSsoModal();
      if (state.activeTab === 'summary') render();
    }
  }

  async function restoreGoogleSessionOnBoot() {
    // 1. Google Apps Script auto-session
    if (window.google?.script?.run) {
      try {
        const gasRes = await callGasAsync('gasGetUserSession');
        if (gasRes?.ok && gasRes.user) {
          await completeLoginAndSyncDrive({
            authMode: 'gas_sso',
            user: gasRes.user,
            serverPayload: gasRes,
          });
          return;
        }
      } catch {}
    }

    // 2. Saved GIS browser session
    const savedGis = readSavedGisSession();
    if (savedGis?.accessToken && savedGis.user) {
      try {
        await completeLoginAndSyncDrive({
          authMode: 'gis_direct',
          user: savedGis.user,
          accessToken: savedGis.accessToken,
        });
        return;
      } catch {}
    }

    // 3. Backend active session check
    try {
      const r = await fetch('./api/auth/status');
      if (r.ok) {
        const data = await r.json();
        if (data?.ok && data.signedIn && data.user) {
          await completeLoginAndSyncDrive({
            authMode: data.authMode || 'workspace_sso',
            user: data.user,
            serverPayload: data,
          });
        }
      }
    } catch {}
  }

  // ============================================================================
  // Favorites, Notes & Ranking Actions
  // ============================================================================
  function toggleFavorite(weaponId) {
    const w = weaponById.get(weaponId);
    if (!w) return;
    const nextFav = !isFavorite(weaponId);
    state.favorites[weaponId] = {
      weaponId,
      weaponName: w.name,
      favorited: nextFav,
      updatedAt: new Date().toISOString(),
    };
    savePersistedState();
    if (state.signedIn) {
      showToast(
        nextFav
          ? `★ ${w.name} saved to your Google Drive favorites`
          : `${w.name} removed from favorites`
      );
    } else {
      showToast(
        nextFav
          ? `★ ${w.name} favorited — Sign in with Google to save to Drive`
          : `${w.name} removed from favorites`
      );
    }
    render();
    if (state.activeWeaponId === weaponId) renderDetailModal();
  }

  function updateWeaponNote(weaponId, rawText, { notify = false } = {}) {
    const w = weaponById.get(weaponId);
    if (!w) return;
    const cleaned = String(rawText || '');
    state.notes[weaponId] = {
      weaponId,
      weaponName: w.name,
      text: cleaned,
      updatedAt: new Date().toISOString(),
    };
    savePersistedState();
    if (notify) {
      if (cleaned.trim()) {
        showToast(
          state.signedIn
            ? `Note saved to ${state.user.email}'s Google Drive`
            : 'Note saved locally — Sign in with Google to sync to Drive'
        );
      } else {
        showToast('Note cleared');
      }
    }
    render();
  }

  function getElo(id) {
    if (typeof state.elo[id] === 'number') return state.elo[id];
    const w = weaponById.get(id);
    return w?.overall != null ? 1100 + Math.round(w.overall * 35) : 1200;
  }

  function getRankIndexMap() {
    const map = new Map();
    state.customOrder.forEach((id, idx) => map.set(id, idx));
    return map;
  }

  function escapeHtml(str) {
    if (str == null) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatStat(val) {
    if (val == null || Number.isNaN(val)) return '—';
    return Number(val).toFixed(1);
  }

  function classSilhouetteSvg(weaponClass) {
    const c = (weaponClass || '').toLowerCase();
    if (c.includes('handgun')) {
      return `<svg class="weapon-silhouette" viewBox="0 0 64 36" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13h36l4 4v4H28l-4 11h-9l3-11h-8v-8z"/><path d="M27 21h6"/></svg>`;
    }
    if (c.includes('shotgun')) {
      return `<svg class="weapon-silhouette" viewBox="0 0 64 36" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M4 22l11-5h44v4H22l-9 7H4v-6z"/><path d="M28 21h16v3H28z"/></svg>`;
    }
    if (c.includes('sniper')) {
      return `<svg class="weapon-silhouette" viewBox="0 0 64 36" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 23l12-5h46v3H22l-9 7H3v-5z"/><path d="M24 14h16M27 14v4M37 14v4"/></svg>`;
    }
    if (c.includes('smg')) {
      return `<svg class="weapon-silhouette" viewBox="0 0 64 36" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M12 14h34v6H20l-4 10h-6l3-10h-1v-6z"/><path d="M31 20v11h5V20"/><path d="M46 16h8"/></svg>`;
    }
    if (c.includes('launcher')) {
      return `<svg class="weapon-silhouette" viewBox="0 0 64 36" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M6 16h44l8-3v10l-8-3H6v-4z"/><path d="M24 20v8h6v-8"/></svg>`;
    }
    if (c.includes('melee') || c.includes('throw')) {
      return `<svg class="weapon-silhouette" viewBox="0 0 64 36" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M12 28L48 8l4 4-36 20-4-4z"/></svg>`;
    }
    return `<svg class="weapon-silhouette" viewBox="0 0 64 36" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 22l10-6h43v4H24l-3 9h-5l2-9-9 5H5v-3z"/><path d="M31 20l2 10h5l-2-10"/><path d="M24 13h14"/></svg>`;
  }

  function locationTypeIconSvg(locType) {
    if (locType === 'Gun Store' || locType === 'Exclusive Shop') {
      return `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l2-5h14l2 5"/><path d="M5 9v11h14V9"/><path d="M9 20v-6h6v6"/></svg>`;
    }
    if (locType === 'Illegal Operation') {
      return `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2l8 4v6c0 5-3.5 9-8 10-4.5-1-8-5-8-10V6l8-4z"/></svg>`;
    }
    if (locType === 'Story Mission') {
      return `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15 8.5 22 9.3 17 14 18.2 21 12 17.6 5.8 21 7 14 2 9.3 9 8.5 12 2"/></svg>`;
    }
    return `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>`;
  }

  function renderWeaponMedia(w, extraClass = '') {
    const imgUrl = w.thumbnailUrl || w.imageUrl || '';
    const svg = classSilhouetteSvg(w.weaponClass);
    if (!imgUrl) return svg;
    return `<img src="${escapeHtml(imgUrl)}" alt="${escapeHtml(w.name)}" loading="lazy" class="${extraClass}" onerror="this.style.display='none';this.nextElementSibling.style.display='block';" /><span style="display:none;line-height:0;">${svg}</span>`;
  }

  function getScopedWeapons() {
    return state.gunsOnly ? rawWeapons.filter((w) => w.isFirearm) : rawWeapons;
  }

  function getAvailableClasses() {
    const scoped = getScopedWeapons();
    const order = [
      'Handguns',
      'Assault Rifles',
      'SMG',
      'Shotguns',
      'Sniper Rifles',
      'Tactical Rifles',
      'LMG',
      'Launchers',
      'Melee',
      'Throwable',
    ];
    const counts = new Map();
    for (const w of scoped) counts.set(w.weaponClass, (counts.get(w.weaponClass) || 0) + 1);
    return order.filter((c) => counts.has(c)).map((c) => ({ name: c, count: counts.get(c) }));
  }

  function getFilteredAndSortedWeapons() {
    const rankMap = getRankIndexMap();
    const q = state.searchQuery.trim().toLowerCase();

    const filtered = getScopedWeapons().filter((w) => {
      if (state.selectedClass !== 'All' && w.weaponClass !== state.selectedClass) return false;
      if (state.variantFilter === 'base' && w.isUniqueVariant) return false;
      if (state.variantFilter === 'unique' && !w.isUniqueVariant) return false;
      if (state.variantFilter === 'favorites' && !isFavorite(w.id)) return false;
      if (state.variantFilter === 'notes' && !getNoteText(w.id).trim()) return false;
      if (q) {
        const locs = getFullLocations(w);
        const locHay = locs.map((l) => `${l.name} ${l.area} ${l.detail}`).join(' ');
        const personalNote = getNoteText(w.id);
        const hay = [
          w.name,
          w.manufacturer,
          w.realLife,
          w.weaponClass,
          w.baseModel,
          w.description,
          w.unlock,
          w.locationSummary,
          personalNote,
          locHay,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const dir = state.sortDir === 'asc' ? 1 : -1;
    filtered.sort((a, b) => {
      if (state.sortBy === 'favorites') {
        const fa = isFavorite(a.id) ? 1 : 0;
        const fb = isFavorite(b.id) ? 1 : 0;
        if (fa !== fb) return dir * (fa - fb);
        return (b.overall ?? -1) - (a.overall ?? -1);
      }
      if (state.sortBy === 'name') {
        return dir * a.name.localeCompare(b.name);
      }
      if (state.sortBy === 'myRank') {
        const ra = rankMap.get(a.id) ?? 9999;
        const rb = rankMap.get(b.id) ?? 9999;
        return state.sortDir === 'asc' ? rb - ra : ra - rb;
      }
      if (state.sortBy === 'elo') {
        const ea = getElo(a.id);
        const eb = getElo(b.id);
        if (ea !== eb) return dir * (ea - eb);
        return a.name.localeCompare(b.name);
      }

      const va = a[state.sortBy];
      const vb = b[state.sortBy];
      const aMissing = va == null || Number.isNaN(va);
      const bMissing = vb == null || Number.isNaN(vb);
      if (aMissing && bMissing) return a.name.localeCompare(b.name);
      if (aMissing) return 1;
      if (bMissing) return -1;
      if (va !== vb) return dir * (va - vb);
      const oa = a.overall ?? -1;
      const ob = b.overall ?? -1;
      if (oa !== ob) return ob - oa;
      return a.name.localeCompare(b.name);
    });

    return filtered;
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById('app-toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add('hidden'), 2300);
  }

  function cycleTier(weaponId) {
    const current = state.tiers[weaponId] || null;
    if (!current) state.tiers[weaponId] = 'S';
    else {
      const idx = TIERS.indexOf(current);
      if (idx >= 0 && idx < TIERS.length - 1) state.tiers[weaponId] = TIERS[idx + 1];
      else delete state.tiers[weaponId];
    }
    savePersistedState();
    const w = weaponById.get(weaponId);
    const assigned = state.tiers[weaponId];
    showToast(assigned ? `${w.name} → ${assigned} Tier` : `${w.name} tier cleared`);
    render();
  }

  function setTierExplicit(weaponId, tier) {
    if (!tier) delete state.tiers[weaponId];
    else state.tiers[weaponId] = tier;
    savePersistedState();
    render();
    if (state.activeWeaponId === weaponId) renderDetailModal();
  }

  function moveInCustomOrder(weaponId, delta) {
    const idx = state.customOrder.indexOf(weaponId);
    if (idx < 0) return;
    const target = idx + delta;
    if (target < 0 || target >= state.customOrder.length) return;
    const copy = [...state.customOrder];
    const [item] = copy.splice(idx, 1);
    copy.splice(target, 0, item);
    state.customOrder = copy;
    savePersistedState();
    render();
  }

  function moveToTopRank(weaponId) {
    const idx = state.customOrder.indexOf(weaponId);
    if (idx <= 0) return;
    const copy = [...state.customOrder];
    copy.splice(idx, 1);
    copy.unshift(weaponId);
    state.customOrder = copy;
    savePersistedState();
    const w = weaponById.get(weaponId);
    showToast(`${w.name} pinned to #1`);
    render();
    if (state.activeWeaponId === weaponId) renderDetailModal();
  }

  function applyWeightedAutoRank() {
    const { damage, accuracy, range, handling } = state.weights;
    const totalW = Math.max(1, damage + accuracy + range + handling);

    function score(w) {
      if (w.damage == null && w.accuracy == null && w.range == null && w.handling == null)
        return -1;
      return (
        ((w.damage ?? 0) * damage +
          (w.accuracy ?? 0) * accuracy +
          (w.range ?? 0) * range +
          (w.handling ?? 0) * handling) /
        totalW
      );
    }

    const sorted = [...rawWeapons].sort((a, b) => {
      if (a.isFirearm !== b.isFirearm) return a.isFirearm ? -1 : 1;
      const sa = score(a);
      const sb = score(b);
      if (sb !== sa) return sb - sa;
      return a.name.localeCompare(b.name);
    });

    state.customOrder = sorted.map((w) => w.id);
    const ratedFirearms = sorted.filter((w) => w.isFirearm && score(w) >= 0);
    const n = ratedFirearms.length;
    ratedFirearms.forEach((w, i) => {
      const pct = i / Math.max(1, n);
      if (pct < 0.1) state.tiers[w.id] = 'S';
      else if (pct < 0.3) state.tiers[w.id] = 'A';
      else if (pct < 0.65) state.tiers[w.id] = 'B';
      else if (pct < 0.88) state.tiers[w.id] = 'C';
      else state.tiers[w.id] = 'D';
    });

    savePersistedState();
    showToast('Ranked & tiered all 175 guns by custom weights');
    render();
  }

  function pickNewDuelPair() {
    const pool = getScopedWeapons().filter(
      (w) =>
        (state.selectedClass === 'All' || w.weaponClass === state.selectedClass) &&
        (state.variantFilter === 'all' ||
          state.variantFilter === 'favorites' ||
          state.variantFilter === 'notes' ||
          (state.variantFilter === 'base' ? !w.isUniqueVariant : w.isUniqueVariant))
    );
    if (pool.length < 2) {
      state.duelPair = [null, null];
      return;
    }
    const i = Math.floor(Math.random() * pool.length);
    let j = Math.floor(Math.random() * (pool.length - 1));
    if (j >= i) j += 1;
    state.duelPair = [pool[i].id, pool[j].id];
  }

  function resolveDuel(winnerId) {
    const [idA, idB] = state.duelPair;
    if (!idA || !idB) return;
    if (winnerId != null) {
      const rA = getElo(idA);
      const rB = getElo(idB);
      const eA = 1 / (1 + Math.pow(10, (rB - rA) / 400));
      const eB = 1 - eA;
      const sA = winnerId === idA ? 1 : 0;
      const sB = winnerId === idB ? 1 : 0;
      state.elo[idA] = Math.round(rA + 32 * (sA - eA));
      state.elo[idB] = Math.round(rB + 32 * (sB - eB));
      state.duelCount += 1;

      state.customOrder.sort((x, y) => {
        const wx = weaponById.get(x);
        const wy = weaponById.get(y);
        if (wx.isFirearm !== wy.isFirearm) return wx.isFirearm ? -1 : 1;
        const diff = getElo(y) - getElo(x);
        if (diff !== 0) return diff;
        return (wy.overall ?? -1) - (wx.overall ?? -1);
      });
      savePersistedState();
    }
    pickNewDuelPair();
    render();
  }

  function renderTopBar() {
    const scopedCount = getScopedWeapons().length;
    const labelEl = document.getElementById('brand-scope-count');
    if (labelEl) {
      labelEl.textContent = state.gunsOnly
        ? `${scopedCount} Firearms`
        : `${scopedCount} Total Weapons`;
    }
    const scopeBtn = document.getElementById('toggle-scope-btn');
    if (scopeBtn) {
      scopeBtn.classList.toggle('active', !state.gunsOnly);
      scopeBtn.innerHTML = `<span class="scope-dot"></span>${
        state.gunsOnly ? 'Guns Only' : 'All 208'
      }`;
    }

    const ssoBtn = document.getElementById('top-sso-btn');
    if (ssoBtn) {
      if (state.signedIn && state.user) {
        const initial = String(state.user.displayName || state.user.email || 'G')
          .trim()
          .charAt(0)
          .toUpperCase();
        const shortLabel = String(
          state.user.displayName || state.user.email.split('@')[0] || 'Account'
        ).split(' ')[0];
        ssoBtn.classList.add('signed-in');
        ssoBtn.innerHTML = `
          <span class="sso-avatar">${
            state.user.photoUrl
              ? `<img src="${escapeHtml(state.user.photoUrl)}" alt="" onerror="this.remove();" />`
              : escapeHtml(initial)
          }</span>
          <span class="sso-label-trunc">${escapeHtml(shortLabel)}</span>
          <span class="sso-sync-dot ${state.syncing ? 'syncing' : ''}" title="${
            state.syncing ? 'Syncing to Google Drive...' : 'Synced to Google Drive'
          }"></span>
        `;
      } else {
        ssoBtn.classList.remove('signed-in');
        ssoBtn.innerHTML = `${googleGLogoSvg(14)}<span>${
          state.signingIn ? 'Signing in…' : 'Sign in'
        }</span>`;
      }
    }
  }

  function openSsoModal() {
    state.ssoModalOpen = true;
    renderSsoModal();
  }

  function closeSsoModal() {
    state.ssoModalOpen = false;
    const modal = document.getElementById('sso-modal');
    if (modal) modal.classList.add('hidden');
  }

  function renderSsoModal() {
    const modal = document.getElementById('sso-modal');
    if (!modal || !state.ssoModalOpen) return;
    modal.classList.remove('hidden');

    const favCount = getFavoriteCount();
    const noteCount = getNoteCount();

    if (!state.signedIn) {
      modal.innerHTML = `
        <div class="detail-sheet" role="dialog" aria-modal="true" aria-label="Google Single Sign-On">
          <div class="top-bar" style="margin-bottom:14px;">
            <span class="section-title">Google Account Sync</span>
            <button id="sso-close-btn" class="circle-btn" aria-label="Close">✕</button>
          </div>
          <p class="hero-eyebrow">Zero-Key Single Sign-On</p>
          <h2 class="hero-title" style="font-size:22px;margin-bottom:10px;">Save Favorites &amp; Notes<br/>to <span class="accent-word">Your Drive</span></h2>
          <p style="font-size:13px;color:var(--text-secondary);line-height:1.5;margin-bottom:16px;">
            Sign in with your Google account in one tap — no OAuth keys or setup required. Your personal weapon favorites, notes, and rankings are attached to your login and stored privately in your own Google Drive.
          </p>
          <button id="modal-google-signin-btn" class="google-sso-cta" ${
            state.signingIn ? 'disabled' : ''
          }>
            ${googleGLogoSvg(18)}
            <span>${state.signingIn ? 'Connecting to Google…' : 'Continue with Google'}</span>
          </button>
        </div>
      `;
      document.getElementById('sso-close-btn')?.addEventListener('click', closeSsoModal);
      document
        .getElementById('modal-google-signin-btn')
        ?.addEventListener('click', signInWithGoogle);
      return;
    }

    const initial = String(state.user?.displayName || state.user?.email || 'G')
      .trim()
      .charAt(0)
      .toUpperCase();

    modal.innerHTML = `
      <div class="detail-sheet" role="dialog" aria-modal="true" aria-label="Google Drive Sync Status">
        <div class="top-bar" style="margin-bottom:14px;">
          <span class="section-title">Google Drive Sync</span>
          <button id="sso-close-btn" class="circle-btn" aria-label="Close">✕</button>
        </div>

        <div class="detail-hero-box">
          <div style="display:flex;align-items:center;gap:12px;">
            <span class="sso-avatar" style="width:42px;height:42px;font-size:16px;">
              ${
                state.user?.photoUrl
                  ? `<img src="${escapeHtml(state.user.photoUrl)}" alt="" onerror="this.remove();" />`
                  : escapeHtml(initial)
              }
            </span>
            <div style="min-width:0;flex:1;">
              <div style="font-size:15px;font-weight:700;color:var(--text-primary);">${escapeHtml(
                state.user?.displayName || 'Google User'
              )}</div>
              <div style="font-size:12.5px;color:var(--text-secondary);overflow:hidden;text-overflow:ellipsis;">${escapeHtml(
                state.user?.email || ''
              )}</div>
            </div>
          </div>

          <div class="sso-drive-badge">
            <span class="sso-sync-dot ${state.syncing ? 'syncing' : ''}"></span>
            <span>${
              state.syncing
                ? 'Syncing with your Google Drive…'
                : `Stored in your Google Drive (${DRIVE_ROOT_FOLDER}/${DRIVE_USER_FILE})`
            }</span>
          </div>

          <div class="meta-kv-grid" style="margin-top:12px;">
            <div class="meta-kv-box">
              <span>Saved Favorites</span>
              <strong>★ ${favCount} Items</strong>
            </div>
            <div class="meta-kv-box">
              <span>Personal Notes</span>
              <strong>📝 ${noteCount} Items</strong>
            </div>
          </div>
        </div>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px;">
          <button id="sso-sync-now-btn" class="cta-btn" ${state.syncing ? 'disabled' : ''}>
            ${state.syncing ? 'Syncing…' : 'Sync Now'}
          </button>
          ${
            state.driveWebViewLink
              ? `<a href="${escapeHtml(
                  state.driveWebViewLink
                )}" target="_blank" rel="noopener noreferrer" class="cta-btn secondary" style="text-align:center;text-decoration:none;display:inline-flex;align-items:center;justify-content:center;">Open in Drive ↗</a>`
              : `<button id="sso-view-favs-btn" class="cta-btn secondary">View Favorites</button>`
          }
        </div>
        <button id="sso-signout-btn" class="cta-btn secondary" style="width:100%;">Sign Out</button>
      </div>
    `;

    document.getElementById('sso-close-btn')?.addEventListener('click', closeSsoModal);
    document.getElementById('sso-sync-now-btn')?.addEventListener('click', () => {
      syncWithCloudNow({ pushLocal: true, silent: false });
    });
    document.getElementById('sso-view-favs-btn')?.addEventListener('click', () => {
      closeSsoModal();
      state.variantFilter = 'favorites';
      state.activeTab = 'armory';
      render();
    });
    document.getElementById('sso-signout-btn')?.addEventListener('click', signOutGoogle);
  }

  function renderArmoryTab(container) {
    const items = getFilteredAndSortedWeapons();
    const classes = getAvailableClasses();
    const scoped = getScopedWeapons();
    const favCount = getFavoriteCount();
    const noteCount = getNoteCount();
    const tieredCount = scoped.filter((w) => state.tiers[w.id]).length;
    const topGun = items[0] || null;

    const metricKey = ['damage', 'accuracy', 'range', 'handling'].includes(state.sortBy)
      ? state.sortBy
      : 'overall';

    container.innerHTML = `
      <div class="hero-header">
        <div>
          <p class="hero-eyebrow">Vice City Armory</p>
          <h1 class="hero-title">Sort &amp; Rank<br/>Every <span class="accent-word">Gun</span></h1>
        </div>
      </div>

      <div class="search-sort-pill">
        <span class="search-icon" aria-hidden="true">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>
        </span>
        <input
          id="armory-search-input"
          class="search-input"
          type="search"
          placeholder="Search gun, shop, city, note..."
          value="${escapeHtml(state.searchQuery)}"
          aria-label="Search GTA 6 guns, locations, and notes"
        />
        ${
          state.searchQuery
            ? `<button id="clear-search-btn" class="clear-search-btn" title="Clear search" aria-label="Clear search">✕</button>`
            : ''
        }
        <div class="sort-cluster">
          <div class="sort-select-wrap">
            <select id="armory-sort-select" class="sort-select" aria-label="Sort guns by">
              <option value="overall" ${state.sortBy === 'overall' ? 'selected' : ''}>Overall</option>
              <option value="favorites" ${state.sortBy === 'favorites' ? 'selected' : ''}>Favorites</option>
              <option value="myRank" ${state.sortBy === 'myRank' ? 'selected' : ''}>My Rank</option>
              <option value="damage" ${state.sortBy === 'damage' ? 'selected' : ''}>Damage</option>
              <option value="accuracy" ${state.sortBy === 'accuracy' ? 'selected' : ''}>Accuracy</option>
              <option value="range" ${state.sortBy === 'range' ? 'selected' : ''}>Range</option>
              <option value="handling" ${state.sortBy === 'handling' ? 'selected' : ''}>Handling</option>
              <option value="ammoCapacity" ${state.sortBy === 'ammoCapacity' ? 'selected' : ''}>Capacity</option>
              <option value="priceValue" ${state.sortBy === 'priceValue' ? 'selected' : ''}>Price</option>
              <option value="locationCount" ${state.sortBy === 'locationCount' ? 'selected' : ''}>Locations</option>
              <option value="elo" ${state.sortBy === 'elo' ? 'selected' : ''}>Duel ELO</option>
              <option value="name" ${state.sortBy === 'name' ? 'selected' : ''}>Name</option>
            </select>
            <svg class="sort-chevron" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M6 9l6 6 6-6"/></svg>
          </div>
          <button id="sort-dir-btn" class="sort-dir-btn" title="Toggle sort direction" aria-label="Toggle sort direction">
            ${state.sortDir === 'desc' ? '↓' : '↑'}
          </button>
        </div>
      </div>

      <div class="chip-row" role="tablist" aria-label="Weapon filters">
        <button class="filter-chip ${state.variantFilter === 'favorites' ? 'active' : ''}" data-variant="favorites">★ Favorites (${favCount})</button>
        <button class="filter-chip ${state.variantFilter === 'notes' ? 'active' : ''}" data-variant="notes">📝 Notes (${noteCount})</button>
        <span class="chip-divider"></span>
        <button class="filter-chip ${state.selectedClass === 'All' ? 'active' : ''}" data-class="All">All (${scoped.length})</button>
        ${classes
          .map(
            (c) =>
              `<button class="filter-chip ${state.selectedClass === c.name ? 'active' : ''}" data-class="${escapeHtml(c.name)}">${escapeHtml(c.name)} (${c.count})</button>`
          )
          .join('')}
        <span class="chip-divider"></span>
        <button class="filter-chip ${state.variantFilter === 'base' ? 'active' : ''}" data-variant="base">Base Only</button>
        <button class="filter-chip ${state.variantFilter === 'unique' ? 'active' : ''}" data-variant="unique">Unique Variants</button>
      </div>

      <div class="section-row">
        <span class="section-title">Armory Status</span>
        <button id="reset-filters-link" class="section-link">${
          state.selectedClass !== 'All' || state.variantFilter !== 'all' || state.searchQuery
            ? 'Clear filters'
            : 'Open Tier Board'
        }</button>
      </div>

      <div class="summary-grid">
        <button id="summary-fav-btn" class="summary-card ${state.variantFilter === 'favorites' ? 'active-filter' : ''}">
          <span class="summary-badge">★</span>
          <span class="summary-value">${favCount}</span>
          <span class="summary-label">Favorites</span>
        </button>
        <button id="summary-tiered-btn" class="summary-card">
          <span class="summary-badge subtle">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2l1.1-6.2L3 9.6l6.2-.9L12 3z"/></svg>
          </span>
          <span class="summary-value accent">${tieredCount}</span>
          <span class="summary-label">Tiered Guns</span>
        </button>
        <button id="summary-all-btn" class="summary-card ${state.variantFilter === 'all' && state.selectedClass === 'All' ? 'active-filter' : ''}">
          <span class="summary-badge">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M20 6L9 17l-5-5"/></svg>
          </span>
          <span class="summary-value">${items.length}</span>
          <span class="summary-label">In View</span>
        </button>
      </div>

      ${
        topGun
          ? `
      <div class="section-row">
        <span class="section-title">#1 Leader in View</span>
        <span class="section-link">${escapeHtml(topGun.weaponClass)}</span>
      </div>
      <div class="spotlight-card" id="spotlight-card" data-open-id="${topGun.id}">
        <div class="spotlight-top">
          <div class="spotlight-meta">
            <div class="spotlight-caption">${escapeHtml(topGun.manufacturer || 'Independent')}</div>
            <div class="spotlight-name">${escapeHtml(topGun.name)}</div>
          </div>
          <div style="display:flex;align-items:center;gap:8px;">
            <button class="fav-star-btn ${isFavorite(topGun.id) ? 'active' : ''}" data-toggle-fav="${
              topGun.id
            }" title="Toggle Favorite" aria-label="Favorite ${escapeHtml(topGun.name)}">
              ${isFavorite(topGun.id) ? '★' : '☆'}
            </button>
          </div>
        </div>
        <div class="spotlight-track">
          <span class="track-dot"></span>
          <span class="track-line"></span>
          <span class="track-fill-pill">OVR ${formatStat(topGun.overall)} · DMG ${formatStat(topGun.damage)}</span>
          <span class="track-line"></span>
          <span class="track-dot"></span>
        </div>
        <div class="spotlight-bottom">
          <div class="spotlight-sub">
            Where To Find (${topGun.locationCount})
            <strong>${escapeHtml(topGun.locationSummary)}</strong>
          </div>
          <button class="cta-btn" data-open-id="${topGun.id}">Locations &amp; Notes</button>
        </div>
      </div>`
          : ''
      }

      <div class="section-row">
        <span class="section-title">Weapons (${items.length})</span>
        <span style="font-size:12px;color:var(--text-muted);">Tap card for locations &amp; notes</span>
      </div>

      <div class="weapon-list">
        ${
          items.length === 0
            ? `<div class="empty-state">No items match this filter. Tap <strong>Clear filters</strong> above to reset.</div>`
            : items
                .map((w, idx) => {
                  const tier = state.tiers[w.id] || '';
                  const fav = isFavorite(w.id);
                  const noteTxt = getNoteText(w.id).trim();
                  const scorePrefix =
                    state.sortBy === 'elo'
                      ? getElo(w.id)
                      : state.sortBy === 'locationCount'
                        ? `${w.locationCount} loc`
                        : state.sortBy === 'ammoCapacity' && w.ammoCapacity != null
                          ? `${w.ammoCapacity}r`
                          : state.sortBy === 'priceValue'
                            ? w.price || '—'
                            : `${formatStat(w[metricKey])}`;
                  const subParts = [
                    w.manufacturer || w.weaponClass,
                    w.realLife || (w.baseModel ? `Variant of ${w.baseModel}` : w.weaponType),
                  ].filter(Boolean);
                  return `
                  <article class="weapon-card" data-weapon-id="${w.id}">
                    <span class="rank-num ${idx < 3 ? 'top-three' : ''}">#${idx + 1}</span>
                    <div class="weapon-thumb">
                      ${renderWeaponMedia(w)}
                    </div>
                    <div class="weapon-info">
                      <div class="weapon-title-row">
                        <span class="weapon-name">${escapeHtml(w.name)}</span>
                        ${w.isUniqueVariant ? `<span class="variant-dot" title="Unique Variant"></span>` : ''}
                      </div>
                      <div class="weapon-sub">${escapeHtml(subParts.join(' • '))}</div>
                      <div class="mini-stats">
                        <span>DMG <b>${formatStat(w.damage)}</b></span>
                        <span>ACC <b>${formatStat(w.accuracy)}</b></span>
                        <span>RNG <b>${formatStat(w.range)}</b></span>
                      </div>
                      <div class="loc-inline">
                        ${locationTypeIconSvg('World Spawn')}
                        <span>${escapeHtml(w.locationSummary)}</span>
                      </div>
                      ${
                        noteTxt
                          ? `<div class="note-inline-chip" title="${escapeHtml(noteTxt)}">📝 ${escapeHtml(
                              noteTxt
                            )}</div>`
                          : ''
                      }
                    </div>
                    <div class="weapon-right">
                      <span class="score-pill">${escapeHtml(String(scorePrefix))}</span>
                      <button class="fav-star-btn ${fav ? 'active' : ''}" data-toggle-fav="${
                        w.id
                      }" title="${fav ? 'Remove Favorite' : 'Add Favorite'}" aria-label="Favorite ${escapeHtml(
                        w.name
                      )}">
                        ${fav ? '★' : '☆'}
                      </button>
                      <button class="tier-badge-btn ${tier ? `tier-${tier}` : ''}" data-cycle-tier="${
                        w.id
                      }" title="Assign S/A/B/C/D Tier" aria-label="Set tier for ${escapeHtml(w.name)}">
                        ${tier || '+'}
                      </button>
                    </div>
                  </article>`;
                })
                .join('')
        }
      </div>
    `;

    const searchInput = document.getElementById('armory-search-input');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        const pos = e.target.selectionStart;
        state.searchQuery = e.target.value;
        render();
        const nextInput = document.getElementById('armory-search-input');
        if (nextInput) {
          nextInput.focus();
          try {
            nextInput.setSelectionRange(pos, pos);
          } catch {}
        }
      });
    }

    document.getElementById('clear-search-btn')?.addEventListener('click', () => {
      state.searchQuery = '';
      render();
    });

    document.getElementById('armory-sort-select')?.addEventListener('change', (e) => {
      state.sortBy = e.target.value;
      state.sortDir = state.sortBy === 'name' ? 'asc' : 'desc';
      render();
    });

    document.getElementById('sort-dir-btn')?.addEventListener('click', () => {
      state.sortDir = state.sortDir === 'desc' ? 'asc' : 'desc';
      render();
    });

    container.querySelectorAll('[data-class]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.selectedClass = btn.getAttribute('data-class');
        render();
      });
    });

    container.querySelectorAll('[data-variant]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const v = btn.getAttribute('data-variant');
        state.variantFilter = state.variantFilter === v ? 'all' : v;
        render();
      });
    });

    document.getElementById('reset-filters-link')?.addEventListener('click', () => {
      if (state.selectedClass !== 'All' || state.variantFilter !== 'all' || state.searchQuery) {
        state.selectedClass = 'All';
        state.variantFilter = 'all';
        state.searchQuery = '';
        render();
      } else {
        state.activeTab = 'rankings';
        render();
      }
    });

    document.getElementById('summary-fav-btn')?.addEventListener('click', () => {
      state.variantFilter = state.variantFilter === 'favorites' ? 'all' : 'favorites';
      render();
    });
    document.getElementById('summary-tiered-btn')?.addEventListener('click', () => {
      state.activeTab = 'rankings';
      render();
    });
    document.getElementById('summary-all-btn')?.addEventListener('click', () => {
      state.selectedClass = 'All';
      state.variantFilter = 'all';
      state.searchQuery = '';
      render();
    });

    container.querySelectorAll('[data-toggle-fav]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleFavorite(Number(btn.getAttribute('data-toggle-fav')));
      });
    });

    container.querySelectorAll('[data-cycle-tier]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        cycleTier(Number(btn.getAttribute('data-cycle-tier')));
      });
    });

    container.querySelectorAll('[data-weapon-id], [data-open-id]').forEach((el) => {
      el.addEventListener('click', (e) => {
        if (e.target.closest('[data-cycle-tier], [data-toggle-fav]')) return;
        const id = Number(el.getAttribute('data-weapon-id') || el.getAttribute('data-open-id'));
        if (id) openDetailModal(id);
      });
    });
  }

  function renderRankingsTab(container) {
    const scopedIds = new Set(getScopedWeapons().map((w) => w.id));
    const orderedWeapons = state.customOrder
      .filter((id) => scopedIds.has(id))
      .map((id) => weaponById.get(id))
      .filter(Boolean)
      .filter((w) => state.selectedClass === 'All' || w.weaponClass === state.selectedClass);

    const classes = getAvailableClasses();

    container.innerHTML = `
      <div class="hero-header">
        <div>
          <p class="hero-eyebrow">Personal Loadout</p>
          <h1 class="hero-title">Your Gun<br/><span class="accent-word">Rankings</span></h1>
        </div>
        <button id="toggle-weights-btn" class="cta-btn secondary">${
          state.showWeights ? 'Hide Formula' : 'Auto-Formula'
        }</button>
      </div>

      ${
        state.showWeights
          ? `
      <div class="weights-card">
        <div class="section-row" style="margin-bottom:4px;">
          <span class="section-title">Custom Playstyle Formula</span>
          <span style="font-size:12px;color:var(--text-secondary);">Auto-ranks &amp; tiers all guns</span>
        </div>
        <div class="slider-grid">
          <div class="slider-item">
            <label><span>Damage</span><span id="w-dmg-val">${state.weights.damage}%</span></label>
            <input id="w-dmg" type="range" min="0" max="100" value="${state.weights.damage}" />
          </div>
          <div class="slider-item">
            <label><span>Accuracy</span><span id="w-acc-val">${state.weights.accuracy}%</span></label>
            <input id="w-acc" type="range" min="0" max="100" value="${state.weights.accuracy}" />
          </div>
          <div class="slider-item">
            <label><span>Range</span><span id="w-rng-val">${state.weights.range}%</span></label>
            <input id="w-rng" type="range" min="0" max="100" value="${state.weights.range}" />
          </div>
          <div class="slider-item">
            <label><span>Handling</span><span id="w-hnd-val">${state.weights.handling}%</span></label>
            <input id="w-hnd" type="range" min="0" max="100" value="${state.weights.handling}" />
          </div>
        </div>
        <button id="apply-weights-btn" class="cta-btn" style="width:100%;">Apply Formula to Order &amp; S–D Tiers</button>
      </div>`
          : ''
      }

      <div class="chip-row">
        <button class="filter-chip ${state.rankSubView === 'tiers' ? 'active' : ''}" data-subview="tiers">Tier Board (S–D)</button>
        <button class="filter-chip ${state.rankSubView === 'ordered' ? 'active' : ''}" data-subview="ordered">Ordered List (#1–#${orderedWeapons.length})</button>
        <span class="chip-divider"></span>
        <button class="filter-chip ${state.selectedClass === 'All' ? 'active' : ''}" data-rclass="All">All Classes</button>
        ${classes
          .map(
            (c) =>
              `<button class="filter-chip ${state.selectedClass === c.name ? 'active' : ''}" data-rclass="${escapeHtml(c.name)}">${escapeHtml(c.name)}</button>`
          )
          .join('')}
      </div>

      ${
        state.rankSubView === 'tiers'
          ? TIERS.map((t) => {
              const inTier = orderedWeapons.filter((w) => state.tiers[w.id] === t);
              return `
              <section class="tier-group">
                <div class="tier-group-header">
                  <div class="tier-label-pill">
                    <span class="tier-badge-btn tier-${t}" style="pointer-events:none;">${t}</span>
                    <span>${
                      t === 'S'
                        ? 'Apex / Meta'
                        : t === 'A'
                          ? 'Top Contenders'
                          : t === 'B'
                            ? 'Reliable'
                            : t === 'C'
                              ? 'Situational'
                              : 'Low Priority'
                    }</span>
                  </div>
                  <span style="font-size:12px;color:var(--text-secondary);">${inTier.length}</span>
                </div>
                ${
                  inTier.length === 0
                    ? `<p style="font-size:12px;color:var(--text-muted);">No guns assigned yet — tap <strong>Auto-Formula</strong> above or tap <strong>+</strong> on any gun in the Armory.</p>`
                    : `<div class="tier-chip-grid">
                        ${inTier
                          .map(
                            (w) => `
                          <button class="tier-gun-pill" data-open-id="${w.id}">
                            <span>${isFavorite(w.id) ? '★ ' : ''}${escapeHtml(w.name)}</span>
                            <small>${formatStat(w.overall)}</small>
                          </button>`
                          )
                          .join('')}
                      </div>`
                }
              </section>`;
            }).join('')
          : `<div class="weapon-list">
              ${orderedWeapons
                .map((w, idx) => {
                  const tier = state.tiers[w.id] || '';
                  return `
                  <article class="weapon-card" data-open-id="${w.id}">
                    <span class="rank-num ${idx < 3 ? 'top-three' : ''}">#${idx + 1}</span>
                    <div class="weapon-thumb">${renderWeaponMedia(w)}</div>
                    <div class="weapon-info">
                      <div class="weapon-title-row">
                        <span class="weapon-name">${escapeHtml(w.name)}</span>
                      </div>
                      <div class="weapon-sub">${escapeHtml(w.weaponClass)} • OVR ${formatStat(w.overall)} • ${escapeHtml(w.locationSummary)}</div>
                    </div>
                    <div class="weapon-right">
                      <button class="fav-star-btn ${isFavorite(w.id) ? 'active' : ''}" data-toggle-fav="${
                        w.id
                      }">${isFavorite(w.id) ? '★' : '☆'}</button>
                      <button class="tier-badge-btn ${tier ? `tier-${tier}` : ''}" data-cycle-tier="${w.id}">${tier || '+'}</button>
                      <div class="reorder-controls">
                        <button class="mini-move-btn" data-move-up="${w.id}" title="Move up">▲</button>
                        <button class="mini-move-btn" data-move-down="${w.id}" title="Move down">▼</button>
                      </div>
                    </div>
                  </article>`;
                })
                .join('')}
            </div>`
      }
    `;

    document.getElementById('toggle-weights-btn')?.addEventListener('click', () => {
      state.showWeights = !state.showWeights;
      render();
    });

    ['dmg', 'acc', 'rng', 'hnd'].forEach((short) => {
      const keyMap = { dmg: 'damage', acc: 'accuracy', rng: 'range', hnd: 'handling' };
      const inp = document.getElementById(`w-${short}`);
      if (inp) {
        inp.addEventListener('input', (e) => {
          state.weights[keyMap[short]] = Number(e.target.value);
          const lbl = document.getElementById(`w-${short}-val`);
          if (lbl) lbl.textContent = `${e.target.value}%`;
        });
      }
    });

    document.getElementById('apply-weights-btn')?.addEventListener('click', applyWeightedAutoRank);

    container.querySelectorAll('[data-subview]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.rankSubView = btn.getAttribute('data-subview');
        render();
      });
    });

    container.querySelectorAll('[data-rclass]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.selectedClass = btn.getAttribute('data-rclass');
        render();
      });
    });

    container.querySelectorAll('[data-toggle-fav]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleFavorite(Number(btn.getAttribute('data-toggle-fav')));
      });
    });

    container.querySelectorAll('[data-cycle-tier]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        cycleTier(Number(btn.getAttribute('data-cycle-tier')));
      });
    });

    container.querySelectorAll('[data-move-up]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        moveInCustomOrder(Number(btn.getAttribute('data-move-up')), -1);
      });
    });

    container.querySelectorAll('[data-move-down]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        moveInCustomOrder(Number(btn.getAttribute('data-move-down')), 1);
      });
    });

    container.querySelectorAll('[data-open-id]').forEach((el) => {
      el.addEventListener('click', (e) => {
        if (e.target.closest('[data-cycle-tier], [data-toggle-fav], [data-move-up], [data-move-down]'))
          return;
        openDetailModal(Number(el.getAttribute('data-open-id')));
      });
    });
  }

  function renderDuelTab(container) {
    if (!state.duelPair[0] || !state.duelPair[1]) pickNewDuelPair();
    const wA = weaponById.get(state.duelPair[0]);
    const wB = weaponById.get(state.duelPair[1]);
    const classes = getAvailableClasses();
    const eloLeaders = [...getScopedWeapons()]
      .sort((a, b) => getElo(b.id) - getElo(a.id))
      .slice(0, 5);

    container.innerHTML = `
      <div class="hero-header">
        <div>
          <p class="hero-eyebrow">${state.duelCount} Duels Completed</p>
          <h1 class="hero-title">1v1 Gun<br/><span class="accent-word">Rank Duel</span></h1>
        </div>
        <button id="skip-duel-btn" class="cta-btn secondary">Skip Pair</button>
      </div>

      <div class="chip-row">
        <button class="filter-chip ${state.selectedClass === 'All' ? 'active' : ''}" data-dclass="All">All Guns</button>
        ${classes
          .map(
            (c) =>
              `<button class="filter-chip ${state.selectedClass === c.name ? 'active' : ''}" data-dclass="${escapeHtml(c.name)}">${escapeHtml(c.name)}</button>`
          )
          .join('')}
      </div>

      ${
        !wA || !wB
          ? `<div class="empty-state">Select a class with at least 2 guns to duel.</div>`
          : `
      <p style="font-size:12.5px;color:var(--text-secondary);margin-bottom:11px;">Tap the gun you rank higher — ELO ratings update your personal order automatically.</p>
      <div class="duel-arena">
        ${[wA, wB]
          .map(
            (w) => `
          <button class="duel-card" data-duel-pick="${w.id}">
            <div style="display:flex;justify-content:space-between;align-items:center;width:100%;">
              <span style="font-size:12px;color:var(--text-secondary);">${escapeHtml(w.weaponClass)}</span>
              <span class="duel-elo">ELO ${getElo(w.id)}</span>
            </div>
            <div class="duel-media">${renderWeaponMedia(w)}</div>
            <div>
              <div class="weapon-name" style="font-size:15.5px;">${escapeHtml(w.name)}</div>
              <div class="weapon-sub" style="margin-top:2px;">${escapeHtml(w.locationSummary)}</div>
            </div>
            <div class="stat-bars" style="width:100%;">
              ${[
                ['Damage', w.damage],
                ['Accuracy', w.accuracy],
                ['Range', w.range],
                ['Handling', w.handling],
              ]
                .map(
                  ([lbl, val]) => `
                <div class="stat-bar-row">
                  <span class="stat-bar-label">${lbl}</span>
                  <div class="stat-bar-track"><div class="stat-bar-fill" style="width:${Math.min(100, Math.max(0, (val ?? 0) * 10))}%"></div></div>
                  <span class="stat-bar-num">${formatStat(val)}</span>
                </div>`
                )
                .join('')}
            </div>
            <span class="cta-btn" style="width:100%;text-align:center;margin-top:2px;">Choose ${escapeHtml(w.name)}</span>
          </button>`
          )
          .join('')}
      </div>`
      }

      <div class="section-row" style="margin-top:18px;">
        <span class="section-title">Duel ELO Top 5</span>
        <button id="view-full-elo-btn" class="section-link">Sort Armory by ELO</button>
      </div>
      <div class="weapon-list">
        ${eloLeaders
          .map(
            (w, idx) => `
          <article class="weapon-card" data-open-id="${w.id}">
            <span class="rank-num ${idx < 3 ? 'top-three' : ''}">#${idx + 1}</span>
            <div class="weapon-thumb">${renderWeaponMedia(w)}</div>
            <div class="weapon-info">
              <div class="weapon-name">${escapeHtml(w.name)}</div>
              <div class="weapon-sub">${escapeHtml(w.weaponClass)} • ${escapeHtml(w.locationSummary)}</div>
            </div>
            <span class="score-pill">${getElo(w.id)}</span>
          </article>`
          )
          .join('')}
      </div>
    `;

    document.getElementById('skip-duel-btn')?.addEventListener('click', () => resolveDuel(null));
    container.querySelectorAll('[data-dclass]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.selectedClass = btn.getAttribute('data-dclass');
        pickNewDuelPair();
        render();
      });
    });
    container.querySelectorAll('[data-duel-pick]').forEach((btn) => {
      btn.addEventListener('click', () =>
        resolveDuel(Number(btn.getAttribute('data-duel-pick')))
      );
    });
    document.getElementById('view-full-elo-btn')?.addEventListener('click', () => {
      state.sortBy = 'elo';
      state.sortDir = 'desc';
      state.activeTab = 'armory';
      render();
    });
    container.querySelectorAll('[data-open-id]').forEach((el) => {
      el.addEventListener('click', () => openDetailModal(Number(el.getAttribute('data-open-id'))));
    });
  }

  function renderSummaryTab(container) {
    const rankMap = getRankIndexMap();
    const firearms = rawWeapons.filter((w) => w.isFirearm);
    const sortedPersonal = [...firearms].sort(
      (a, b) => (rankMap.get(a.id) ?? 999) - (rankMap.get(b.id) ?? 999)
    );
    const topOne = sortedPersonal[0];

    const firearmClasses = [
      'Handguns',
      'Assault Rifles',
      'SMG',
      'Shotguns',
      'Sniper Rifles',
      'Tactical Rifles',
      'LMG',
      'Launchers',
    ];

    const bestByClass = firearmClasses
      .map((cls) => {
        const match = sortedPersonal.find((w) => w.weaponClass === cls);
        return match ? { cls, weapon: match } : null;
      })
      .filter(Boolean);

    const favWeapons = rawWeapons.filter((w) => isFavorite(w.id));
    const notedWeapons = rawWeapons.filter((w) => getNoteText(w.id).trim().length > 0);
    const savedPersonalItems = rawWeapons.filter(
      (w) => isFavorite(w.id) || getNoteText(w.id).trim().length > 0
    );

    const initial = String(state.user?.displayName || state.user?.email || 'G')
      .trim()
      .charAt(0)
      .toUpperCase();

    container.innerHTML = `
      <div class="hero-header">
        <div>
          <p class="hero-eyebrow">Account &amp; Loadout</p>
          <h1 class="hero-title">Cloud Sync &amp;<br/><span class="accent-word">Best In Class</span></h1>
        </div>
      </div>

      <div class="sso-account-card">
        ${
          state.signedIn && state.user
            ? `
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;">
            <div style="display:flex;align-items:center;gap:11px;min-width:0;">
              <span class="sso-avatar" style="width:38px;height:38px;font-size:15px;">
                ${
                  state.user.photoUrl
                    ? `<img src="${escapeHtml(state.user.photoUrl)}" alt="" onerror="this.remove();" />`
                    : escapeHtml(initial)
                }
              </span>
              <div style="min-width:0;">
                <div style="font-size:14.5px;font-weight:700;color:var(--text-primary);">${escapeHtml(
                  state.user.displayName || 'Google User'
                )}</div>
                <div style="font-size:12px;color:var(--text-secondary);overflow:hidden;text-overflow:ellipsis;">${escapeHtml(
                  state.user.email || ''
                )}</div>
              </div>
            </div>
            <div style="display:flex;gap:6px;flex-shrink:0;">
              <button id="summary-sync-btn" class="cta-btn secondary" style="padding:7px 11px;font-size:12px;">${
                state.syncing ? 'Syncing…' : 'Sync'
              }</button>
              <button id="summary-signout-btn" class="cta-btn secondary" style="padding:7px 11px;font-size:12px;">Sign Out</button>
            </div>
          </div>
          <div class="sso-drive-badge">
            <span class="sso-sync-dot ${state.syncing ? 'syncing' : ''}"></span>
            <span>Synced to your Google Drive • ${DRIVE_ROOT_FOLDER}/${DRIVE_USER_FILE}</span>
          </div>
          ${
            state.driveWebViewLink
              ? `<div style="margin-top:8px;"><a href="${escapeHtml(
                  state.driveWebViewLink
                )}" target="_blank" rel="noopener noreferrer" class="section-link" style="font-size:12px;">Open saved data file in Google Drive ↗</a></div>`
              : ''
          }
        `
            : `
          <div style="margin-bottom:11px;">
            <div style="font-size:14.5px;font-weight:700;color:var(--text-primary);">Google Drive Sync</div>
            <p style="font-size:12.5px;color:var(--text-secondary);margin-top:3px;line-height:1.45;">
              Sign in with Google (zero keys required) to attach your Favorites &amp; Notes to your login and store them in your personal Google Drive.
            </p>
          </div>
          <button id="summary-signin-btn" class="google-sso-cta" ${
            state.signingIn ? 'disabled' : ''
          }>
            ${googleGLogoSvg(17)}
            <span>${state.signingIn ? 'Connecting to Google…' : 'Sign in with Google'}</span>
          </button>
        `
        }
      </div>

      <div class="summary-grid">
        <div class="summary-card">
          <span class="summary-badge">★</span>
          <span class="summary-value accent">${favWeapons.length}</span>
          <span class="summary-label">Favorites</span>
        </div>
        <div class="summary-card">
          <span class="summary-badge subtle">📝</span>
          <span class="summary-value">${notedWeapons.length}</span>
          <span class="summary-label">Notes</span>
        </div>
        <div class="summary-card">
          <span class="summary-badge">⚔</span>
          <span class="summary-value">${state.duelCount}</span>
          <span class="summary-label">Duels</span>
        </div>
      </div>

      <div class="section-row">
        <span class="section-title">My Favorites &amp; Notes (${savedPersonalItems.length})</span>
      </div>
      ${
        savedPersonalItems.length === 0
          ? `<div class="empty-state" style="padding:18px 14px;margin-bottom:16px;">Tap <strong>☆</strong> on any gun or open a weapon to write personal loadout notes${
              state.signedIn ? ' — saved automatically to your Google Drive.' : '.'
            }</div>`
          : `<div class="weapon-list" style="margin-bottom:18px;">
              ${savedPersonalItems
                .map((w) => {
                  const note = getNoteText(w.id).trim();
                  return `
                  <article class="weapon-card" data-open-id="${w.id}">
                    <div class="weapon-thumb">${renderWeaponMedia(w)}</div>
                    <div class="weapon-info">
                      <div class="weapon-title-row">
                        <span class="weapon-name">${escapeHtml(w.name)}</span>
                      </div>
                      <div class="weapon-sub">${escapeHtml(w.weaponClass)} • ${escapeHtml(w.locationSummary)}</div>
                      ${
                        note
                          ? `<div class="note-inline-chip">📝 ${escapeHtml(note)}</div>`
                          : ''
                      }
                    </div>
                    <button class="fav-star-btn ${isFavorite(w.id) ? 'active' : ''}" data-toggle-fav="${
                      w.id
                    }">${isFavorite(w.id) ? '★' : '☆'}</button>
                  </article>`;
                })
                .join('')}
            </div>`
      }

      ${
        topOne
          ? `
      <div class="spotlight-card" data-open-id="${topOne.id}" style="cursor:pointer;">
        <div class="spotlight-caption" style="color:var(--accent);font-weight:600;">#1 Personal Overall Gun</div>
        <div class="spotlight-name" style="font-size:19px;margin:3px 0 6px;">${escapeHtml(topOne.name)}</div>
        <div class="weapon-sub">${escapeHtml(
          [topOne.weaponClass, topOne.manufacturer, topOne.locationSummary].filter(Boolean).join(' • ')
        )}</div>
      </div>`
          : ''
      }

      <div class="section-row">
        <span class="section-title">#1 Per Firearm Class</span>
      </div>
      <div class="weapon-list" style="margin-bottom:18px;">
        ${bestByClass
          .map(
            ({ cls, weapon }) => `
          <article class="weapon-card" data-open-id="${weapon.id}">
            <div class="weapon-thumb">${renderWeaponMedia(weapon)}</div>
            <div class="weapon-info">
              <div style="font-size:12px;color:var(--accent);font-weight:600;">${escapeHtml(cls)}</div>
              <div class="weapon-name">${escapeHtml(weapon.name)}</div>
              <div class="weapon-sub">${escapeHtml(weapon.locationSummary)}</div>
            </div>
            <span class="score-pill">${formatStat(weapon.overall)}</span>
          </article>`
          )
          .join('')}
      </div>

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
        <button id="copy-ranking-btn" class="cta-btn">Copy Top 10 List</button>
        <button id="reset-all-btn" class="cta-btn secondary">Reset Rankings</button>
      </div>
    `;

    document.getElementById('summary-signin-btn')?.addEventListener('click', signInWithGoogle);
    document.getElementById('summary-sync-btn')?.addEventListener('click', () => {
      syncWithCloudNow({ pushLocal: true, silent: false });
    });
    document.getElementById('summary-signout-btn')?.addEventListener('click', signOutGoogle);

    container.querySelectorAll('[data-toggle-fav]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleFavorite(Number(btn.getAttribute('data-toggle-fav')));
      });
    });

    container.querySelectorAll('[data-open-id]').forEach((el) => {
      el.addEventListener('click', (e) => {
        if (e.target.closest('[data-toggle-fav]')) return;
        openDetailModal(Number(el.getAttribute('data-open-id')));
      });
    });

    document.getElementById('copy-ranking-btn')?.addEventListener('click', async () => {
      const lines = sortedPersonal.slice(0, 10).map((w, i) => {
        const t = state.tiers[w.id] ? ` [${state.tiers[w.id]}]` : '';
        return `${i + 1}. ${w.name}${t} — ${w.weaponClass} (OVR ${formatStat(w.overall)})`;
      });
      const text = `GTA 6 Top 10 Guns:\n${lines.join('\n')}`;
      try {
        await navigator.clipboard.writeText(text);
        showToast('Copied Top 10 guns to clipboard');
      } catch {
        showToast('Top 10 ready');
      }
    });

    document.getElementById('reset-all-btn')?.addEventListener('click', () => {
      state.tiers = {};
      state.elo = {};
      state.duelCount = 0;
      state.customOrder = [...defaultOrder];
      savePersistedState();
      showToast('Rankings reset to GTABase default stats');
      render();
    });
  }

  function renderLocationRow(loc, indexLabel) {
    const subBits = [loc.type, loc.area, loc.badge].filter(Boolean);
    return `
      <div class="loc-row">
        <span class="loc-pin-orb" aria-hidden="true">${locationTypeIconSvg(loc.type)}</span>
        <div class="loc-body">
          <div class="loc-title">${indexLabel ? `${indexLabel}. ` : ''}${escapeHtml(loc.name)}</div>
          <div class="loc-sub">${escapeHtml(subBits.join(' • '))}</div>
          ${loc.detail ? `<p class="loc-desc">${escapeHtml(loc.detail)}</p>` : ''}
        </div>
        ${
          loc.mapUrl
            ? `<a href="${escapeHtml(loc.mapUrl)}" target="_blank" rel="noopener noreferrer" class="loc-action-btn" title="View pin on GTA 6 Map">Map ↗</a>`
            : ''
        }
      </div>
    `;
  }

  function openDetailModal(weaponId) {
    state.activeWeaponId = weaponId;
    renderDetailModal();
  }

  function closeDetailModal() {
    state.activeWeaponId = null;
    const modal = document.getElementById('detail-modal');
    if (modal) modal.classList.add('hidden');
  }

  function renderDetailModal() {
    const modal = document.getElementById('detail-modal');
    if (!modal) return;
    const w = weaponById.get(state.activeWeaponId);
    if (!w) {
      modal.classList.add('hidden');
      return;
    }

    const tier = state.tiers[w.id] || '';
    const fav = isFavorite(w.id);
    const currentNote = getNoteText(w.id);
    const personalRank = state.customOrder.indexOf(w.id) + 1;
    const allLocs = getFullLocations(w);
    const worldOrExclusive = allLocs.filter((l) => l.type !== 'Gun Store');
    const standardStores = allLocs.filter((l) => l.type === 'Gun Store');

    modal.classList.remove('hidden');
    modal.innerHTML = `
      <div class="detail-sheet" role="dialog" aria-modal="true" aria-label="${escapeHtml(w.name)} details and locations">
        <div class="top-bar" style="margin-bottom:14px;">
          <button id="detail-back-btn" class="circle-btn" aria-label="Close details">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M15 18l-6-6 6-6"/></svg>
          </button>
          <div style="display:flex;gap:8px;align-items:center;">
            <button id="detail-fav-btn" class="fav-star-btn ${fav ? 'active' : ''}" style="width:auto;padding:0 11px;gap:5px;font-size:12.5px;font-weight:600;" title="Save to Favorites">
              <span>${fav ? '★' : '☆'}</span>
              <span>${fav ? 'Favorited' : 'Favorite'}</span>
            </button>
            <button id="detail-pin-top-btn" class="cta-btn secondary" style="padding:7px 12px;font-size:12px;">Pin #1 (#${personalRank})</button>
            ${
              w.url
                ? `<a href="${escapeHtml(w.url)}" target="_blank" rel="noopener noreferrer" class="circle-btn" title="Open on GTABase" aria-label="Open on GTABase">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M7 17L17 7M9 7h8v8"/></svg>
                  </a>`
                : ''
            }
          </div>
        </div>

        <p class="hero-eyebrow">${escapeHtml([w.weaponClass, w.manufacturer].filter(Boolean).join(' • '))}</p>
        <h2 class="hero-title" style="font-size:24px;margin-bottom:12px;">${escapeHtml(w.name)}</h2>

        <div class="detail-hero-box">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <div>
              <span style="font-size:12px;color:var(--text-secondary);">Based On (Real Life)</span>
              <div style="font-size:14px;font-weight:600;">${escapeHtml(w.realLife || w.baseModel || 'Original Design')}</div>
            </div>
            <div style="text-align:right;">
              <span style="font-size:12px;color:var(--text-secondary);">Overall</span>
              <div style="font-size:16px;font-weight:700;color:var(--accent);">★ ${formatStat(w.overall)}</div>
            </div>
          </div>

          <div class="detail-art">
            ${renderWeaponMedia(w)}
          </div>

          ${
            w.description
              ? `<p style="font-size:12.5px;color:var(--text-secondary);line-height:1.45;margin-bottom:12px;">"${escapeHtml(w.description)}"</p>`
              : ''
          }

          <div class="stat-bars">
            ${[
              ['Damage', w.damage],
              ['Accuracy', w.accuracy],
              ['Range', w.range],
              ['Handling', w.handling],
              ['Overall', w.overall],
            ]
              .map(
                ([lbl, val]) => `
              <div class="stat-bar-row">
                <span class="stat-bar-label">${lbl}</span>
                <div class="stat-bar-track"><div class="stat-bar-fill" style="width:${Math.min(100, Math.max(0, (val ?? 0) * 10))}%"></div></div>
                <span class="stat-bar-num">${formatStat(val)}</span>
              </div>`
              )
              .join('')}
          </div>
        </div>

        <!-- Personal Notes Attached to Google Login & Stored in Google Drive -->
        <div class="detail-hero-box">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
            <span class="section-title">Personal Notes</span>
            ${
              state.signedIn && state.user
                ? `<span style="font-size:11.5px;color:#24d17e;font-weight:600;">● Synced to ${escapeHtml(
                    state.user.email
                  )}'s Drive</span>`
                : `<button id="detail-note-signin-btn" class="section-link" style="font-size:11.5px;">Sign in with Google to save to Drive</button>`
            }
          </div>
          <textarea
            id="detail-note-textarea"
            class="note-editor-area"
            placeholder="Write loadout notes, best attachments, or spawn reminders for ${escapeHtml(w.name)}..."
          >${escapeHtml(currentNote)}</textarea>
          <div class="note-actions-row">
            <span id="detail-note-status" style="font-size:11.5px;color:var(--text-muted);">${
              currentNote.trim()
                ? state.signedIn
                  ? 'Saved to your Google Drive'
                  : 'Saved in local session'
                : 'Auto-saves as you type'
            }</span>
            <div style="display:flex;gap:8px;">
              ${
                currentNote.trim()
                  ? `<button id="detail-clear-note-btn" class="cta-btn secondary" style="padding:6px 11px;font-size:12px;">Clear</button>`
                  : ''
              }
              <button id="detail-save-note-btn" class="cta-btn" style="padding:6px 13px;font-size:12px;">Save Note</button>
            </div>
          </div>
        </div>

        <!-- Screen 3 Style "Every Location Found" Section -->
        <div class="detail-hero-box">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span class="section-title">Every Location Found (${allLocs.length})</span>
            <span style="font-size:12px;color:var(--accent);font-weight:600;">${escapeHtml(w.locationSummary)}</span>
          </div>

          <div class="loc-list">
            ${
              worldOrExclusive.length > 0
                ? `${
                    standardStores.length > 0
                      ? `<div class="loc-group-label">Open-World Spawns &amp; Special Locations (${worldOrExclusive.length})</div>`
                      : ''
                  }${worldOrExclusive.map((loc, idx) => renderLocationRow(loc, idx + 1)).join('')}`
                : ''
            }
            ${
              standardStores.length > 0
                ? `<div class="loc-group-label">Ammu-Nation &amp; Gun Stores (${standardStores.length})</div>
                   ${standardStores.map((loc, idx) => renderLocationRow(loc, worldOrExclusive.length + idx + 1)).join('')}`
                : ''
            }
          </div>
        </div>

        <div class="detail-hero-box">
          <span style="font-size:12px;color:var(--text-secondary);font-weight:500;">Your Tier Assignment</span>
          <div class="tier-selector-row">
            ${TIERS.map(
              (t) =>
                `<button class="tier-pick-btn ${tier === t ? 'selected' : ''}" data-set-tier="${t}">${t}</button>`
            ).join('')}
            <button class="tier-pick-btn ${!tier ? 'selected' : ''}" data-set-tier="">—</button>
          </div>
        </div>

        <div class="meta-kv-grid">
          <div class="meta-kv-box">
            <span>Story Mode Price</span>
            <strong>${escapeHtml(w.price || 'Found / Looted')}</strong>
          </div>
          <div class="meta-kv-box">
            <span>Ammo Capacity</span>
            <strong>${w.ammoCapacity != null ? `${w.ammoCapacity} rounds` : 'N/A'}</strong>
          </div>
          <div class="meta-kv-box">
            <span>Weapon Type</span>
            <strong>${escapeHtml(w.weaponType)}</strong>
          </div>
          <div class="meta-kv-box">
            <span>Customization</span>
            <strong>${escapeHtml(w.modifications || 'Standard')}</strong>
          </div>
        </div>

        ${
          w.variants && w.variants.length
            ? `<div class="detail-hero-box" style="margin-bottom:0;">
                <span style="font-size:12px;color:var(--text-secondary);">Known Variants (${w.variants.length})</span>
                <p style="font-size:12px;color:var(--text-primary);margin-top:2px;">${escapeHtml(w.variants.join(', '))}</p>
              </div>`
            : ''
        }
      </div>
    `;

    document.getElementById('detail-back-btn')?.addEventListener('click', closeDetailModal);
    document.getElementById('detail-fav-btn')?.addEventListener('click', () => toggleFavorite(w.id));
    document.getElementById('detail-pin-top-btn')?.addEventListener('click', () => moveToTopRank(w.id));
    document.getElementById('detail-note-signin-btn')?.addEventListener('click', signInWithGoogle);

    let noteTypingTimer = null;
    const noteArea = document.getElementById('detail-note-textarea');
    const noteStatus = document.getElementById('detail-note-status');
    if (noteArea) {
      noteArea.addEventListener('input', () => {
        if (noteStatus) noteStatus.textContent = 'Saving…';
        clearTimeout(noteTypingTimer);
        noteTypingTimer = setTimeout(() => {
          updateWeaponNote(w.id, noteArea.value, { notify: false });
          if (noteStatus) {
            noteStatus.textContent = state.signedIn
              ? 'Saved to your Google Drive'
              : 'Saved in local session';
          }
        }, 420);
      });
    }

    document.getElementById('detail-save-note-btn')?.addEventListener('click', () => {
      if (!noteArea) return;
      updateWeaponNote(w.id, noteArea.value, { notify: true });
      renderDetailModal();
    });

    document.getElementById('detail-clear-note-btn')?.addEventListener('click', () => {
      updateWeaponNote(w.id, '', { notify: true });
      renderDetailModal();
    });

    modal.querySelectorAll('[data-set-tier]').forEach((btn) => {
      btn.addEventListener('click', () =>
        setTierExplicit(w.id, btn.getAttribute('data-set-tier'))
      );
    });
  }

  function renderDock() {
    document.querySelectorAll('[data-dock-tab]').forEach((btn) => {
      const tab = btn.getAttribute('data-dock-tab');
      btn.classList.toggle('active', tab === state.activeTab);
    });
  }

  function render() {
    renderTopBar();
    renderDock();
    const main = document.getElementById('main-view');
    if (!main) return;
    if (state.activeTab === 'armory') renderArmoryTab(main);
    else if (state.activeTab === 'rankings') renderRankingsTab(main);
    else if (state.activeTab === 'duel') renderDuelTab(main);
    else renderSummaryTab(main);
  }

  document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('toggle-scope-btn')?.addEventListener('click', () => {
      state.gunsOnly = !state.gunsOnly;
      if (state.gunsOnly && (state.selectedClass === 'Melee' || state.selectedClass === 'Throwable')) {
        state.selectedClass = 'All';
      }
      pickNewDuelPair();
      render();
    });

    document.getElementById('top-sso-btn')?.addEventListener('click', () => {
      if (state.signedIn) openSsoModal();
      else signInWithGoogle();
    });

    document.querySelectorAll('[data-dock-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.activeTab = btn.getAttribute('data-dock-tab');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        render();
      });
    });

    const modal = document.getElementById('detail-modal');
    if (modal) {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) closeDetailModal();
      });
    }

    const ssoModal = document.getElementById('sso-modal');
    if (ssoModal) {
      ssoModal.addEventListener('click', (e) => {
        if (e.target === ssoModal) closeSsoModal();
      });
    }

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (state.ssoModalOpen) closeSsoModal();
        else if (state.activeWeaponId != null) closeDetailModal();
      }
    });

    window.addEventListener('focus', () => {
      if (state.signedIn) syncWithCloudNow({ pushLocal: false, silent: true });
    });
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && state.signedIn) {
        syncWithCloudNow({ pushLocal: false, silent: true });
      }
    });
    window.addEventListener('online', () => {
      if (state.signedIn) syncWithCloudNow({ pushLocal: true, silent: true });
    });

    render();
    restoreGoogleSessionOnBoot();
  });
})();
