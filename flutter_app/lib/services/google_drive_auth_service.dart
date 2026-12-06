import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';
import 'package:http/http.dart' as http;
import 'package:url_launcher/url_launcher.dart';

class FavoriteRecord {
  final int weaponId;
  final String weaponName;
  final bool favorited;
  final String updatedAt;

  const FavoriteRecord({
    required this.weaponId,
    required this.weaponName,
    required this.favorited,
    required this.updatedAt,
  });

  factory FavoriteRecord.fromJson(Map<String, dynamic> j) {
    return FavoriteRecord(
      weaponId: (j['weaponId'] as num?)?.toInt() ?? 0,
      weaponName: (j['weaponName'] ?? '').toString(),
      favorited: j['favorited'] == true,
      updatedAt: (j['updatedAt'] ?? '').toString(),
    );
  }

  Map<String, dynamic> toJson() => <String, dynamic>{
        'weaponId': weaponId,
        'weaponName': weaponName,
        'favorited': favorited,
        'updatedAt': updatedAt,
      };
}

class NoteRecord {
  final int weaponId;
  final String weaponName;
  final String text;
  final String updatedAt;

  const NoteRecord({
    required this.weaponId,
    required this.weaponName,
    required this.text,
    required this.updatedAt,
  });

  factory NoteRecord.fromJson(Map<String, dynamic> j) {
    return NoteRecord(
      weaponId: (j['weaponId'] as num?)?.toInt() ?? 0,
      weaponName: (j['weaponName'] ?? '').toString(),
      text: (j['text'] ?? '').toString(),
      updatedAt: (j['updatedAt'] ?? '').toString(),
    );
  }

  Map<String, dynamic> toJson() => <String, dynamic>{
        'weaponId': weaponId,
        'weaponName': weaponName,
        'text': text,
        'updatedAt': updatedAt,
      };
}

class UserProfileSnapshot {
  final String updatedAt;
  final String email;
  final String displayName;
  final Map<int, FavoriteRecord> favorites;
  final Map<int, NoteRecord> notes;
  final Map<int, String> tiers;
  final List<int> customOrder;
  final Map<int, int> elo;
  final int duelCount;
  final Map<String, double> weights;

  const UserProfileSnapshot({
    required this.updatedAt,
    required this.email,
    required this.displayName,
    required this.favorites,
    required this.notes,
    required this.tiers,
    required this.customOrder,
    required this.elo,
    required this.duelCount,
    required this.weights,
  });

  factory UserProfileSnapshot.empty({String email = '', String displayName = ''}) {
    return UserProfileSnapshot(
      updatedAt: '',
      email: email,
      displayName: displayName,
      favorites: const <int, FavoriteRecord>{},
      notes: const <int, NoteRecord>{},
      tiers: const <int, String>{},
      customOrder: const <int>[],
      elo: const <int, int>{},
      duelCount: 0,
      weights: const <String, double>{
        'damage': 35,
        'accuracy': 25,
        'range': 20,
        'handling': 20,
      },
    );
  }

  bool get hasMeaningfulAdditions {
    final hasFav = favorites.values.any((f) => f.favorited);
    final hasNote = notes.values.any((n) => n.text.trim().isNotEmpty);
    return hasFav || hasNote || tiers.isNotEmpty || duelCount > 0;
  }

