#!/usr/bin/env node
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const DEFAULT_APK_PATH = path.join(ROOT_DIR, 'releases/gta6-gun-ranker.apk');
const PUBSPEC_PATH = path.join(ROOT_DIR, 'flutter_app/pubspec.yaml');

const DRIVE_ROOT_FOLDER = 'GTA 6 Gun Ranker';
const DRIVE_APK_RELEASES_FOLDER = 'APK Releases';
const CANONICAL_APK_NAME = 'gta6-gun-ranker.apk';
const APK_MIME = 'application/vnd.android.package-archive';

function parseJsonSafe(raw, fallback = null) {
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function extractDriveId(stdout = '') {
  const parsed = parseJsonSafe(stdout);
  if (parsed?.id) return String(parsed.id);
  if (parsed?.file?.id) return String(parsed.file.id);
  const m = String(stdout).match(/\/(?:d|folders)\/([a-zA-Z0-9_-]{15,})/);
  if (m) return m[1];
  const line = String(stdout).match(/(?:ID|Id|id)\s*[:=]\s*([a-zA-Z0-9_-]{15,})/);
  return line ? line[1] : '';
}

function readAppVersion() {
  try {
    const raw = fs.readFileSync(PUBSPEC_PATH, 'utf8');
    const m = raw.match(/^version:\s*([^\s#]+)/m);
    return m ? m[1].replace(/\+/g, '-') : '1.0.0-1';
  } catch {
    return '1.0.0-1';
  }
}

async function searchExact({ name, mimeType = '', parentId = '' }) {
  const args = ['readonly', 'search', '--name-contains', name, '--json'];
  if (parentId) args.push('--parent-id', parentId);
  const { stdout } = await execFileAsync('gdrive', args, { timeout: 25000 });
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

async function ensureFolder(name, parentId = '') {
  const existing = await searchExact({
    name,
    mimeType: 'application/vnd.google-apps.folder',
    parentId,
  });
  if (existing?.id) return existing.id;

  const args = ['mutate', 'mkdir', name, '--json'];
  if (parentId) args.push('--parent', parentId);
  const { stdout } = await execFileAsync('gdrive', args, { timeout: 25000 });
  const createdId = extractDriveId(stdout);
  if (createdId) return createdId;

  const retry = await searchExact({
    name,
    mimeType: 'application/vnd.google-apps.folder',
    parentId,
  });
  return retry?.id || '';
}

async function getWebUrl(fileId) {
  if (!fileId) return '';
  try {
    const { stdout } = await execFileAsync('gdrive', ['readonly', 'info', fileId, '--json'], {
      timeout: 15000,
    });
    const info = parseJsonSafe(stdout, {});
    return info?.webViewLink || `https://drive.google.com/file/d/${fileId}/view`;
  } catch {
    return `https://drive.google.com/file/d/${fileId}/view`;
  }
}

async function main() {
  const forceUpload = process.argv.includes('--force');
  const positionalArgs = process.argv.slice(2).filter((a) => !a.startsWith('--'));
  const apkPath = path.resolve(positionalArgs[0] || DEFAULT_APK_PATH);
  if (!fs.existsSync(apkPath)) {
    console.error(`[APK Drive Sync] APK not found at ${apkPath}`);
    process.exit(1);
  }

  const crypto = await import('node:crypto');
  const apkSha256 = crypto.createHash('sha256').update(fs.readFileSync(apkPath)).digest('hex');
  const stampFile = path.join(os.tmpdir(), 'gta6_gun_ranker_last_drive_apk.sha256');
  if (!forceUpload && fs.existsSync(stampFile)) {
    const prevSha = fs.readFileSync(stampFile, 'utf8').trim();
    if (prevSha === apkSha256) {
      console.log(`[APK Drive Sync] APK (${apkSha256.slice(0, 12)}) already uploaded to Google Drive.`);
      return;
    }
  }

  try {
    const { stdout, stderr } = await execFileAsync('gdrive', ['auth', 'status'], { timeout: 8000 });
    if (!/Authentication Status:\s*Logged in/i.test(`${stdout}\n${stderr}`)) {
      console.log('[APK Drive Sync] gdrive not logged in on this host; skipping Drive upload.');
      return;
    }
  } catch {
    console.log('[APK Drive Sync] gdrive CLI not present on this host; skipping Drive upload.');
    return;
  }

  const rootFolderId = await ensureFolder(DRIVE_ROOT_FOLDER);
  const releasesFolderId = await ensureFolder(DRIVE_APK_RELEASES_FOLDER, rootFolderId);

  const existingLatest = await searchExact({
    name: CANONICAL_APK_NAME,
    parentId: rootFolderId,
  });

  let latestFileId = existingLatest?.id || '';
  if (latestFileId) {
    await execFileAsync(
      'gdrive',
      ['mutate', 'update', latestFileId, apkPath, '--mime-type', APK_MIME, '--ignore-sharing-checks'],
      { timeout: 180000 }
    );
  } else {
    const { stdout } = await execFileAsync(
      'gdrive',
      [
        'mutate',
        'upload',
        apkPath,
        '--parent',
        rootFolderId,
        '--mime-type',
        APK_MIME,
        '--ignore-sharing-checks',
        '--json',
      ],
      { timeout: 180000 }
    );
    latestFileId =
      extractDriveId(stdout) ||
      (await searchExact({ name: CANONICAL_APK_NAME, parentId: rootFolderId }))?.id ||
      '';
  }

  const version = readAppVersion();
  const stamp = new Date().toISOString().replace(/[:.]/g, '-').replace('T', '_').slice(0, 16);
  const versionedName = `gta6-gun-ranker-v${version}-${stamp}.apk`;
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'gta6-apk-drive-'));
  const tmpVersionedPath = path.join(tmpDir, versionedName);
  let versionedFileId = '';
  try {
    fs.copyFileSync(apkPath, tmpVersionedPath);
    const { stdout } = await execFileAsync(
      'gdrive',
      [
        'mutate',
        'upload',
        tmpVersionedPath,
        '--parent',
        releasesFolderId,
        '--mime-type',
        APK_MIME,
        '--ignore-sharing-checks',
        '--json',
      ],
      { timeout: 180000 }
    );
    versionedFileId =
      extractDriveId(stdout) ||
      (await searchExact({ name: versionedName, parentId: releasesFolderId }))?.id ||
      '';
  } finally {
    try {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    } catch {}
  }

  const latestUrl = await getWebUrl(latestFileId);
  const versionedUrl = await getWebUrl(versionedFileId);

  fs.writeFileSync(stampFile, apkSha256, 'utf8');

  console.log(
    JSON.stringify(
      {
        ok: true,
        latestApkName: CANONICAL_APK_NAME,
        latestDriveFileId: latestFileId,
        latestDriveUrl: latestUrl,
        versionedApkName: versionedName,
        versionedDriveFileId: versionedFileId,
        versionedDriveUrl: versionedUrl,
        apkReleasesFolderId: releasesFolderId,
      },
      null,
      2
    )
  );
}

main().catch((err) => {
  console.error('[APK Drive Sync Error]', err.message || err);
  process.exit(1);
});