  factory UserProfileSnapshot.fromJson(Map<String, dynamic> j) {
    final favs = <int, FavoriteRecord>{};
    if (j['favorites'] is Map) {
      (j['favorites'] as Map).forEach((k, v) {
        final id = int.tryParse(k.toString());
        if (id != null && v is Map) {
          favs[id] = FavoriteRecord.fromJson(Map<String, dynamic>.from(v));
        }
      });
    }

    final nts = <int, NoteRecord>{};
    if (j['notes'] is Map) {
      (j['notes'] as Map).forEach((k, v) {
        final id = int.tryParse(k.toString());
        if (id != null && v is Map) {
          nts[id] = NoteRecord.fromJson(Map<String, dynamic>.from(v));
        }
      });
    }

    final trs = <int, String>{};
    if (j['tiers'] is Map) {
      (j['tiers'] as Map).forEach((k, v) {
        final id = int.tryParse(k.toString());
        if (id != null && v != null && v.toString().isNotEmpty) {
          trs[id] = v.toString();
        }
      });
    }

    final ord = <int>[];
    if (j['customOrder'] is List) {
      for (final item in (j['customOrder'] as List)) {
        if (item is num) ord.add(item.toInt());
      }
    }

    final elos = <int, int>{};
    if (j['elo'] is Map) {
      (j['elo'] as Map).forEach((k, v) {
        final id = int.tryParse(k.toString());
        if (id != null && v is num) {
          elos[id] = v.toInt();
        }
      });
    }

    final wMap = <String, double>{
      'damage': 35,
      'accuracy': 25,
      'range': 20,
      'handling': 20,
    };
    if (j['weights'] is Map) {
      final rawW = j['weights'] as Map;
      for (final key in wMap.keys.toList()) {
        if (rawW[key] is num) {
          wMap[key] = (rawW[key] as num).toDouble();
        }
      }
    }

    final acct = j['account'] is Map ? Map<String, dynamic>.from(j['account'] as Map) : const <String, dynamic>{};

    return UserProfileSnapshot(
      updatedAt: (j['updatedAt'] ?? '').toString(),
      email: (acct['email'] ?? '').toString(),
      displayName: (acct['displayName'] ?? '').toString(),
      favorites: favs,
      notes: nts,
      tiers: trs,
      customOrder: ord,
      elo: elos,
      duelCount: (j['duelCount'] as num?)?.toInt() ?? 0,
      weights: wMap,
    );
  }

  Map<String, dynamic> toJson() => <String, dynamic>{
        'schemaVersion': 1,
        'app': 'GTA 6 Gun Ranker',
        'updatedAt': updatedAt.isNotEmpty ? updatedAt : DateTime.now().toUtc().toIso8601String(),
        'account': <String, dynamic>{
          'email': email,
          'displayName': displayName,
        },
        'favorites': favorites.map((k, v) => MapEntry(k.toString(), v.toJson())),
        'notes': notes.map((k, v) => MapEntry(k.toString(), v.toJson())),
        'tiers': tiers.map((k, v) => MapEntry(k.toString(), v)),
        'customOrder': customOrder,
        'elo': elo.map((k, v) => MapEntry(k.toString(), v)),
        'duelCount': duelCount,
        'weights': weights,
      };

  static UserProfileSnapshot mergeConflictFree(
    UserProfileSnapshot local,
    UserProfileSnapshot remote, {
    required String email,
    required String displayName,
  }) {
    final mergedFavs = <int, FavoriteRecord>{...local.favorites};
    remote.favorites.forEach((id, remFav) {
      final locFav = mergedFavs[id];
      if (locFav == null || remFav.updatedAt.compareTo(locFav.updatedAt) >= 0) {
        mergedFavs[id] = remFav;
      }
    });

    final mergedNotes = <int, NoteRecord>{...local.notes};
    remote.notes.forEach((id, remNote) {
      final locNote = mergedNotes[id];
      if (locNote == null || remNote.updatedAt.compareTo(locNote.updatedAt) >= 0) {
        mergedNotes[id] = remNote;
      }
    });

    final remoteNewer = remote.updatedAt.compareTo(local.updatedAt) >= 0;

    return UserProfileSnapshot(
      updatedAt: DateTime.now().toUtc().toIso8601String(),
      email: email,
      displayName: displayName,
      favorites: mergedFavs,
      notes: mergedNotes,
      tiers: remoteNewer && remote.tiers.isNotEmpty
          ? Map<int, String>.from(remote.tiers)
          : local.tiers.isNotEmpty
              ? Map<int, String>.from(local.tiers)
              : Map<int, String>.from(remote.tiers),
      customOrder: remoteNewer && remote.customOrder.isNotEmpty
          ? List<int>.from(remote.customOrder)
          : List<int>.from(local.customOrder),
      elo: remoteNewer && remote.elo.isNotEmpty
          ? Map<int, int>.from(remote.elo)
          : Map<int, int>.from(local.elo.isNotEmpty ? local.elo : remote.elo),
      duelCount: remote.duelCount > local.duelCount ? remote.duelCount : local.duelCount,
      weights: Map<String, double>.from(remoteNewer ? remote.weights : local.weights),
    );
  }
}

class _DriveAuthExpired implements Exception {
  const _DriveAuthExpired();
}

/// Zero-key Google Single Sign-On + Individual User Google Drive Storage Service.
class GoogleDriveAuthService extends ChangeNotifier {
  GoogleDriveAuthService._();
  static final GoogleDriveAuthService instance = GoogleDriveAuthService._();

  static const MethodChannel _channel = MethodChannel('com.gta6armory.app/native');

  /// Pre-configured public Web OAuth Client ID (`http://localhost:8080` authorized)
  /// so users never have to enter any OAuth keys.
  static const String embeddedWebClientId =
      '950017495663-me7m8thd9sf9mssvcaga1ceqbacf7r0o.apps.googleusercontent.com';

  static const String driveRootFolderName = 'GTA 6 Gun Ranker';
  static const String driveUserFileName = 'gta6_gun_ranker_user_data.json';
  static const String oauthScopes =
      'https://www.googleapis.com/auth/drive.file https://www.googleapis.com/auth/userinfo.email https://www.googleapis.com/auth/userinfo.profile';

  static const String _sessionMetaFile = 'gta6_sso_session_v2.json';
  static const String _guestFile = 'gta6_guest_profile_v2.json';
  static const String _legacyFile = 'gta6_rankings_v1.json';

  bool _initialized = false;
  bool _signedIn = false;
  bool _signingIn = false;
  bool _syncing = false;
  String _authMethod = ''; // 'native_google_sso' | 'loopback_gis_sso'
  String _userEmail = '';
  String _userDisplayName = '';
  String _userPhotoUrl = '';
  String _accessToken = '';
  int _expiresAtMs = 0;
  String _driveFolderId = '';
  String _driveFileId = '';
  String _driveWebViewLink = '';
  String _lastSyncedAt = '';

  HttpServer? _activeLoopbackServer;
  Completer<Map<String, dynamic>?>? _loopbackCompleter;

  bool get signedIn => _signedIn;
  bool get signingIn => _signingIn;
  bool get syncing => _syncing;
  String get userEmail => _userEmail;
  String get userDisplayName => _userDisplayName;
  String get userPhotoUrl => _userPhotoUrl;
  String get driveWebViewLink => _driveWebViewLink;
  String get lastSyncedAt => _lastSyncedAt;

  String _userFileNameFor(String email) {
    final clean = email.trim().toLowerCase().replaceAll(RegExp(r'[^a-z0-9._-]'), '_');
    return 'gta6_user_$clean.json';
  }

  Future<Map<String, dynamic>?> _readStoreMap(String fileName) async {
    try {
      final raw = await _channel.invokeMethod<String>(
        'readLocalStore',
        <String, dynamic>{'name': fileName},
      );
      if (raw != null && raw.trim().isNotEmpty) {
        return Map<String, dynamic>.from(jsonDecode(raw) as Map);
      }
    } catch (_) {
      try {
        final f = File('${Directory.systemTemp.path}/$fileName');
        if (await f.exists()) {
          final txt = await f.readAsString();
          if (txt.trim().isNotEmpty) {
            return Map<String, dynamic>.from(jsonDecode(txt) as Map);
          }
        }
      } catch (_) {}
    }
    return null;
  }

  Future<void> _writeStoreMap(String fileName, Map<String, dynamic>? payload) async {
    final encoded = payload == null ? null : jsonEncode(payload);
    try {
      await _channel.invokeMethod<bool>(
        'writeLocalStore',
        <String, dynamic>{'name': fileName, 'json': encoded},
      );
    } catch (_) {
      try {
        final f = File('${Directory.systemTemp.path}/$fileName');
        if (encoded == null) {
          if (await f.exists()) await f.delete();
        } else {
          await f.writeAsString(encoded);
        }
      } catch (_) {}
    }
  }

  Map<String, dynamic>? _parseOAuthDeepLink(String rawUri) {
    if (!rawUri.startsWith('gta6gunranker://')) return null;
    try {
      final uri = Uri.parse(rawUri);
      final params = <String, String>{...uri.queryParameters};
      if (uri.fragment.isNotEmpty) {
        params.addAll(Uri.splitQueryString(uri.fragment));
      }
      final tok = (params['access_token'] ?? '').trim();
      if (tok.isEmpty) return null;
      return <String, dynamic>{
        'signedIn': true,
        'accessToken': tok,
        'expiresIn': int.tryParse(params['expires_in'] ?? '3500') ?? 3500,
        'email': (params['email'] ?? '').trim(),
        'displayName': (params['name'] ?? params['email'] ?? 'Google User').trim(),
        'photoUrl': (params['picture'] ?? '').trim(),
      };
    } catch (_) {
      return null;
    }
  }

  Future<UserProfileSnapshot> loadInitialProfile() async {
    if (!_initialized) {
      _initialized = true;
      _channel.setMethodCallHandler((call) async {
        if (call.method == 'onOAuthDeepLink') {
          final uriStr = (call.arguments ?? '').toString();
          final parsed = _parseOAuthDeepLink(uriStr);
          if (parsed != null) {
            if (_loopbackCompleter != null && !_loopbackCompleter!.isCompleted) {
              _loopbackCompleter!.complete(parsed);
            }
            try {
              await _channel.invokeMethod<String>('consumePendingDeepLink');
            } catch (_) {}
          }
        }
      });
    }

    // Check if Android cold-restarted from the gta6gunranker://oauth return link
    try {
      final pendingUri = await _channel.invokeMethod<String>('consumePendingDeepLink') ?? '';
      final coldLink = _parseOAuthDeepLink(pendingUri);
      if (coldLink != null) {
        _signedIn = true;
        _authMethod = 'loopback_gis_sso';
        _userEmail = (coldLink['email'] ?? '').toString();
        _userDisplayName = (coldLink['displayName'] ?? _userEmail).toString();
        _userPhotoUrl = (coldLink['photoUrl'] ?? '').toString();
        _accessToken = coldLink['accessToken'].toString();
        final expSec = (coldLink['expiresIn'] as num?)?.toInt() ?? 3500;
        _expiresAtMs = DateTime.now().millisecondsSinceEpoch + expSec * 1000;
        if (_userEmail.isEmpty) {
          await _enrichUserInfoFromGoogle();
        }
        await _persistSessionMeta();
        notifyListeners();
      }
    } catch (_) {}

    if (!_signedIn) {
      final sess = await _readStoreMap(_sessionMetaFile);
      if (sess != null && sess['signedIn'] == true) {
        final savedEmail = (sess['email'] ?? '').toString().trim();
        final savedMethod = (sess['authMethod'] ?? 'native_google_sso').toString();
        final savedToken = (sess['accessToken'] ?? '').toString();
        final savedExp = (sess['expiresAtMs'] as num?)?.toInt() ?? 0;

        if (savedEmail.isNotEmpty) {
          if (savedMethod == 'native_google_sso') {
            try {
              final restored = await _channel.invokeMapMethod<String, dynamic>(
                'restoreGoogleSession',
                <String, dynamic>{'invalidateToken': null},
              );
              if (restored != null &&
                  restored['signedIn'] == true &&
                  (restored['accessToken'] ?? '').toString().isNotEmpty) {
                _signedIn = true;
                _authMethod = 'native_google_sso';
                _userEmail = savedEmail;
                _userDisplayName = (sess['displayName'] ?? savedEmail).toString();
                _userPhotoUrl = (sess['photoUrl'] ?? '').toString();
                _accessToken = restored['accessToken'].toString();
                _driveFileId = (sess['driveFileId'] ?? '').toString();
                _driveWebViewLink = (sess['driveWebViewLink'] ?? '').toString();
                notifyListeners();
              }
            } catch (_) {}
          } else if (savedToken.isNotEmpty &&
              savedExp > DateTime.now().millisecondsSinceEpoch + 30000) {
            _signedIn = true;
            _authMethod = savedMethod;
            _userEmail = savedEmail;
            _userDisplayName = (sess['displayName'] ?? savedEmail).toString();
            _userPhotoUrl = (sess['photoUrl'] ?? '').toString();
            _accessToken = savedToken;
            _expiresAtMs = savedExp;
            _driveFileId = (sess['driveFileId'] ?? '').toString();
            _driveWebViewLink = (sess['driveWebViewLink'] ?? '').toString();
            notifyListeners();
          }
        }
      }
    }

    if (_signedIn && _userEmail.isNotEmpty) {
      final userMap = await _readStoreMap(_userFileNameFor(_userEmail));
      final localSnap = userMap != null
          ? UserProfileSnapshot.fromJson(userMap)
          : UserProfileSnapshot.empty(email: _userEmail, displayName: _userDisplayName);
      return localSnap;
    }

    final guestMap = await _readStoreMap(_guestFile) ?? await _readStoreMap(_legacyFile);
    if (guestMap != null) {
      return UserProfileSnapshot.fromJson(guestMap);
    }
    return UserProfileSnapshot.empty();
  }

  Future<void> _persistSessionMeta() async {
    if (!_signedIn) {
      await _writeStoreMap(_sessionMetaFile, null);
      return;
    }
    await _writeStoreMap(_sessionMetaFile, <String, dynamic>{
      'signedIn': _signedIn,
      'authMethod': _authMethod,
      'email': _userEmail,
      'displayName': _userDisplayName,
      'photoUrl': _userPhotoUrl,
      'accessToken': _accessToken,
      'expiresAtMs': _expiresAtMs,
      'driveFileId': _driveFileId,
      'driveWebViewLink': _driveWebViewLink,
    });
  }

  Future<void> saveLocalSnapshot(UserProfileSnapshot snapshot) async {
    if (_signedIn && _userEmail.isNotEmpty) {
      await _writeStoreMap(_userFileNameFor(_userEmail), snapshot.toJson());
    } else {
      await _writeStoreMap(_guestFile, snapshot.toJson());
    }
  }

  void cancelPendingSignIn() {
    if (_loopbackCompleter != null && !_loopbackCompleter!.isCompleted) {
      _loopbackCompleter!.complete(null);
    }
    _closeLoopbackServer();
  }

  Future<void> _closeLoopbackServer() async {
    final srv = _activeLoopbackServer;
    _activeLoopbackServer = null;
    if (srv != null) {
      try {
        await srv.close(force: true);
      } catch (_) {}
    }
  }

  Future<void> _enrichUserInfoFromGoogle() async {
    if (_accessToken.isEmpty) return;
    try {
      final res = await http
          .get(
            Uri.parse('https://www.googleapis.com/oauth2/v3/userinfo'),
            headers: <String, String>{'Authorization': 'Bearer $_accessToken'},
          )
          .timeout(const Duration(seconds: 8));
      if (res.statusCode == 200) {
        final u = jsonDecode(res.body) as Map<String, dynamic>;
        final em = (u['email'] ?? '').toString().trim();
        final nm = (u['name'] ?? '').toString().trim();
        final pic = (u['picture'] ?? '').toString().trim();
        if (em.isNotEmpty) _userEmail = em;
        if (nm.isNotEmpty) _userDisplayName = nm;
        if (pic.isNotEmpty) _userPhotoUrl = pic;
      }
    } catch (_) {}
  }

  /// Signs in with Google Single Sign-On (zero OAuth keys entered by the user)
  /// and merges + syncs their personal Favorites & Notes with their individual Google Drive.
  Future<UserProfileSnapshot?> signInAndSync(UserProfileSnapshot currentViewSnapshot) async {
    if (_signingIn) return null;
    _signingIn = true;
    notifyListeners();

    try {
      final guestBeforeLogin = !_signedIn ? currentViewSnapshot : null;
      Map<String, dynamic>? nativeRes;
      try {
        nativeRes = await _channel.invokeMapMethod<String, dynamic>('signInWithGoogle');
      } catch (_) {
        nativeRes = <String, dynamic>{
          'signedIn': false,
          'fallbackToLoopbackGis': true,
          'selectedEmail': '',
        };
      }

      if (nativeRes == null || nativeRes['canceled'] == true) {
        return null;
      }

      if (nativeRes['signedIn'] == true &&
          (nativeRes['accessToken'] ?? '').toString().isNotEmpty) {
        _signedIn = true;
        _authMethod = 'native_google_sso';
        _userEmail = (nativeRes['email'] ?? '').toString().trim();
        _userDisplayName = (nativeRes['displayName'] ?? _userEmail).toString().trim();
        _accessToken = nativeRes['accessToken'].toString();
        _expiresAtMs = DateTime.now().millisecondsSinceEpoch + 3400 * 1000;
        await _enrichUserInfoFromGoogle();
      } else {
        final emailHint = (nativeRes['selectedEmail'] ?? '').toString().trim();
        final gisRes = await _runAuthorizedHostedGisSso(emailHint: emailHint);
        if (gisRes == null ||
            gisRes['signedIn'] != true ||
            (gisRes['accessToken'] ?? '').toString().isEmpty) {
          return null;
        }
        _signedIn = true;
        _authMethod = 'loopback_gis_sso';
        _userEmail = (gisRes['email'] ?? emailHint).toString().trim();
        _userDisplayName = (gisRes['displayName'] ?? _userEmail).toString().trim();
        _userPhotoUrl = (gisRes['photoUrl'] ?? '').toString().trim();
        _accessToken = gisRes['accessToken'].toString();
        final expSec = int.tryParse((gisRes['expiresIn'] ?? '3500').toString()) ?? 3500;
        _expiresAtMs = DateTime.now().millisecondsSinceEpoch + expSec * 1000;
        if (_userEmail.isEmpty) {
          await _enrichUserInfoFromGoogle();
        }
      }

      _driveFolderId = '';
      _driveFileId = '';
      _driveWebViewLink = '';

      final userFile = _userFileNameFor(_userEmail);
      final cachedMap = await _readStoreMap(userFile);
      var baseSnap = cachedMap != null
          ? UserProfileSnapshot.fromJson(cachedMap)
          : UserProfileSnapshot.empty(email: _userEmail, displayName: _userDisplayName);

      if (guestBeforeLogin != null && guestBeforeLogin.hasMeaningfulAdditions) {
        baseSnap = UserProfileSnapshot.mergeConflictFree(
          baseSnap,
          guestBeforeLogin,
          email: _userEmail,
          displayName: _userDisplayName,
        );
        await _writeStoreMap(_guestFile, null);
      }

      await _persistSessionMeta();
      final synced = await syncWithGoogleDrive(baseSnap, pushAfterMerge: true);
      return synced;
    } finally {
      _signingIn = false;
      notifyListeners();
    }
  }

  /// Launches the pre-authorized `https://sending2obi-888.github.io/gta6-gun-ranker/mobile-sso.html`
  /// SSO bridge (which matches the registered `https://sending2obi-888.github.io` origin on
  /// `embeddedWebClientId`) and receives the Drive token via `gta6gunranker://oauth` deep link
  /// (and optional port 8787 loopback).
  Future<Map<String, dynamic>?> _runAuthorizedHostedGisSso({String emailHint = ''}) async {
    await _closeLoopbackServer();
    final completer = Completer<Map<String, dynamic>?>();
    _loopbackCompleter = completer;

    int boundPort = 8787;
    try {
      final server = await HttpServer.bind(InternetAddress.loopbackIPv4, 8787, shared: true);
      _activeLoopbackServer = server;
      boundPort = server.port;
      server.listen((HttpRequest req) async {
        req.response.headers.set('Access-Control-Allow-Origin', '*');
        req.response.headers.set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
        req.response.headers.set('Access-Control-Allow-Headers', 'Content-Type');
        if (req.method == 'OPTIONS') {
          req.response.statusCode = 204;
          await req.response.close();
          return;
        }
        if (req.uri.path == '/sso-complete' && req.method == 'POST') {
          final rawBody = await utf8.decoder.bind(req).join();
          final data = Map<String, dynamic>.from(jsonDecode(rawBody) as Map);
          req.response.statusCode = 200;
          req.response.headers.contentType = ContentType.json;
          req.response.write('{"ok":true}');
          await req.response.close();
          if (!completer.isCompleted) {
            completer.complete(data);
          }
          await _closeLoopbackServer();
          return;
        }
        req.response.statusCode = 200;
        await req.response.close();
      });
    } catch (_) {
      // On ChromeOS ARCVM or if port is busy, the gta6gunranker://oauth deep-link handles completion!
    }

    final bridgeUri = Uri.https(
      'sending2obi-888.github.io',
      '/gta6-gun-ranker/mobile-sso.html',
      <String, String>{
        'mode': 'android',
        'port': '$boundPort',
        if (emailHint.isNotEmpty) 'hint': emailHint,
      },
    );

    try {
      await launchUrl(bridgeUri, mode: LaunchMode.externalApplication);
    } catch (_) {
      await _closeLoopbackServer();
      return null;
    }

    return completer.future.timeout(
      const Duration(minutes: 4),
      onTimeout: () {
        _closeLoopbackServer();
        return null;
      },
    );
  }

  Future<UserProfileSnapshot> signOut() async {
    cancelPendingSignIn();
    try {
      await _channel.invokeMethod('signOut');
    } catch (_) {}

    _signedIn = false;
    _authMethod = '';
    _userEmail = '';
    _userDisplayName = '';
    _userPhotoUrl = '';
    _accessToken = '';
    _expiresAtMs = 0;
    _driveFolderId = '';
    _driveFileId = '';
    _driveWebViewLink = '';
    _lastSyncedAt = '';

    await _persistSessionMeta();
    notifyListeners();

    final guestMap = await _readStoreMap(_guestFile);
    return guestMap != null ? UserProfileSnapshot.fromJson(guestMap) : UserProfileSnapshot.empty();
  }

  // ===========================================================================
  // Direct Google Drive v3 Sync (Each Individual User's Own Google Drive)
  // ===========================================================================
  Future<UserProfileSnapshot> syncWithGoogleDrive(
    UserProfileSnapshot localSnapshot, {
    bool pushAfterMerge = true,
    bool allowRetryOn401 = true,
  }) async {
    if (!_signedIn || _accessToken.isEmpty) return localSnapshot;
    _syncing = true;
    notifyListeners();

    try {
      final folderId = await _ensureDriveFolder(_accessToken);
      final pulled = await _pullFromDrive(_accessToken, folderId);

      var merged = localSnapshot;
      if (pulled.$2 != null) {
        merged = UserProfileSnapshot.mergeConflictFree(
          localSnapshot,
          pulled.$2!,
          email: _userEmail,
          displayName: _userDisplayName,
        );
      }

      if (pulled.$1.isNotEmpty) _driveFileId = pulled.$1;
      if (pulled.$3.isNotEmpty) _driveWebViewLink = pulled.$3;

      if (pushAfterMerge || pulled.$2 == null) {
        final pushed = await _pushToDrive(
          token: _accessToken,
          folderId: folderId,
          existingFileId: _driveFileId,
          snapshot: merged,
        );
        _driveFileId = pushed.$1;
        _driveWebViewLink = pushed.$2;
      }

      _lastSyncedAt = DateTime.now().toUtc().toIso8601String();
      await saveLocalSnapshot(merged);
      await _persistSessionMeta();
      return merged;
    } on _DriveAuthExpired {
      if (allowRetryOn401 && _authMethod == 'native_google_sso') {
        try {
          final restored = await _channel.invokeMapMethod<String, dynamic>(
            'restoreGoogleSession',
            <String, dynamic>{'invalidateToken': _accessToken},
          );
          if (restored != null &&
              restored['signedIn'] == true &&
              (restored['accessToken'] ?? '').toString().isNotEmpty) {
            _accessToken = restored['accessToken'].toString();
            return await syncWithGoogleDrive(
              localSnapshot,
              pushAfterMerge: pushAfterMerge,
              allowRetryOn401: false,
            );
          }
        } catch (_) {}
      }
      _signedIn = false;
      _accessToken = '';
      await _persistSessionMeta();
      return localSnapshot;
    } catch (_) {
      return localSnapshot;
    } finally {
      _syncing = false;
      notifyListeners();
    }
  }

  Future<Map<String, dynamic>?> _findDriveItem(
    String token, {
    required String name,
    String mimeType = '',
    String parentId = '',
  }) async {
    final escaped = name.replaceAll("'", "\\'");
    final qParts = <String>["name = '$escaped'", 'trashed = false'];
    if (mimeType.isNotEmpty) qParts.add("mimeType = '$mimeType'");
    if (parentId.isNotEmpty) qParts.add("'$parentId' in parents");

    final uri = Uri.https('www.googleapis.com', '/drive/v3/files', <String, String>{
      'q': qParts.join(' and '),
      'spaces': 'drive',
      'orderBy': 'modifiedTime desc',
      'fields': 'files(id,name,webViewLink,modifiedTime)',
      'pageSize': '5',
    });

    final res = await http
        .get(uri, headers: <String, String>{'Authorization': 'Bearer $token'})
        .timeout(const Duration(seconds: 15));
    if (res.statusCode == 401) throw const _DriveAuthExpired();
    if (res.statusCode != 200) throw Exception('Drive search HTTP ${res.statusCode}');
    final files = (jsonDecode(res.body)['files'] as List?) ?? const [];
    if (files.isEmpty) return null;
    return Map<String, dynamic>.from(files.first as Map);
  }

  Future<String> _ensureDriveFolder(String token) async {
    if (_driveFolderId.isNotEmpty) return _driveFolderId;
    final found = await _findDriveItem(
      token,
      name: driveRootFolderName,
      mimeType: 'application/vnd.google-apps.folder',
    );
    if (found != null && (found['id'] ?? '').toString().isNotEmpty) {
      _driveFolderId = found['id'].toString();
      return _driveFolderId;
    }

    final res = await http
        .post(
          Uri.https('www.googleapis.com', '/drive/v3/files', <String, String>{'fields': 'id'}),
          headers: <String, String>{
            'Authorization': 'Bearer $token',
            'Content-Type': 'application/json',
          },
          body: jsonEncode(<String, dynamic>{
            'name': driveRootFolderName,
            'mimeType': 'application/vnd.google-apps.folder',
          }),
        )
        .timeout(const Duration(seconds: 15));
    if (res.statusCode == 401) throw const _DriveAuthExpired();
    if (res.statusCode < 200 || res.statusCode >= 300) {
      throw Exception('Drive folder create HTTP ${res.statusCode}');
    }
    _driveFolderId = (jsonDecode(res.body)['id'] ?? '').toString();
    return _driveFolderId;
  }

  Future<(String, UserProfileSnapshot?, String)> _pullFromDrive(
    String token,
    String folderId,
  ) async {
    final existing = await _findDriveItem(
      token,
      name: driveUserFileName,
      parentId: folderId,
    );
    if (existing == null || (existing['id'] ?? '').toString().isEmpty) {
      return ('', null, '');
    }
    final fid = existing['id'].toString();
    final link = (existing['webViewLink'] ?? 'https://drive.google.com/file/d/$fid/view').toString();

    final res = await http
        .get(
          Uri.https('www.googleapis.com', '/drive/v3/files/$fid', <String, String>{'alt': 'media'}),
          headers: <String, String>{'Authorization': 'Bearer $token'},
        )
        .timeout(const Duration(seconds: 15));
    if (res.statusCode == 401) throw const _DriveAuthExpired();
    if (res.statusCode != 200) return (fid, null, link);
    try {
      final decoded = jsonDecode(res.body) as Map<String, dynamic>;
      return (fid, UserProfileSnapshot.fromJson(decoded), link);
    } catch (_) {
      return (fid, null, link);
    }
  }

  Future<(String, String)> _pushToDrive({
    required String token,
    required String folderId,
    required String existingFileId,
    required UserProfileSnapshot snapshot,
  }) async {
    var targetId = existingFileId;
    if (targetId.isEmpty) {
      final existing = await _findDriveItem(
        token,
        name: driveUserFileName,
        parentId: folderId,
      );
      if (existing != null) targetId = (existing['id'] ?? '').toString();
    }

    final bodyJson = const JsonEncoder.withIndent('  ').convert(snapshot.toJson());

    if (targetId.isNotEmpty) {
      final res = await http
          .patch(
            Uri.https(
              'www.googleapis.com',
              '/upload/drive/v3/files/$targetId',
              <String, String>{'uploadType': 'media', 'fields': 'id,webViewLink'},
            ),
            headers: <String, String>{
              'Authorization': 'Bearer $token',
              'Content-Type': 'application/json; charset=utf-8',
            },
            body: bodyJson,
          )
          .timeout(const Duration(seconds: 20));
      if (res.statusCode == 401) throw const _DriveAuthExpired();
      if (res.statusCode >= 200 && res.statusCode < 300) {
        final out = jsonDecode(res.body) as Map<String, dynamic>;
        final id = (out['id'] ?? targetId).toString();
        final link = (out['webViewLink'] ?? 'https://drive.google.com/file/d/$id/view').toString();
        return (id, link);
      }
    }

    final boundary = 'gta6_ranker_${DateTime.now().millisecondsSinceEpoch}';
    final meta = jsonEncode(<String, dynamic>{
      'name': driveUserFileName,
      'mimeType': 'application/json',
      'parents': <String>[folderId],
    });
    final multipart = '--$boundary\r\n'
        'Content-Type: application/json; charset=UTF-8\r\n\r\n'
        '$meta\r\n'
        '--$boundary\r\n'
        'Content-Type: application/json; charset=UTF-8\r\n\r\n'
        '$bodyJson\r\n'
        '--$boundary--';

    final res = await http
        .post(
          Uri.https(
            'www.googleapis.com',
            '/upload/drive/v3/files',
            <String, String>{'uploadType': 'multipart', 'fields': 'id,webViewLink'},
          ),
          headers: <String, String>{
            'Authorization': 'Bearer $token',
            'Content-Type': 'multipart/related; boundary=$boundary',
          },
          body: multipart,
        )
        .timeout(const Duration(seconds: 20));
    if (res.statusCode == 401) throw const _DriveAuthExpired();
    if (res.statusCode < 200 || res.statusCode >= 300) {
      throw Exception('Drive file upload HTTP ${res.statusCode}');
    }
    final out = jsonDecode(res.body) as Map<String, dynamic>;
    final id = (out['id'] ?? '').toString();
    final link = (out['webViewLink'] ?? 'https://drive.google.com/file/d/$id/view').toString();
    return (id, link);
  }
}
