import 'dart:async';
import 'dart:convert';
import 'dart:math';

import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';
import 'package:url_launcher/url_launcher.dart';

import 'services/google_drive_auth_service.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  SystemChrome.setSystemUIOverlayStyle(
    const SystemUiOverlayStyle(
      statusBarColor: Colors.transparent,
      statusBarIconBrightness: Brightness.light,
      systemNavigationBarColor: Color(0xFF0D0D0F),
      systemNavigationBarIconBrightness: Brightness.light,
    ),
  );
  runApp(const Gta6GunRankerApp());
}

const Color kBgCanvas = Color(0xFF0D0D0F);
const Color kBgCard = Color(0xFF18191D);
const Color kBgSubCard = Color(0xFF212329);
const Color kBorderSubtle = Color(0x14FFFFFF);
const Color kAccentOrange = Color(0xFFF25C19);
const Color kAccentAmber = Color(0xFFF5B82E);
const Color kAccentGreen = Color(0xFF24D17E);
const Color kTextPrimary = Color(0xFFF5F6F8);
const Color kTextSecondary = Color(0xFF8E919A);
const Color kTextMuted = Color(0xFF666973);

const List<String> kTiers = ['S', 'A', 'B', 'C', 'D'];

class StoreItem {
  final String id;
  final String name;
  final String area;
  final String inventory;
  final String mapUrl;

  const StoreItem({
    required this.id,
    required this.name,
    required this.area,
    required this.inventory,
    required this.mapUrl,
  });

  factory StoreItem.fromJson(Map<String, dynamic> j) {
    return StoreItem(
      id: (j['id'] ?? '') as String,
      name: (j['name'] ?? '') as String,
      area: (j['area'] ?? 'Leonida') as String,
      inventory: (j['inventory'] ?? 'Standard') as String,
      mapUrl: (j['mapUrl'] ?? '') as String,
    );
  }
}

class WeaponLocation {
  final String type;
  final String name;
  final String area;
  final String detail;
  final String badge;
  final String mapUrl;

  const WeaponLocation({
    required this.type,
    required this.name,
    required this.area,
    required this.detail,
    required this.badge,
    required this.mapUrl,
  });

  factory WeaponLocation.fromJson(Map<String, dynamic> j) {
    return WeaponLocation(
      type: (j['type'] ?? 'World Spawn') as String,
      name: (j['name'] ?? '') as String,
      area: (j['area'] ?? '') as String,
      detail: (j['detail'] ?? '') as String,
      badge: (j['badge'] ?? '') as String,
      mapUrl: (j['mapUrl'] ?? '') as String,
    );
  }
}

class WeaponItem {
  final int id;
  final String name;
  final String weaponClass;
  final bool isFirearm;
  final String weaponType;
  final bool isUniqueVariant;
  final String? manufacturer;
  final String? realLife;
  final String? baseModel;
  final List<String> variants;
  final String? price;
  final int? priceValue;
  final int? ammoCapacity;
  final double? damage;
  final double? accuracy;
  final double? range;
  final double? handling;
  final double? overall;
  final String? modifications;
  final String description;
  final String thumbnailUrl;
  final String imageUrl;
  final String url;
  final int locationCount;
  final String locationSummary;
  final bool allAmmuStores;
  final List<WeaponLocation> specificLocations;

  const WeaponItem({
    required this.id,
    required this.name,
    required this.weaponClass,
    required this.isFirearm,
    required this.weaponType,
    required this.isUniqueVariant,
    this.manufacturer,
    this.realLife,
    this.baseModel,
    required this.variants,
    this.price,
    this.priceValue,
    this.ammoCapacity,
    this.damage,
    this.accuracy,
    this.range,
    this.handling,
    this.overall,
    this.modifications,
    required this.description,
    required this.thumbnailUrl,
    required this.imageUrl,
    required this.url,
    required this.locationCount,
    required this.locationSummary,
    required this.allAmmuStores,
    required this.specificLocations,
  });

  factory WeaponItem.fromJson(Map<String, dynamic> j) {
    double? toD(dynamic v) => v is num ? v.toDouble() : null;
    final locs = ((j['locations'] as List?) ?? const [])
        .cast<Map<String, dynamic>>()
        .map(WeaponLocation.fromJson)
        .toList();
    return WeaponItem(
      id: (j['id'] as num).toInt(),
      name: (j['name'] ?? '') as String,
      weaponClass: (j['weaponClass'] ?? 'Other') as String,
      isFirearm: j['isFirearm'] == true,
      weaponType: (j['weaponType'] ?? 'Base Weapon') as String,
      isUniqueVariant: j['isUniqueVariant'] == true,
      manufacturer: j['manufacturer'] as String?,
      realLife: j['realLife'] as String?,
      baseModel: j['baseModel'] as String?,
      variants: ((j['variants'] as List?) ?? const []).map((e) => e.toString()).toList(),
      price: j['price'] as String?,
      priceValue: (j['priceValue'] as num?)?.toInt(),
      ammoCapacity: (j['ammoCapacity'] as num?)?.toInt(),
      damage: toD(j['damage']),
      accuracy: toD(j['accuracy']),
      range: toD(j['range']),
      handling: toD(j['handling']),
      overall: toD(j['overall']),
      modifications: j['modifications'] as String?,
      description: (j['description'] ?? '') as String,
      thumbnailUrl: (j['thumbnailUrl'] ?? '') as String,
      imageUrl: (j['imageUrl'] ?? '') as String,
      url: (j['url'] ?? '') as String,
      locationCount: (j['locationCount'] as num?)?.toInt() ?? locs.length,
      locationSummary: (j['locationSummary'] ?? '${locs.length} Locations') as String,
      allAmmuStores: j['allAmmuStores'] == true,
      specificLocations: locs,
    );
  }
}

class Gta6GunRankerApp extends StatelessWidget {
  const Gta6GunRankerApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'GTA 6 Gun Ranker',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        brightness: Brightness.dark,
        scaffoldBackgroundColor: kBgCanvas,
        colorScheme: const ColorScheme.dark(
          primary: kAccentOrange,
          surface: kBgCard,
        ),
        splashFactory: NoSplash.splashFactory,
        highlightColor: Colors.transparent,
      ),
      home: const ArmoryHomeScreen(),
    );
  }
}

class ArmoryHomeScreen extends StatefulWidget {
  const ArmoryHomeScreen({super.key});

  @override
  State<ArmoryHomeScreen> createState() => _ArmoryHomeScreenState();
}

class _ArmoryHomeScreenState extends State<ArmoryHomeScreen> with WidgetsBindingObserver {
  final TextEditingController _searchCtrl = TextEditingController();
  final Random _rng = Random();
  final GoogleDriveAuthService _auth = GoogleDriveAuthService.instance;

  List<StoreItem> _allStores = [];
  List<WeaponItem> _allWeapons = [];
  Map<int, WeaponItem> _byId = {};
  List<int> _defaultOrder = [];
  List<int> _customOrder = [];
  Map<int, FavoriteRecord> _favorites = {};
  Map<int, NoteRecord> _notes = {};
  Map<int, String> _tiers = {};
  Map<int, int> _elo = {};
  int _duelCount = 0;
  String _profileUpdatedAt = '';

  Timer? _cloudPushDebounce;

  bool _loading = true;
  int _activeTab = 0;
  bool _gunsOnly = true;
  String _selectedClass = 'All';
  String _variantFilter = 'all'; // 'all' | 'base' | 'unique' | 'favorites' | 'notes'
  String _sortBy = 'overall';
  bool _sortDesc = true;
  String _rankSubView = 'tiers';
  bool _showFormula = false;

  double _wDamage = 35;
  double _wAccuracy = 25;
  double _wRange = 20;
  double _wHandling = 20;

  int? _duelA;
  int? _duelB;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _auth.addListener(_onAuthChanged);
    _initData();
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _auth.removeListener(_onAuthChanged);
    _cloudPushDebounce?.cancel();
    _searchCtrl.dispose();
    super.dispose();
  }

  void _onAuthChanged() {
    if (mounted) setState(() {});
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed && _auth.signedIn && !_loading) {
      _syncCloudNow(pushAfterMerge: false, silent: true);
    }
  }

  List<int> _normalizeOrder(List<int> candidate) {
    final base = candidate.isNotEmpty ? <int>[...candidate] : <int>[..._defaultOrder];
    final seen = base.toSet();
    for (final id in _defaultOrder) {
      if (!seen.contains(id)) base.add(id);
    }
    return base;
  }

  UserProfileSnapshot _exportCurrentSnapshot() {
    return UserProfileSnapshot(
      updatedAt: _profileUpdatedAt.isNotEmpty
          ? _profileUpdatedAt
          : DateTime.now().toUtc().toIso8601String(),
      email: _auth.userEmail,
      displayName: _auth.userDisplayName,
      favorites: Map<int, FavoriteRecord>.from(_favorites),
      notes: Map<int, NoteRecord>.from(_notes),
      tiers: Map<int, String>.from(_tiers),
      customOrder: List<int>.from(_customOrder),
      elo: Map<int, int>.from(_elo),
      duelCount: _duelCount,
      weights: <String, double>{
        'damage': _wDamage,
        'accuracy': _wAccuracy,
        'range': _wRange,
        'handling': _wHandling,
      },
    );
  }

  void _applySnapshot(UserProfileSnapshot snap) {
    _favorites = Map<int, FavoriteRecord>.from(snap.favorites);
    _notes = Map<int, NoteRecord>.from(snap.notes);
    _tiers = Map<int, String>.from(snap.tiers);
    _customOrder = _normalizeOrder(snap.customOrder);
    _elo = Map<int, int>.from(snap.elo);
    _duelCount = snap.duelCount;
    _wDamage = snap.weights['damage'] ?? 35;
    _wAccuracy = snap.weights['accuracy'] ?? 25;
    _wRange = snap.weights['range'] ?? 20;
    _wHandling = snap.weights['handling'] ?? 20;
    _profileUpdatedAt = snap.updatedAt;
  }

  bool _isFavorite(int weaponId) => _favorites[weaponId]?.favorited == true;

  String _noteText(int weaponId) => _notes[weaponId]?.text ?? '';

  int get _favoriteCount => _favorites.values.where((f) => f.favorited).length;

  int get _noteCount => _notes.values.where((n) => n.text.trim().isNotEmpty).length;

  void _toggleFavorite(WeaponItem w) {
    final nextFav = !_isFavorite(w.id);
    setState(() {
      _favorites[w.id] = FavoriteRecord(
        weaponId: w.id,
        weaponName: w.name,
        favorited: nextFav,
        updatedAt: DateTime.now().toUtc().toIso8601String(),
      );
    });
    _persist();
    if (_auth.signedIn) {
      _toast(
        nextFav
            ? '★ ${w.name} saved to your Google Drive'
            : '${w.name} removed from favorites',
      );
    } else {
      _toast(
        nextFav
            ? '★ ${w.name} favorited — Sign in with Google to save to Drive'
            : '${w.name} removed from favorites',
      );
    }
  }

  void _saveWeaponNote(WeaponItem w, String rawText, {bool showFeedback = false}) {
    setState(() {
      _notes[w.id] = NoteRecord(
        weaponId: w.id,
        weaponName: w.name,
        text: rawText,
        updatedAt: DateTime.now().toUtc().toIso8601String(),
      );
    });
    _persist();
    if (showFeedback) {
      if (rawText.trim().isNotEmpty) {
        _toast(
          _auth.signedIn
              ? 'Note saved to ${_auth.userEmail}\'s Google Drive'
              : 'Note saved locally — Sign in with Google to sync to Drive',
        );
      } else {
        _toast('Note cleared');
      }
    }
  }

  Future<void> _handleGoogleSignIn() async {
    final current = _exportCurrentSnapshot();
    final synced = await _auth.signInAndSync(current);
    if (!mounted) return;
    if (synced != null && _auth.signedIn) {
      setState(() {
        _applySnapshot(synced);
      });
      _toast('Signed in as ${_auth.userEmail} • Synced to Google Drive');
    }
  }

  Future<void> _handleGoogleSignOut() async {
    _cloudPushDebounce?.cancel();
    final prevEmail = _auth.userEmail;
    final guestSnap = await _auth.signOut();
    if (!mounted) return;
    setState(() {
      _applySnapshot(guestSnap);
      if (_variantFilter == 'favorites' || _variantFilter == 'notes') {
        _variantFilter = 'all';
      }
    });
    _toast(prevEmail.isNotEmpty ? 'Signed out of $prevEmail' : 'Signed out');
  }

  Future<void> _syncCloudNow({bool pushAfterMerge = true, bool silent = false}) async {
    if (!_auth.signedIn) return;
    final merged = await _auth.syncWithGoogleDrive(
      _exportCurrentSnapshot(),
      pushAfterMerge: pushAfterMerge,
    );
    if (!mounted) return;
    setState(() {
      _applySnapshot(merged);
    });
    if (!silent) {
      _toast('Favorites & notes synced to Google Drive');
    }
  }

  Future<void> _openExternalUrl(String rawUrl) async {
    if (rawUrl.trim().isEmpty) return;
    try {
      await launchUrl(Uri.parse(rawUrl), mode: LaunchMode.externalApplication);
    } catch (_) {}
  }

  List<WeaponLocation> _fullLocationsFor(WeaponItem w) {
    if (!w.allAmmuStores) return w.specificLocations;
    final shops = _allStores.map(
      (st) => WeaponLocation(
        type: 'Gun Store',
        name: st.name,
        area: st.area,
        detail: '${st.inventory} Inventory Ammu-Nation distributor in ${st.area}.',
        badge: w.price ?? st.inventory,
        mapUrl: st.mapUrl,
      ),
    );
    return [...w.specificLocations, ...shops];
  }

  Future<void> _initData() async {
    final rawJson = await rootBundle.loadString('assets/gta6_weapons.json');
    final rootDecoded = jsonDecode(rawJson);
    List<StoreItem> stores = [];
    List<Map<String, dynamic>> rawWeapons;
    if (rootDecoded is Map<String, dynamic>) {
      stores = ((rootDecoded['stores'] as List?) ?? const [])
          .cast<Map<String, dynamic>>()
          .map(StoreItem.fromJson)
          .toList();
      rawWeapons = ((rootDecoded['weapons'] as List?) ?? const []).cast<Map<String, dynamic>>();
    } else {
      rawWeapons = (rootDecoded as List).cast<Map<String, dynamic>>();
    }

    final items = rawWeapons.map(WeaponItem.fromJson).toList();
    final map = {for (final w in items) w.id: w};

    final defOrder = [...items]
      ..sort((a, b) {
        if (a.isFirearm != b.isFirearm) return a.isFirearm ? -1 : 1;
        final oa = a.overall ?? -1;
        final ob = b.overall ?? -1;
        if (ob != oa) return ob.compareTo(oa);
        final da = a.damage ?? -1;
        final db = b.damage ?? -1;
        if (db != da) return db.compareTo(da);
        return a.name.compareTo(b.name);
      });

    _allStores = stores;
    _allWeapons = items;
    _byId = map;
    _defaultOrder = defOrder.map((w) => w.id).toList();

    final initialSnap = await _auth.loadInitialProfile();

    if (!mounted) return;
    setState(() {
      _applySnapshot(initialSnap);
      _loading = false;
      _pickDuelPair();
    });

    if (_auth.signedIn) {
      unawaited(_syncCloudNow(pushAfterMerge: false, silent: true));
    }
  }

  Future<void> _persist() async {
    _profileUpdatedAt = DateTime.now().toUtc().toIso8601String();
    final snap = _exportCurrentSnapshot();
    await _auth.saveLocalSnapshot(snap);
    if (_auth.signedIn) {
      _cloudPushDebounce?.cancel();
      _cloudPushDebounce = Timer(const Duration(milliseconds: 550), () {
        _syncCloudNow(pushAfterMerge: true, silent: true);
      });
    }
  }

  int _getElo(int id) {
    final existing = _elo[id];
    if (existing != null) return existing;
    final w = _byId[id];
    if (w?.overall != null) return 1100 + (w!.overall! * 35).round();
    return 1200;
  }

  List<WeaponItem> get _scopedWeapons =>
      _gunsOnly ? _allWeapons.where((w) => w.isFirearm).toList() : _allWeapons;

  List<MapEntry<String, int>> get _availableClasses {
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
    final counts = <String, int>{};
    for (final w in _scopedWeapons) {
      counts[w.weaponClass] = (counts[w.weaponClass] ?? 0) + 1;
    }
    return order.where(counts.containsKey).map((c) => MapEntry(c, counts[c]!)).toList();
  }

  double? _statValue(WeaponItem w, String key) {
    switch (key) {
      case 'damage':
        return w.damage;
      case 'accuracy':
        return w.accuracy;
      case 'range':
        return w.range;
      case 'handling':
        return w.handling;
      case 'ammoCapacity':
        return w.ammoCapacity?.toDouble();
      case 'priceValue':
        return w.priceValue?.toDouble();
      case 'locationCount':
        return w.locationCount.toDouble();
      case 'elo':
        return _getElo(w.id).toDouble();
      default:
        return w.overall;
    }
  }

  List<WeaponItem> get _filteredAndSorted {
    final q = _searchCtrl.text.trim().toLowerCase();
    final rankIndex = <int, int>{};
    for (var i = 0; i < _customOrder.length; i++) {
      rankIndex[_customOrder[i]] = i;
    }

    final list = _scopedWeapons.where((w) {
      if (_selectedClass != 'All' && w.weaponClass != _selectedClass) return false;
      if (_variantFilter == 'base' && w.isUniqueVariant) return false;
      if (_variantFilter == 'unique' && !w.isUniqueVariant) return false;
      if (_variantFilter == 'favorites' && !_isFavorite(w.id)) return false;
      if (_variantFilter == 'notes' && _noteText(w.id).trim().isEmpty) return false;
      if (q.isNotEmpty) {
        final locs = _fullLocationsFor(w);
        final locHay = locs.map((l) => '${l.name} ${l.area} ${l.detail}').join(' ');
        final hay = [
          w.name,
          w.manufacturer,
          w.realLife,
          w.weaponClass,
          w.baseModel,
          w.description,
          w.locationSummary,
          _noteText(w.id),
          locHay,
        ].whereType<String>().join(' ').toLowerCase();
        if (!hay.contains(q)) return false;
      }
      return true;
    }).toList();

    final dir = _sortDesc ? -1 : 1;
    list.sort((a, b) {
      if (_sortBy == 'favorites') {
        final fa = _isFavorite(a.id) ? 1 : 0;
        final fb = _isFavorite(b.id) ? 1 : 0;
        if (fa != fb) return dir * fa.compareTo(fb);
        return (b.overall ?? -1).compareTo(a.overall ?? -1);
      }
      if (_sortBy == 'name') {
        return (_sortDesc ? -1 : 1) * a.name.compareTo(b.name);
      }
      if (_sortBy == 'myRank') {
        final ra = rankIndex[a.id] ?? 9999;
        final rb = rankIndex[b.id] ?? 9999;
        return _sortDesc ? ra.compareTo(rb) : rb.compareTo(ra);
      }
      final va = _statValue(a, _sortBy);
      final vb = _statValue(b, _sortBy);
      if (va == null && vb == null) return a.name.compareTo(b.name);
      if (va == null) return 1;
      if (vb == null) return -1;
      if (va != vb) return dir * va.compareTo(vb);
      return a.name.compareTo(b.name);
    });
    return list;
  }

  void _cycleTier(WeaponItem w) {
    final cur = _tiers[w.id];
    setState(() {
      if (cur == null) {
        _tiers[w.id] = 'S';
      } else {
        final idx = kTiers.indexOf(cur);
        if (idx >= 0 && idx < kTiers.length - 1) {
          _tiers[w.id] = kTiers[idx + 1];
        } else {
          _tiers.remove(w.id);
        }
      }
    });
    _persist();
  }

  void _applyWeightedFormula() {
    final total = max(1.0, _wDamage + _wAccuracy + _wRange + _wHandling);
    double score(WeaponItem w) {
      if (w.damage == null && w.accuracy == null && w.range == null && w.handling == null) {
        return -1;
      }
      return ((w.damage ?? 0) * _wDamage +
              (w.accuracy ?? 0) * _wAccuracy +
              (w.range ?? 0) * _wRange +
              (w.handling ?? 0) * _wHandling) /
          total;
    }

    final sorted = [..._allWeapons]
      ..sort((a, b) {
        if (a.isFirearm != b.isFirearm) return a.isFirearm ? -1 : 1;
        final sa = score(a);
        final sb = score(b);
        if (sb != sa) return sb.compareTo(sa);
        return a.name.compareTo(b.name);
      });

    setState(() {
      _customOrder = sorted.map((w) => w.id).toList();
      final rated = sorted.where((w) => w.isFirearm && score(w) >= 0).toList();
      for (var i = 0; i < rated.length; i++) {
        final pct = i / max(1, rated.length);
        if (pct < 0.10) {
          _tiers[rated[i].id] = 'S';
        } else if (pct < 0.30) {
          _tiers[rated[i].id] = 'A';
        } else if (pct < 0.65) {
          _tiers[rated[i].id] = 'B';
        } else if (pct < 0.88) {
          _tiers[rated[i].id] = 'C';
        } else {
          _tiers[rated[i].id] = 'D';
        }
      }
    });
    _persist();
    _toast('Ranked & tiered all 175 guns by custom formula');
  }

  void _pickDuelPair() {
    final pool = _scopedWeapons
        .where((w) => _selectedClass == 'All' || w.weaponClass == _selectedClass)
        .toList();
    if (pool.length < 2) {
      _duelA = null;
      _duelB = null;
      return;
    }
    final i = _rng.nextInt(pool.length);
    var j = _rng.nextInt(pool.length - 1);
    if (j >= i) j += 1;
    _duelA = pool[i].id;
    _duelB = pool[j].id;
  }

  void _resolveDuel(int? winnerId) {
    final a = _duelA;
    final b = _duelB;
    if (a == null || b == null) return;
    setState(() {
      if (winnerId != null) {
        final rA = _getElo(a);
        final rB = _getElo(b);
        final eA = 1.0 / (1.0 + pow(10, (rB - rA) / 400.0));
        final eB = 1.0 - eA;
        final sA = winnerId == a ? 1.0 : 0.0;
        final sB = winnerId == b ? 1.0 : 0.0;
        _elo[a] = (rA + 32 * (sA - eA)).round();
        _elo[b] = (rB + 32 * (sB - eB)).round();
        _duelCount += 1;

        _customOrder.sort((x, y) {
          final wx = _byId[x]!;
          final wy = _byId[y]!;
          if (wx.isFirearm != wy.isFirearm) return wx.isFirearm ? -1 : 1;
          final d = _getElo(y).compareTo(_getElo(x));
          if (d != 0) return d;
          return (wy.overall ?? -1).compareTo(wx.overall ?? -1);
        });
      }
      _pickDuelPair();
    });
    _persist();
  }

  void _toast(String msg) {
    if (!mounted) return;
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(
        SnackBar(
          content: Text(msg, style: const TextStyle(color: kTextPrimary, fontSize: 13)),
          backgroundColor: kBgSubCard,
          behavior: SnackBarBehavior.floating,
          margin: const EdgeInsets.fromLTRB(24, 0, 24, 90),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(999),
            side: BorderSide(color: kAccentOrange.withValues(alpha: 0.45)),
          ),
          duration: const Duration(milliseconds: 1900),
        ),
      );
  }

  String _fmt(double? v) => v == null ? '—' : v.toStringAsFixed(1);

  IconData _classIcon(String cls) {
    final c = cls.toLowerCase();
    if (c.contains('handgun')) return Icons.gps_fixed_rounded;
    if (c.contains('shotgun')) return Icons.blur_on_rounded;
    if (c.contains('sniper')) return Icons.my_location_rounded;
    if (c.contains('launcher')) return Icons.rocket_launch_rounded;
    if (c.contains('melee') || c.contains('throw')) return Icons.bolt_rounded;
    return Icons.adjust_rounded;
  }

  IconData _locIcon(String locType) {
    if (locType == 'Gun Store' || locType == 'Exclusive Shop') return Icons.storefront_rounded;
    if (locType == 'Illegal Operation') return Icons.shield_outlined;
    if (locType == 'Story Mission') return Icons.star_border_rounded;
    return Icons.location_on_outlined;
  }

  Widget _googleGBadge({double size = 16}) {
    return Container(
      width: size,
      height: size,
      alignment: Alignment.center,
      decoration: const BoxDecoration(
        color: Colors.white,
        shape: BoxShape.circle,
      ),
      child: Text(
        'G',
        style: TextStyle(
          fontSize: size * 0.68,
          fontWeight: FontWeight.w900,
          color: const Color(0xFF4285F4),
          height: 1.0,
        ),
      ),
    );
  }

  Widget _userAvatarCircle({double size = 24}) {
    final initial = (_auth.userDisplayName.isNotEmpty
            ? _auth.userDisplayName
            : (_auth.userEmail.isNotEmpty ? _auth.userEmail : 'G'))
        .trim()
        .substring(0, 1)
        .toUpperCase();
    return Container(
      width: size,
      height: size,
      decoration: BoxDecoration(
        color: kAccentOrange.withValues(alpha: 0.22),
        shape: BoxShape.circle,
      ),
      clipBehavior: Clip.antiAlias,
      alignment: Alignment.center,
      child: _auth.userPhotoUrl.isNotEmpty
          ? Image.network(
              _auth.userPhotoUrl,
              fit: BoxFit.cover,
              errorBuilder: (_, _, _) => Text(
                initial,
                style: TextStyle(
                  fontSize: size * 0.48,
                  fontWeight: FontWeight.w700,
                  color: kAccentOrange,
                ),
              ),
            )
          : Text(
              initial,
              style: TextStyle(
                fontSize: size * 0.48,
                fontWeight: FontWeight.w700,
                color: kAccentOrange,
              ),
            ),
    );
  }

  Widget _favoriteIconBtn(WeaponItem w, {VoidCallback? afterTap}) {
    final fav = _isFavorite(w.id);
    return GestureDetector(
      onTap: () {
        _toggleFavorite(w);
        afterTap?.call();
      },
      child: Container(
        width: 30,
        height: 30,
        alignment: Alignment.center,
        decoration: BoxDecoration(
          color: fav ? kAccentAmber.withValues(alpha: 0.18) : kBgSubCard,
          borderRadius: BorderRadius.circular(9),
          border: Border.all(
            color: fav ? kAccentAmber.withValues(alpha: 0.48) : kBorderSubtle,
          ),
        ),
        child: Icon(
          fav ? Icons.star_rounded : Icons.star_border_rounded,
          size: 16,
          color: fav ? kAccentAmber : kTextMuted,
        ),
      ),
    );
  }

  Widget _weaponThumb(WeaponItem w, {double width = 66, double height = 44}) {
    final url = w.thumbnailUrl.isNotEmpty ? w.thumbnailUrl : w.imageUrl;
    return Container(
      width: width,
      height: height,
      decoration: BoxDecoration(
        color: const Color(0xFF111216),
        borderRadius: BorderRadius.circular(11),
        border: Border.all(color: kBorderSubtle),
      ),
      clipBehavior: Clip.antiAlias,
      child: url.isEmpty
          ? Icon(_classIcon(w.weaponClass), color: kAccentOrange.withValues(alpha: 0.8), size: 20)
          : Image.network(
              url,
              fit: BoxFit.cover,
              errorBuilder: (_, _, _) => Icon(
                _classIcon(w.weaponClass),
                color: kAccentOrange.withValues(alpha: 0.8),
                size: 20,
              ),
            ),
    );
  }

  Color _tierColor(String? t) {
    switch (t) {
      case 'S':
        return kAccentOrange;
      case 'A':
        return kAccentAmber;
      case 'B':
        return kTextPrimary;
      case 'C':
        return kTextSecondary;
      case 'D':
        return kTextMuted;
      default:
        return kTextSecondary;
    }
  }

  Widget _buildLocationRowWidget(WeaponLocation loc, int number) {
    final subBits = [loc.type, loc.area, loc.badge].where((s) => s.isNotEmpty).join(' • ');
    return Container(
      margin: const EdgeInsets.only(bottom: 8),
      padding: const EdgeInsets.all(11),
      decoration: BoxDecoration(
        color: kBgSubCard,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: kBorderSubtle),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            width: 30,
            height: 30,
            margin: const EdgeInsets.only(top: 1),
            decoration: BoxDecoration(
              color: kAccentOrange.withValues(alpha: 0.16),
              shape: BoxShape.circle,
            ),
            child: Icon(_locIcon(loc.type), size: 15, color: kAccentOrange),
          ),
          const SizedBox(width: 11),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  '$number. ${loc.name}',
                  style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600),
                ),
                const SizedBox(height: 2),
                Text(
                  subBits,
                  style: const TextStyle(fontSize: 11.5, color: kAccentOrange),
                ),
                if (loc.detail.isNotEmpty) ...[
                  const SizedBox(height: 3),
                  Text(
                    loc.detail,
                    style: const TextStyle(fontSize: 12, color: kTextSecondary, height: 1.38),
                  ),
                ],
              ],
            ),
          ),
          if (loc.mapUrl.isNotEmpty) ...[
            const SizedBox(width: 8),
            GestureDetector(
              onTap: () => _openExternalUrl(loc.mapUrl),
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 5),
                decoration: BoxDecoration(
                  color: Colors.white.withValues(alpha: 0.06),
                  borderRadius: BorderRadius.circular(8),
                  border: Border.all(color: kBorderSubtle),
                ),
                child: const Text(
                  'Map ↗',
                  style: TextStyle(fontSize: 11.5, fontWeight: FontWeight.w600),
                ),
              ),
            ),
          ],
        ],
      ),
    );
  }

  void _openSsoSheet() {
    showModalBottomSheet<void>(
      context: context,
      backgroundColor: const Color(0xFF111215),
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) {
        return ListenableBuilder(
          listenable: _auth,
          builder: (ctx, _) {
            if (!_auth.signedIn) {
              return Padding(
                padding: const EdgeInsets.fromLTRB(20, 18, 20, 32),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        const Text(
                          'Google Account Sync',
                          style: TextStyle(fontSize: 14.5, fontWeight: FontWeight.w700),
                        ),
                        _circleIconBtn(
                          icon: Icons.close_rounded,
                          onTap: () => Navigator.pop(ctx),
                        ),
                      ],
                    ),
                    const SizedBox(height: 14),
                    const Text(
                      'Zero-Key Single Sign-On',
                      style: TextStyle(
                        fontSize: 12,
                        color: kAccentOrange,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                    const SizedBox(height: 4),
                    const Text(
                      'Save Favorites & Notes to Your Google Drive',
                      style: TextStyle(fontSize: 21, fontWeight: FontWeight.w700, height: 1.2),
                    ),
                    const SizedBox(height: 8),
                    const Text(
                      'Sign in with your Google account in one tap — no OAuth keys or setup required. Your weapon favorites, personal notes, and rankings are attached to your login and stored privately in your own Google Drive.',
                      style: TextStyle(fontSize: 13, color: kTextSecondary, height: 1.45),
                    ),
                    const SizedBox(height: 18),
                    SizedBox(
                      width: double.infinity,
                      child: ElevatedButton.icon(
                        style: ElevatedButton.styleFrom(
                          backgroundColor: kTextPrimary,
                          foregroundColor: const Color(0xFF111216),
                          padding: const EdgeInsets.symmetric(vertical: 13),
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(13)),
                        ),
                        onPressed: _auth.signingIn
                            ? null
                            : () async {
                                await _handleGoogleSignIn();
                                if (ctx.mounted && _auth.signedIn) {
                                  Navigator.pop(ctx);
                                }
                              },
                        icon: _googleGBadge(size: 18),
                        label: Text(
                          _auth.signingIn ? 'Connecting to Google…' : 'Continue with Google',
                          style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w700),
                        ),
                      ),
                    ),
                  ],
                ),
              );
            }

            return Padding(
              padding: const EdgeInsets.fromLTRB(20, 18, 20, 32),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Text(
                        'Google Drive Sync',
                        style: TextStyle(fontSize: 14.5, fontWeight: FontWeight.w700),
                      ),
                      _circleIconBtn(
                        icon: Icons.close_rounded,
                        onTap: () => Navigator.pop(ctx),
                      ),
                    ],
                  ),
                  const SizedBox(height: 14),
                  Container(
                    padding: const EdgeInsets.all(14),
                    decoration: BoxDecoration(
                      color: kBgCard,
                      borderRadius: BorderRadius.circular(18),
                      border: Border.all(color: kBorderSubtle),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            _userAvatarCircle(size: 40),
                            const SizedBox(width: 12),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    _auth.userDisplayName.isNotEmpty
                                        ? _auth.userDisplayName
                                        : 'Google User',
                                    style: const TextStyle(
                                      fontSize: 15,
                                      fontWeight: FontWeight.w700,
                                    ),
                                  ),
                                  Text(
                                    _auth.userEmail,
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: const TextStyle(fontSize: 12.5, color: kTextSecondary),
                                  ),
                                ],
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 10),
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                          decoration: BoxDecoration(
                            color: kAccentGreen.withValues(alpha: 0.12),
                            borderRadius: BorderRadius.circular(999),
                            border: Border.all(color: kAccentGreen.withValues(alpha: 0.28)),
                          ),
                          child: Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Icon(
                                _auth.syncing ? Icons.sync_rounded : Icons.cloud_done_rounded,
                                size: 14,
                                color: kAccentGreen,
                              ),
                              const SizedBox(width: 6),
                              Flexible(
                                child: Text(
                                  _auth.syncing
                                      ? 'Syncing with your Google Drive…'
                                      : 'Stored in Drive (${GoogleDriveAuthService.driveRootFolderName}/${GoogleDriveAuthService.driveUserFileName})',
                                  style: const TextStyle(
                                    fontSize: 11.5,
                                    color: kAccentGreen,
                                    fontWeight: FontWeight.w600,
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(height: 12),
                        Row(
                          children: [
                            Expanded(
                              child: _kvTile('Saved Favorites', '★ $_favoriteCount Items'),
                            ),
                            const SizedBox(width: 9),
                            Expanded(
                              child: _kvTile('Personal Notes', '📝 $_noteCount Items'),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 12),
                  Row(
                    children: [
                      Expanded(
                        child: ElevatedButton(
                          style: ElevatedButton.styleFrom(
                            backgroundColor: kAccentOrange,
                            foregroundColor: Colors.white,
                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(11)),
                          ),
                          onPressed: _auth.syncing
                              ? null
                              : () => _syncCloudNow(pushAfterMerge: true, silent: false),
                          child: Text(_auth.syncing ? 'Syncing…' : 'Sync Now'),
                        ),
                      ),
                      if (_auth.driveWebViewLink.isNotEmpty) ...[
                        const SizedBox(width: 10),
                        Expanded(
                          child: OutlinedButton(
                            style: OutlinedButton.styleFrom(
                              foregroundColor: kTextPrimary,
                              side: const BorderSide(color: kBorderSubtle),
                              shape: RoundedRectangleBorder(
                                borderRadius: BorderRadius.circular(11),
                              ),
                            ),
                            onPressed: () => _openExternalUrl(_auth.driveWebViewLink),
                            child: const Text('Open Drive ↗'),
                          ),
                        ),
                      ],
                    ],
                  ),
                  const SizedBox(height: 8),
                  SizedBox(
                    width: double.infinity,
                    child: OutlinedButton(
                      style: OutlinedButton.styleFrom(
                        foregroundColor: kTextSecondary,
                        side: const BorderSide(color: kBorderSubtle),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(11)),
                      ),
                      onPressed: () async {
                        Navigator.pop(ctx);
                        await _handleGoogleSignOut();
                      },
                      child: const Text('Sign Out'),
                    ),
                  ),
                ],
              ),
            );
          },
        );
      },
    );
  }

  void _openDetails(WeaponItem initial) {
    final noteCtrl = TextEditingController(text: _noteText(initial.id));
    Timer? noteDebounce;

    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: const Color(0xFF111215),
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) {
        return StatefulBuilder(
          builder: (ctx, setModalState) {
            final w = _byId[initial.id]!;
            final tier = _tiers[w.id];
            final fav = _isFavorite(w.id);
            final rankPos = _customOrder.indexOf(w.id) + 1;
            final allLocs = _fullLocationsFor(w);
            final worldOrExcl = allLocs.where((l) => l.type != 'Gun Store').toList();
            final stdStores = allLocs.where((l) => l.type == 'Gun Store').toList();

            return Padding(
              padding: EdgeInsets.only(bottom: MediaQuery.of(ctx).viewInsets.bottom),
              child: DraggableScrollableSheet(
                expand: false,
                initialChildSize: 0.88,
                minChildSize: 0.55,
                maxChildSize: 0.95,
                builder: (_, scrollCtrl) {
                  return ListView(
                    controller: scrollCtrl,
                    padding: const EdgeInsets.fromLTRB(18, 16, 18, 32),
                    children: [
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          _circleIconBtn(
                            icon: Icons.chevron_left_rounded,
                            onTap: () => Navigator.pop(ctx),
                          ),
                          Row(
                            children: [
                              GestureDetector(
                                onTap: () {
                                  _toggleFavorite(w);
                                  setModalState(() {});
                                },
                                child: Container(
                                  padding: const EdgeInsets.symmetric(horizontal: 11, vertical: 7),
                                  decoration: BoxDecoration(
                                    color: fav
                                        ? kAccentAmber.withValues(alpha: 0.18)
                                        : kBgSubCard,
                                    borderRadius: BorderRadius.circular(11),
                                    border: Border.all(
                                      color: fav
                                          ? kAccentAmber.withValues(alpha: 0.5)
                                          : kBorderSubtle,
                                    ),
                                  ),
                                  child: Row(
                                    children: [
                                      Icon(
                                        fav ? Icons.star_rounded : Icons.star_border_rounded,
                                        size: 15,
                                        color: fav ? kAccentAmber : kTextSecondary,
                                      ),
                                      const SizedBox(width: 5),
                                      Text(
                                        fav ? 'Favorited' : 'Favorite',
                                        style: TextStyle(
                                          fontSize: 12,
                                          fontWeight: FontWeight.w600,
                                          color: fav ? kAccentAmber : kTextPrimary,
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                              ),
                              const SizedBox(width: 8),
                              GestureDetector(
                                onTap: () {
                                  setState(() {
                                    _customOrder.remove(w.id);
                                    _customOrder.insert(0, w.id);
                                  });
                                  setModalState(() {});
                                  _persist();
                                  _toast('${w.name} pinned to #1');
                                },
                                child: Container(
                                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                                  decoration: BoxDecoration(
                                    color: kBgSubCard,
                                    borderRadius: BorderRadius.circular(11),
                                    border: Border.all(color: kBorderSubtle),
                                  ),
                                  child: Text(
                                    'Pin #1 (#$rankPos)',
                                    style: const TextStyle(
                                      fontSize: 12,
                                      fontWeight: FontWeight.w600,
                                    ),
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ],
                      ),
                      const SizedBox(height: 14),
                      Text(
                        [w.weaponClass, w.manufacturer].whereType<String>().join(' • '),
                        style: const TextStyle(
                          color: kAccentOrange,
                          fontSize: 12,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        w.name,
                        style: const TextStyle(
                          fontSize: 24,
                          fontWeight: FontWeight.w700,
                          letterSpacing: -0.5,
                        ),
                      ),
                      const SizedBox(height: 12),
                      Container(
                        padding: const EdgeInsets.all(14),
                        decoration: BoxDecoration(
                          color: kBgCard,
                          borderRadius: BorderRadius.circular(18),
                          border: Border.all(color: kBorderSubtle),
                        ),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: [
                                Expanded(
                                  child: Column(
                                    crossAxisAlignment: CrossAxisAlignment.start,
                                    children: [
                                      const Text(
                                        'Based On (Real Life)',
                                        style: TextStyle(fontSize: 12, color: kTextSecondary),
                                      ),
                                      const SizedBox(height: 2),
                                      Text(
                                        w.realLife ?? w.baseModel ?? 'Original Design',
                                        style: const TextStyle(
                                          fontSize: 13.5,
                                          fontWeight: FontWeight.w600,
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                                Column(
                                  crossAxisAlignment: CrossAxisAlignment.end,
                                  children: [
                                    const Text(
                                      'Overall',
                                      style: TextStyle(fontSize: 12, color: kTextSecondary),
                                    ),
                                    Text(
                                      '★ ${_fmt(w.overall)}',
                                      style: const TextStyle(
                                        fontSize: 15.5,
                                        fontWeight: FontWeight.w700,
                                        color: kAccentOrange,
                                      ),
                                    ),
                                  ],
                                ),
                              ],
                            ),
                            const SizedBox(height: 12),
                            _weaponThumb(w, width: double.infinity, height: 165),
                            if (w.description.isNotEmpty) ...[
                              const SizedBox(height: 12),
                              Text(
                                '"${w.description}"',
                                style: const TextStyle(
                                  fontSize: 12.5,
                                  color: kTextSecondary,
                                  height: 1.4,
                                ),
                              ),
                            ],
                            const SizedBox(height: 14),
                            _statBarRow('Damage', w.damage),
                            _statBarRow('Accuracy', w.accuracy),
                            _statBarRow('Range', w.range),
                            _statBarRow('Handling', w.handling),
                            _statBarRow('Overall', w.overall),
                          ],
                        ),
                      ),
                      const SizedBox(height: 11),
                      // Personal Notes Attached to Google Login & Synced to Google Drive
                      Container(
                        padding: const EdgeInsets.all(14),
                        decoration: BoxDecoration(
                          color: kBgCard,
                          borderRadius: BorderRadius.circular(18),
                          border: Border.all(color: kBorderSubtle),
                        ),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: [
                                const Text(
                                  'Personal Notes',
                                  style: TextStyle(fontSize: 14, fontWeight: FontWeight.w700),
                                ),
                                if (_auth.signedIn)
                                  Flexible(
                                    child: Text(
                                      '● Synced to ${_auth.userEmail}',
                                      maxLines: 1,
                                      overflow: TextOverflow.ellipsis,
                                      style: const TextStyle(
                                        fontSize: 11.5,
                                        color: kAccentGreen,
                                        fontWeight: FontWeight.w600,
                                      ),
                                    ),
                                  )
                                else
                                  GestureDetector(
                                    onTap: () async {
                                      await _handleGoogleSignIn();
                                      setModalState(() {});
                                    },
                                    child: const Text(
                                      'Sign in with Google to save to Drive',
                                      style: TextStyle(
                                        fontSize: 11.5,
                                        color: kAccentOrange,
                                        fontWeight: FontWeight.w600,
                                      ),
                                    ),
                                  ),
                              ],
                            ),
                            const SizedBox(height: 9),
                            Container(
                              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
                              decoration: BoxDecoration(
                                color: kBgSubCard,
                                borderRadius: BorderRadius.circular(12),
                                border: Border.all(color: kBorderSubtle),
                              ),
                              child: TextField(
                                controller: noteCtrl,
                                minLines: 3,
                                maxLines: 6,
                                style: const TextStyle(fontSize: 13, color: kTextPrimary),
                                decoration: InputDecoration(
                                  hintText:
                                      'Write loadout notes, attachments, or spawn reminders for ${w.name}...',
                                  hintStyle: const TextStyle(color: kTextMuted, fontSize: 12.5),
                                  border: InputBorder.none,
                                ),
                                onChanged: (val) {
                                  noteDebounce?.cancel();
                                  noteDebounce = Timer(const Duration(milliseconds: 420), () {
                                    _saveWeaponNote(w, val, showFeedback: false);
                                  });
                                  setModalState(() {});
                                },
                              ),
                            ),
                            const SizedBox(height: 8),
                            Row(
                              mainAxisAlignment: MainAxisAlignment.end,
                              children: [
                                if (noteCtrl.text.trim().isNotEmpty) ...[
                                  OutlinedButton(
                                    style: OutlinedButton.styleFrom(
                                      foregroundColor: kTextSecondary,
                                      side: const BorderSide(color: kBorderSubtle),
                                      visualDensity: VisualDensity.compact,
                                      shape: RoundedRectangleBorder(
                                        borderRadius: BorderRadius.circular(10),
                                      ),
                                    ),
                                    onPressed: () {
                                      noteDebounce?.cancel();
                                      noteCtrl.clear();
                                      _saveWeaponNote(w, '', showFeedback: true);
                                      setModalState(() {});
                                    },
                                    child: const Text('Clear', style: TextStyle(fontSize: 12)),
                                  ),
                                  const SizedBox(width: 8),
                                ],
                                ElevatedButton(
                                  style: ElevatedButton.styleFrom(
                                    backgroundColor: kAccentOrange,
                                    foregroundColor: Colors.white,
                                    visualDensity: VisualDensity.compact,
                                    shape: RoundedRectangleBorder(
                                      borderRadius: BorderRadius.circular(10),
                                    ),
                                  ),
                                  onPressed: () {
                                    noteDebounce?.cancel();
                                    _saveWeaponNote(w, noteCtrl.text, showFeedback: true);
                                    setModalState(() {});
                                  },
                                  child: const Text('Save Note', style: TextStyle(fontSize: 12)),
                                ),
                              ],
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(height: 11),
                      // Every Location Found Section
                      Container(
                        padding: const EdgeInsets.all(14),
                        decoration: BoxDecoration(
                          color: kBgCard,
                          borderRadius: BorderRadius.circular(18),
                          border: Border.all(color: kBorderSubtle),
                        ),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: [
                                Text(
                                  'Every Location Found (${allLocs.length})',
                                  style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w700),
                                ),
                                Flexible(
                                  child: Text(
                                    w.locationSummary,
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: const TextStyle(
                                      fontSize: 12,
                                      color: kAccentOrange,
                                      fontWeight: FontWeight.w600,
                                    ),
                                  ),
                                ),
                              ],
                            ),
                            const SizedBox(height: 10),
                            if (worldOrExcl.isNotEmpty && stdStores.isNotEmpty)
                              Padding(
                                padding: const EdgeInsets.only(bottom: 6),
                                child: Text(
                                  'Open-World Spawns & Special (${worldOrExcl.length})',
                                  style: const TextStyle(
                                    fontSize: 12,
                                    color: kAccentOrange,
                                    fontWeight: FontWeight.w600,
                                  ),
                                ),
                              ),
                            for (var i = 0; i < worldOrExcl.length; i++)
                              _buildLocationRowWidget(worldOrExcl[i], i + 1),
                            if (stdStores.isNotEmpty) ...[
                              Padding(
                                padding: const EdgeInsets.only(top: 4, bottom: 6),
                                child: Text(
                                  'Ammu-Nation & Gun Stores (${stdStores.length})',
                                  style: const TextStyle(
                                    fontSize: 12,
                                    color: kAccentOrange,
                                    fontWeight: FontWeight.w600,
                                  ),
                                ),
                              ),
                              for (var i = 0; i < stdStores.length; i++)
                                _buildLocationRowWidget(stdStores[i], worldOrExcl.length + i + 1),
                            ],
                          ],
                        ),
                      ),
                      const SizedBox(height: 11),
                      Container(
                        padding: const EdgeInsets.all(14),
                        decoration: BoxDecoration(
                          color: kBgCard,
                          borderRadius: BorderRadius.circular(18),
                          border: Border.all(color: kBorderSubtle),
                        ),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            const Text(
                              'Your Tier Assignment',
                              style: TextStyle(fontSize: 12, color: kTextSecondary),
                            ),
                            const SizedBox(height: 9),
                            Row(
                              children: [
                                for (final t in [...kTiers, ''])
                                  Expanded(
                                    child: Padding(
                                      padding: const EdgeInsets.symmetric(horizontal: 3),
                                      child: GestureDetector(
                                        onTap: () {
                                          setState(() {
                                            if (t.isEmpty) {
                                              _tiers.remove(w.id);
                                            } else {
                                              _tiers[w.id] = t;
                                            }
                                          });
                                          setModalState(() {});
                                          _persist();
                                        },
                                        child: Container(
                                          height: 36,
                                          alignment: Alignment.center,
                                          decoration: BoxDecoration(
                                            color: (tier ?? '') == t ? kAccentOrange : kBgSubCard,
                                            borderRadius: BorderRadius.circular(10),
                                            border: Border.all(color: kBorderSubtle),
                                          ),
                                          child: Text(
                                            t.isEmpty ? '—' : t,
                                            style: TextStyle(
                                              fontSize: 12.5,
                                              fontWeight: FontWeight.w700,
                                              color: (tier ?? '') == t
                                                  ? Colors.white
                                                  : kTextSecondary,
                                            ),
                                          ),
                                        ),
                                      ),
                                    ),
                                  ),
                              ],
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(height: 11),
                      GridView.count(
                        crossAxisCount: 2,
                        shrinkWrap: true,
                        physics: const NeverScrollableScrollPhysics(),
                        mainAxisSpacing: 9,
                        crossAxisSpacing: 9,
                        childAspectRatio: 2.3,
                        children: [
                          _kvTile('Story Mode Price', w.price ?? 'Found / Looted'),
                          _kvTile(
                            'Ammo Capacity',
                            w.ammoCapacity != null ? '${w.ammoCapacity} rounds' : 'N/A',
                          ),
                          _kvTile('Weapon Type', w.weaponType),
                          _kvTile('Customization', w.modifications ?? 'Standard'),
                        ],
                      ),
                    ],
                  );
                },
              ),
            );
          },
        );
      },
    ).whenComplete(() {
      noteDebounce?.cancel();
      noteCtrl.dispose();
    });
  }

  Widget _kvTile(String label, String value) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 13, vertical: 10),
      decoration: BoxDecoration(
        color: kBgCard,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: kBorderSubtle),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Text(label, style: const TextStyle(fontSize: 11.5, color: kTextSecondary)),
          const SizedBox(height: 2),
          Text(
            value,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600),
          ),
        ],
      ),
    );
  }

  Widget _statBarRow(String label, double? val) {
    final pct = ((val ?? 0) / 10.0).clamp(0.0, 1.0);
    return Padding(
      padding: const EdgeInsets.only(bottom: 7),
      child: Row(
        children: [
          SizedBox(
            width: 64,
            child: Text(label, style: const TextStyle(fontSize: 12, color: kTextSecondary)),
          ),
          Expanded(
            child: ClipRRect(
              borderRadius: BorderRadius.circular(999),
              child: LinearProgressIndicator(
                value: pct,
                minHeight: 6,
                backgroundColor: const Color(0xFF25272F),
                valueColor: const AlwaysStoppedAnimation<Color>(kAccentOrange),
              ),
            ),
          ),
          SizedBox(
            width: 34,
            child: Text(
              _fmt(val),
              textAlign: TextAlign.right,
              style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600),
            ),
          ),
        ],
      ),
    );
  }

  Widget _circleIconBtn({required IconData icon, required VoidCallback onTap}) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        width: 38,
        height: 38,
        decoration: BoxDecoration(
          color: const Color(0xFF23252B),
          shape: BoxShape.circle,
          border: Border.all(color: kBorderSubtle),
        ),
        child: Icon(icon, size: 20, color: kTextPrimary),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    if (_loading) {
      return const Scaffold(
        body: Center(child: CircularProgressIndicator(color: kAccentOrange)),
      );
    }

    return Scaffold(
      body: Container(
        decoration: const BoxDecoration(
          gradient: RadialGradient(
            center: Alignment(-0.75, -0.95),
            radius: 1.1,
            colors: [Color(0x1FF25C19), kBgCanvas],
          ),
        ),
        child: SafeArea(
          bottom: false,
          child: Stack(
            children: [
              Column(
                children: [
                  Padding(
                    padding: const EdgeInsets.fromLTRB(18, 12, 18, 8),
                    child: _buildTopHeader(),
                  ),
                  Expanded(
                    child: _activeTab == 0
                        ? _buildArmoryView()
                        : _activeTab == 1
                            ? _buildRankingsView()
                            : _activeTab == 2
                                ? _buildDuelView()
                                : _buildSummaryView(),
                  ),
                ],
              ),
              Positioned(
                left: 0,
                right: 0,
                bottom: max(16, MediaQuery.of(context).padding.bottom + 8),
                child: Center(child: _buildFloatingDock()),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildTopHeader() {
    final shortName = _auth.userDisplayName.isNotEmpty
        ? _auth.userDisplayName.split(' ').first
        : (_auth.userEmail.isNotEmpty ? _auth.userEmail.split('@').first : 'Account');

    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Flexible(
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Container(
                width: 40,
                height: 40,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: Colors.black,
                  boxShadow: [
                    BoxShadow(
                      color: const Color(0xFF00D8FF).withValues(alpha: 0.22),
                      blurRadius: 14,
                    ),
                  ],
                ),
                clipBehavior: Clip.antiAlias,
                child: Image.asset('assets/app_icon.png', fit: BoxFit.cover),
              ),
              const SizedBox(width: 10),
              Flexible(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text(
                      'GTA VI Database',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(fontSize: 11.5, color: kTextSecondary),
                    ),
                    Text(
                      _gunsOnly
                          ? '${_scopedWeapons.length} Firearms'
                          : '${_scopedWeapons.length} Weapons',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        fontSize: 12.5,
                        fontWeight: FontWeight.w600,
                        color: kAccentOrange,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
        Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            GestureDetector(
              onTap: () {
                setState(() {
                  _gunsOnly = !_gunsOnly;
                  if (_gunsOnly &&
                      (_selectedClass == 'Melee' || _selectedClass == 'Throwable')) {
                    _selectedClass = 'All';
                  }
                  _pickDuelPair();
                });
              },
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 11, vertical: 7),
                decoration: BoxDecoration(
                  color: _gunsOnly ? kBgCard : kAccentOrange.withValues(alpha: 0.14),
                  borderRadius: BorderRadius.circular(999),
                  border: Border.all(
                    color: _gunsOnly ? kBorderSubtle : kAccentOrange.withValues(alpha: 0.4),
                  ),
                ),
                child: Row(
                  children: [
                    Container(
                      width: 6,
                      height: 6,
                      decoration: const BoxDecoration(
                        color: kAccentOrange,
                        shape: BoxShape.circle,
                      ),
                    ),
                    const SizedBox(width: 5),
                    Text(
                      _gunsOnly ? 'Guns' : 'All 208',
                      style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w500),
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(width: 7),
            GestureDetector(
              onTap: _auth.signedIn ? _openSsoSheet : _handleGoogleSignIn,
              child: Container(
                padding: EdgeInsets.fromLTRB(
                  _auth.signedIn ? 5 : 9,
                  5,
                  10,
                  5,
                ),
                decoration: BoxDecoration(
                  color: kBgCard,
                  borderRadius: BorderRadius.circular(999),
                  border: Border.all(
                    color: _auth.signedIn
                        ? kAccentOrange.withValues(alpha: 0.38)
                        : kBorderSubtle,
                  ),
                ),
                child: _auth.signedIn
                    ? Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          _userAvatarCircle(size: 22),
                          const SizedBox(width: 6),
                          ConstrainedBox(
                            constraints: const BoxConstraints(maxWidth: 68),
                            child: Text(
                              shortName,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(
                                fontSize: 12,
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                          ),
                          const SizedBox(width: 5),
                          Container(
                            width: 7,
                            height: 7,
                            decoration: BoxDecoration(
                              color: _auth.syncing ? kAccentAmber : kAccentGreen,
                              shape: BoxShape.circle,
                            ),
                          ),
                        ],
                      )
                    : Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          _googleGBadge(size: 15),
                          const SizedBox(width: 6),
                          Text(
                            _auth.signingIn ? 'Signing in…' : 'Sign in',
                            style: const TextStyle(
                              fontSize: 12,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ],
                      ),
              ),
            ),
          ],
        ),
      ],
    );
  }

  Widget _buildArmoryView() {
    final items = _filteredAndSorted;
    final favCount = _favoriteCount;
    final noteCount = _noteCount;
    final tieredCount = _scopedWeapons.where((w) => _tiers.containsKey(w.id)).length;
    final topGun = items.isNotEmpty ? items.first : null;

    return ListView(
      padding: const EdgeInsets.fromLTRB(18, 6, 18, 108),
      children: [
        const Text(
          'Vice City Armory',
          style: TextStyle(fontSize: 12, color: kAccentOrange, fontWeight: FontWeight.w500),
        ),
        const SizedBox(height: 3),
        RichText(
          text: const TextSpan(
            style: TextStyle(
              fontSize: 27,
              fontWeight: FontWeight.w700,
              height: 1.14,
              letterSpacing: -0.7,
              color: kTextPrimary,
            ),
            children: [
              TextSpan(text: 'Sort & Rank\nEvery '),
              TextSpan(text: 'Gun', style: TextStyle(color: kAccentOrange)),
            ],
          ),
        ),
        const SizedBox(height: 14),
        Container(
          padding: const EdgeInsets.fromLTRB(14, 4, 6, 4),
          decoration: BoxDecoration(
            color: kBgCard,
            borderRadius: BorderRadius.circular(999),
            border: Border.all(color: kBorderSubtle),
          ),
          child: Row(
            children: [
              const Icon(Icons.search_rounded, size: 18, color: kTextMuted),
              const SizedBox(width: 8),
              Expanded(
                child: TextField(
                  controller: _searchCtrl,
                  onChanged: (_) => setState(() {}),
                  style: const TextStyle(fontSize: 13.5, color: kTextPrimary),
                  decoration: const InputDecoration(
                    hintText: 'Search gun, shop, city, note...',
                    hintStyle: TextStyle(color: kTextMuted, fontSize: 13.5),
                    border: InputBorder.none,
                    isDense: true,
                  ),
                ),
              ),
              if (_searchCtrl.text.isNotEmpty)
                GestureDetector(
                  onTap: () {
                    _searchCtrl.clear();
                    setState(() {});
                  },
                  child: const Padding(
                    padding: EdgeInsets.symmetric(horizontal: 6),
                    child: Icon(Icons.close_rounded, size: 16, color: kTextSecondary),
                  ),
                ),
              PopupMenuButton<String>(
                initialValue: _sortBy,
                color: kBgCard,
                onSelected: (val) {
                  setState(() {
                    _sortBy = val;
                    _sortDesc = val != 'name';
                  });
                },
                itemBuilder: (_) => const [
                  PopupMenuItem(value: 'overall', child: Text('Sort: Overall')),
                  PopupMenuItem(value: 'favorites', child: Text('Sort: Favorites')),
                  PopupMenuItem(value: 'myRank', child: Text('Sort: My Rank')),
                  PopupMenuItem(value: 'damage', child: Text('Sort: Damage')),
                  PopupMenuItem(value: 'accuracy', child: Text('Sort: Accuracy')),
                  PopupMenuItem(value: 'range', child: Text('Sort: Range')),
                  PopupMenuItem(value: 'handling', child: Text('Sort: Handling')),
                  PopupMenuItem(value: 'ammoCapacity', child: Text('Sort: Capacity')),
                  PopupMenuItem(value: 'priceValue', child: Text('Sort: Price')),
                  PopupMenuItem(value: 'locationCount', child: Text('Sort: Locations')),
                  PopupMenuItem(value: 'elo', child: Text('Sort: Duel ELO')),
                  PopupMenuItem(value: 'name', child: Text('Sort: Name A–Z')),
                ],
                child: Container(
                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                  decoration: BoxDecoration(
                    color: kAccentOrange,
                    borderRadius: BorderRadius.circular(999),
                  ),
                  child: Row(
                    children: [
                      Text(
                        _sortLabel(_sortBy),
                        style: const TextStyle(
                          fontSize: 12,
                          fontWeight: FontWeight.w600,
                          color: Colors.white,
                        ),
                      ),
                      const SizedBox(width: 3),
                      const Icon(Icons.keyboard_arrow_down_rounded, size: 15, color: Colors.white),
                    ],
                  ),
                ),
              ),
              const SizedBox(width: 4),
              GestureDetector(
                onTap: () => setState(() => _sortDesc = !_sortDesc),
                child: Container(
                  width: 33,
                  height: 33,
                  alignment: Alignment.center,
                  decoration: BoxDecoration(
                    color: kBgSubCard,
                    shape: BoxShape.circle,
                    border: Border.all(color: kBorderSubtle),
                  ),
                  child: Text(
                    _sortDesc ? '↓' : '↑',
                    style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w700),
                  ),
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 12),
        SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          child: Row(
            children: [
              _chip(
                label: '★ Favorites ($favCount)',
                active: _variantFilter == 'favorites',
                onTap: () => setState(
                  () => _variantFilter = _variantFilter == 'favorites' ? 'all' : 'favorites',
                ),
              ),
              _chip(
                label: '📝 Notes ($noteCount)',
                active: _variantFilter == 'notes',
                onTap: () => setState(
                  () => _variantFilter = _variantFilter == 'notes' ? 'all' : 'notes',
                ),
              ),
              _chip(
                label: 'All (${_scopedWeapons.length})',
                active: _selectedClass == 'All' && _variantFilter == 'all',
                onTap: () => setState(() {
                  _selectedClass = 'All';
                  _variantFilter = 'all';
                }),
              ),
              for (final e in _availableClasses)
                _chip(
                  label: '${e.key} (${e.value})',
                  active: _selectedClass == e.key,
                  onTap: () => setState(() => _selectedClass = e.key),
                ),
              _chip(
                label: 'Base Only',
                active: _variantFilter == 'base',
                onTap: () => setState(
                  () => _variantFilter = _variantFilter == 'base' ? 'all' : 'base',
                ),
              ),
              _chip(
                label: 'Variants',
                active: _variantFilter == 'unique',
                onTap: () => setState(
                  () => _variantFilter = _variantFilter == 'unique' ? 'all' : 'unique',
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 16),
        Row(
          children: [
            Expanded(
              child: _summaryTile(
                icon: Icons.star_rounded,
                value: '$favCount',
                label: 'Favorites',
                highlight: false,
                onTap: () => setState(
                  () => _variantFilter = _variantFilter == 'favorites' ? 'all' : 'favorites',
                ),
              ),
            ),
            const SizedBox(width: 9),
            Expanded(
              child: _summaryTile(
                icon: Icons.auto_awesome_rounded,
                value: '$tieredCount',
                label: 'Tiered',
                highlight: true,
                onTap: () => setState(() => _activeTab = 1),
              ),
            ),
            const SizedBox(width: 9),
            Expanded(
              child: _summaryTile(
                icon: Icons.check_rounded,
                value: '${items.length}',
                label: 'In View',
                highlight: false,
                onTap: () => setState(() {
                  _selectedClass = 'All';
                  _variantFilter = 'all';
                  _searchCtrl.clear();
                }),
              ),
            ),
          ],
        ),
        if (topGun != null) ...[
          const SizedBox(height: 16),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              const Text(
                '#1 Leader in View',
                style: TextStyle(fontSize: 14, fontWeight: FontWeight.w600),
              ),
              Text(
                topGun.weaponClass,
                style: const TextStyle(fontSize: 12, color: kAccentOrange),
              ),
            ],
          ),
          const SizedBox(height: 9),
          GestureDetector(
            onTap: () => _openDetails(topGun),
            child: Container(
              padding: const EdgeInsets.all(15),
              decoration: BoxDecoration(
                color: kBgCard,
                borderRadius: BorderRadius.circular(18),
                border: Border.all(color: kBorderSubtle),
              ),
              child: Column(
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              topGun.manufacturer ?? 'Independent',
                              style: const TextStyle(fontSize: 12, color: kTextSecondary),
                            ),
                            Text(
                              topGun.name,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700),
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(width: 10),
                      _favoriteIconBtn(topGun),
                    ],
                  ),
                  const SizedBox(height: 12),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              'Where To Find (${topGun.locationCount})',
                              style: const TextStyle(fontSize: 12, color: kTextSecondary),
                            ),
                            Text(
                              topGun.locationSummary,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(
                                fontSize: 12.5,
                                fontWeight: FontWeight.w600,
                                color: kAccentOrange,
                              ),
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(width: 8),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 13, vertical: 8),
                        decoration: BoxDecoration(
                          color: kAccentOrange,
                          borderRadius: BorderRadius.circular(11),
                        ),
                        child: const Text(
                          'Locations & Notes',
                          style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.w600),
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ),
        ],
        const SizedBox(height: 16),
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text(
              'Weapons (${items.length})',
              style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600),
            ),
            const Text(
              'Tap card for locations & notes',
              style: TextStyle(fontSize: 12, color: kTextMuted),
            ),
          ],
        ),
        const SizedBox(height: 9),
        if (items.isEmpty)
          Container(
            padding: const EdgeInsets.symmetric(vertical: 26, horizontal: 16),
            decoration: BoxDecoration(
              color: kBgCard,
              borderRadius: BorderRadius.circular(18),
              border: Border.all(color: kBorderSubtle),
            ),
            alignment: Alignment.center,
            child: const Text(
              'No items match this filter yet.',
              style: TextStyle(fontSize: 13, color: kTextSecondary),
            ),
          )
        else
          for (var i = 0; i < items.length; i++) _buildWeaponRow(items[i], i + 1),
      ],
    );
  }

  Widget _buildWeaponRow(WeaponItem w, int rankNum) {
    final tier = _tiers[w.id];
    final note = _noteText(w.id).trim();
    final sub = [
      w.manufacturer ?? w.weaponClass,
      w.realLife ?? (w.baseModel != null ? 'Variant of ${w.baseModel}' : w.weaponType),
    ].join(' • ');

    final scoreStr = _sortBy == 'elo'
        ? '${_getElo(w.id)}'
        : _sortBy == 'locationCount'
            ? '${w.locationCount} loc'
            : _sortBy == 'ammoCapacity'
                ? (w.ammoCapacity != null ? '${w.ammoCapacity}r' : '—')
                : _sortBy == 'priceValue'
                    ? (w.price ?? '—')
                    : _fmt(_statValue(w, _sortBy == 'favorites' ? 'overall' : _sortBy));

    return Padding(
      padding: const EdgeInsets.only(bottom: 9),
      child: GestureDetector(
        onTap: () => _openDetails(w),
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 11),
          decoration: BoxDecoration(
            color: kBgCard,
            borderRadius: BorderRadius.circular(17),
            border: Border.all(color: kBorderSubtle),
          ),
          child: Row(
            children: [
              SizedBox(
                width: 28,
                child: Text(
                  '#$rankNum',
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.w700,
                    color: rankNum <= 3 ? kAccentOrange : kTextMuted,
                  ),
                ),
              ),
              const SizedBox(width: 6),
              _weaponThumb(w),
              const SizedBox(width: 10),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Flexible(
                          child: Text(
                            w.name,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600),
                          ),
                        ),
                        if (w.isUniqueVariant) ...[
                          const SizedBox(width: 5),
                          Container(
                            width: 6,
                            height: 6,
                            decoration: const BoxDecoration(
                              color: kAccentAmber,
                              shape: BoxShape.circle,
                            ),
                          ),
                        ],
                      ],
                    ),
                    const SizedBox(height: 2),
                    Text(
                      sub,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(fontSize: 12, color: kTextSecondary),
                    ),
                    const SizedBox(height: 3),
                    Text(
                      'DMG ${_fmt(w.damage)}  ·  ACC ${_fmt(w.accuracy)}  ·  RNG ${_fmt(w.range)}',
                      style: const TextStyle(fontSize: 11.5, color: kTextMuted),
                    ),
                    const SizedBox(height: 3),
                    Row(
                      children: [
                        const Icon(Icons.location_on_outlined, size: 13, color: kAccentOrange),
                        const SizedBox(width: 3),
                        Expanded(
                          child: Text(
                            w.locationSummary,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(
                              fontSize: 11.5,
                              color: kAccentOrange,
                              fontWeight: FontWeight.w500,
                            ),
                          ),
                        ),
                      ],
                    ),
                    if (note.isNotEmpty) ...[
                      const SizedBox(height: 4),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 2),
                        decoration: BoxDecoration(
                          color: Colors.white.withValues(alpha: 0.05),
                          borderRadius: BorderRadius.circular(6),
                        ),
                        child: Text(
                          '📝 $note',
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(fontSize: 11, color: kTextPrimary),
                        ),
                      ),
                    ],
                  ],
                ),
              ),
              const SizedBox(width: 6),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 5),
                decoration: BoxDecoration(
                  color: kAccentOrange.withValues(alpha: 0.14),
                  borderRadius: BorderRadius.circular(9),
                ),
                child: Text(
                  scoreStr,
                  style: const TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.w700,
                    color: kAccentOrange,
                  ),
                ),
              ),
              const SizedBox(width: 6),
              _favoriteIconBtn(w),
              const SizedBox(width: 6),
              GestureDetector(
                onTap: () => _cycleTier(w),
                child: Container(
                  width: 30,
                  height: 30,
                  alignment: Alignment.center,
                  decoration: BoxDecoration(
                    color: tier != null
                        ? _tierColor(tier).withValues(alpha: 0.18)
                        : kBgSubCard,
                    borderRadius: BorderRadius.circular(9),
                    border: Border.all(
                      color: tier != null
                          ? _tierColor(tier).withValues(alpha: 0.45)
                          : kBorderSubtle,
                    ),
                  ),
                  child: Text(
                    tier ?? '+',
                    style: TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w700,
                      color: _tierColor(tier),
                    ),
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildRankingsView() {
    final scopedSet = _scopedWeapons.map((w) => w.id).toSet();
    final ordered = _customOrder
        .where(scopedSet.contains)
        .map((id) => _byId[id]!)
        .where((w) => _selectedClass == 'All' || w.weaponClass == _selectedClass)
        .toList();

    return ListView(
      padding: const EdgeInsets.fromLTRB(18, 6, 18, 108),
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          crossAxisAlignment: CrossAxisAlignment.end,
          children: [
            RichText(
              text: const TextSpan(
                style: TextStyle(
                  fontSize: 26,
                  fontWeight: FontWeight.w700,
                  height: 1.14,
                  letterSpacing: -0.6,
                  color: kTextPrimary,
                ),
                children: [
                  TextSpan(text: 'Your Gun\n'),
                  TextSpan(text: 'Rankings', style: TextStyle(color: kAccentOrange)),
                ],
              ),
            ),
            GestureDetector(
              onTap: () => setState(() => _showFormula = !_showFormula),
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 13, vertical: 8),
                decoration: BoxDecoration(
                  color: kBgSubCard,
                  borderRadius: BorderRadius.circular(11),
                  border: Border.all(color: kBorderSubtle),
                ),
                child: Text(
                  _showFormula ? 'Hide Formula' : 'Auto-Formula',
                  style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600),
                ),
              ),
            ),
          ],
        ),
        const SizedBox(height: 14),
        if (_showFormula)
          Container(
            margin: const EdgeInsets.only(bottom: 14),
            padding: const EdgeInsets.all(15),
            decoration: BoxDecoration(
              color: kBgCard,
              borderRadius: BorderRadius.circular(18),
              border: Border.all(color: kBorderSubtle),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'Custom Playstyle Weights',
                  style: TextStyle(fontSize: 14, fontWeight: FontWeight.w600),
                ),
                const SizedBox(height: 8),
                _weightSlider('Damage', _wDamage, (v) => setState(() => _wDamage = v)),
                _weightSlider('Accuracy', _wAccuracy, (v) => setState(() => _wAccuracy = v)),
                _weightSlider('Range', _wRange, (v) => setState(() => _wRange = v)),
                _weightSlider('Handling', _wHandling, (v) => setState(() => _wHandling = v)),
                const SizedBox(height: 6),
                SizedBox(
                  width: double.infinity,
                  child: ElevatedButton(
                    style: ElevatedButton.styleFrom(
                      backgroundColor: kAccentOrange,
                      foregroundColor: Colors.white,
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(11)),
                    ),
                    onPressed: _applyWeightedFormula,
                    child: const Text('Apply Formula to Order & S–D Tiers'),
                  ),
                ),
              ],
            ),
          ),
        SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          child: Row(
            children: [
              _chip(
                label: 'Tier Board (S–D)',
                active: _rankSubView == 'tiers',
                onTap: () => setState(() => _rankSubView = 'tiers'),
              ),
              _chip(
                label: 'Ordered List (#1–#${ordered.length})',
                active: _rankSubView == 'ordered',
                onTap: () => setState(() => _rankSubView = 'ordered'),
              ),
            ],
          ),
        ),
        const SizedBox(height: 14),
        if (_rankSubView == 'tiers')
          for (final t in kTiers) _buildTierBucket(t, ordered)
        else
          for (var i = 0; i < ordered.length; i++) _buildOrderedItem(ordered[i], i),
      ],
    );
  }

  Widget _weightSlider(String label, double val, ValueChanged<double> onChanged) {
    return Row(
      children: [
        SizedBox(
          width: 68,
          child: Text(label, style: const TextStyle(fontSize: 12, color: kTextSecondary)),
        ),
        Expanded(
          child: Slider(
            value: val,
            min: 0,
            max: 100,
            activeColor: kAccentOrange,
            inactiveColor: kBgSubCard,
            onChanged: onChanged,
          ),
        ),
        SizedBox(
          width: 38,
          child: Text(
            '${val.round()}%',
            textAlign: TextAlign.right,
            style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600),
          ),
        ),
      ],
    );
  }

  Widget _buildTierBucket(String t, List<WeaponItem> ordered) {
    final inTier = ordered.where((w) => _tiers[w.id] == t).toList();
    return Container(
      margin: const EdgeInsets.only(bottom: 10),
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: kBgCard,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: kBorderSubtle),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Row(
                children: [
                  Container(
                    width: 28,
                    height: 28,
                    alignment: Alignment.center,
                    decoration: BoxDecoration(
                      color: _tierColor(t).withValues(alpha: 0.18),
                      borderRadius: BorderRadius.circular(8),
                    ),
                    child: Text(
                      t,
                      style: TextStyle(fontWeight: FontWeight.w700, color: _tierColor(t)),
                    ),
                  ),
                  const SizedBox(width: 9),
                  Text(
                    t == 'S'
                        ? 'Apex / Meta'
                        : t == 'A'
                            ? 'Top Contenders'
                            : t == 'B'
                                ? 'Reliable'
                                : t == 'C'
                                    ? 'Situational'
                                    : 'Low Priority',
                    style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w600),
                  ),
                ],
              ),
              Text('${inTier.length}', style: const TextStyle(fontSize: 12, color: kTextSecondary)),
            ],
          ),
          const SizedBox(height: 10),
          if (inTier.isEmpty)
            const Text(
              'Tap Auto-Formula above or tap + on any gun in Armory.',
              style: TextStyle(fontSize: 12, color: kTextMuted),
            )
          else
            Wrap(
              spacing: 7,
              runSpacing: 7,
              children: [
                for (final w in inTier)
                  GestureDetector(
                    onTap: () => _openDetails(w),
                    child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                      decoration: BoxDecoration(
                        color: kBgSubCard,
                        borderRadius: BorderRadius.circular(10),
                        border: Border.all(color: kBorderSubtle),
                      ),
                      child: Text(
                        '${_isFavorite(w.id) ? '★ ' : ''}${w.name}  ${_fmt(w.overall)}',
                        style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w500),
                      ),
                    ),
                  ),
              ],
            ),
        ],
      ),
    );
  }

  Widget _buildOrderedItem(WeaponItem w, int index) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
        decoration: BoxDecoration(
          color: kBgCard,
          borderRadius: BorderRadius.circular(16),
          border: Border.all(color: kBorderSubtle),
        ),
        child: Row(
          children: [
            SizedBox(
              width: 28,
              child: Text(
                '#${index + 1}',
                style: TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.w700,
                  color: index < 3 ? kAccentOrange : kTextMuted,
                ),
              ),
            ),
            _weaponThumb(w, width: 56, height: 38),
            const SizedBox(width: 10),
            Expanded(
              child: GestureDetector(
                onTap: () => _openDetails(w),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      w.name,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w600),
                    ),
                    Text(
                      '${w.weaponClass} • ${w.locationSummary}',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(fontSize: 12, color: kTextSecondary),
                    ),
                  ],
                ),
              ),
            ),
            _favoriteIconBtn(w),
            IconButton(
              visualDensity: VisualDensity.compact,
              icon: const Icon(Icons.keyboard_arrow_up_rounded, size: 20),
              onPressed: () {
                final curIdx = _customOrder.indexOf(w.id);
                if (curIdx > 0) {
                  setState(() {
                    final item = _customOrder.removeAt(curIdx);
                    _customOrder.insert(curIdx - 1, item);
                  });
                  _persist();
                }
              },
            ),
            IconButton(
              visualDensity: VisualDensity.compact,
              icon: const Icon(Icons.keyboard_arrow_down_rounded, size: 20),
              onPressed: () {
                final curIdx = _customOrder.indexOf(w.id);
                if (curIdx >= 0 && curIdx < _customOrder.length - 1) {
                  setState(() {
                    final item = _customOrder.removeAt(curIdx);
                    _customOrder.insert(curIdx + 1, item);
                  });
                  _persist();
                }
              },
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildDuelView() {
    final wA = _duelA != null ? _byId[_duelA!] : null;
    final wB = _duelB != null ? _byId[_duelB!] : null;

    return ListView(
      padding: const EdgeInsets.fromLTRB(18, 6, 18, 108),
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          crossAxisAlignment: CrossAxisAlignment.end,
          children: [
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  '$_duelCount Duels Completed',
                  style: const TextStyle(
                    fontSize: 12,
                    color: kAccentOrange,
                    fontWeight: FontWeight.w500,
                  ),
                ),
                const SizedBox(height: 3),
                const Text(
                  '1v1 Rank Duel',
                  style: TextStyle(fontSize: 25, fontWeight: FontWeight.w700),
                ),
              ],
            ),
            GestureDetector(
              onTap: () => _resolveDuel(null),
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 13, vertical: 8),
                decoration: BoxDecoration(
                  color: kBgSubCard,
                  borderRadius: BorderRadius.circular(11),
                  border: Border.all(color: kBorderSubtle),
                ),
                child: const Text(
                  'Skip Pair',
                  style: TextStyle(fontSize: 12, fontWeight: FontWeight.w600),
                ),
              ),
            ),
          ],
        ),
        const SizedBox(height: 14),
        if (wA != null && wB != null) ...[
          _duelCard(wA),
          const SizedBox(height: 12),
          _duelCard(wB),
        ],
      ],
    );
  }

  Widget _duelCard(WeaponItem w) {
    return GestureDetector(
      onTap: () => _resolveDuel(w.id),
      child: Container(
        padding: const EdgeInsets.all(15),
        decoration: BoxDecoration(
          color: kBgCard,
          borderRadius: BorderRadius.circular(18),
          border: Border.all(color: kBorderSubtle),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(w.weaponClass, style: const TextStyle(fontSize: 12, color: kTextSecondary)),
                Text(
                  'ELO ${_getElo(w.id)}',
                  style: const TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.w700,
                    color: kAccentOrange,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 10),
            _weaponThumb(w, width: double.infinity, height: 110),
            const SizedBox(height: 10),
            Text(w.name, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700)),
            Text(
              w.locationSummary,
              style: const TextStyle(fontSize: 12, color: kAccentOrange),
            ),
            const SizedBox(height: 10),
            _statBarRow('Damage', w.damage),
            _statBarRow('Accuracy', w.accuracy),
            _statBarRow('Range', w.range),
            _statBarRow('Handling', w.handling),
            const SizedBox(height: 6),
            Container(
              width: double.infinity,
              padding: const EdgeInsets.symmetric(vertical: 10),
              alignment: Alignment.center,
              decoration: BoxDecoration(
                color: kAccentOrange,
                borderRadius: BorderRadius.circular(11),
              ),
              child: Text(
                'Choose ${w.name}',
                style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildSummaryView() {
    final firearms = _customOrder
        .map((id) => _byId[id]!)
        .where((w) => w.isFirearm)
        .toList();
    final topGun = firearms.isNotEmpty ? firearms.first : null;
    final personalSavedItems = _allWeapons
        .where((w) => _isFavorite(w.id) || _noteText(w.id).trim().isNotEmpty)
        .toList();

    const classes = [
      'Handguns',
      'Assault Rifles',
      'SMG',
      'Shotguns',
      'Sniper Rifles',
      'Tactical Rifles',
      'LMG',
      'Launchers',
    ];

    return ListView(
      padding: const EdgeInsets.fromLTRB(18, 6, 18, 108),
      children: [
        const Text(
          'Account & Loadout',
          style: TextStyle(fontSize: 12, color: kAccentOrange, fontWeight: FontWeight.w500),
        ),
        const SizedBox(height: 3),
        const Text(
          'Cloud Sync & Summary',
          style: TextStyle(fontSize: 25, fontWeight: FontWeight.w700),
        ),
        const SizedBox(height: 14),
        // Google Single Sign-On & Personal Drive Storage Card
        Container(
          margin: const EdgeInsets.only(bottom: 14),
          padding: const EdgeInsets.all(15),
          decoration: BoxDecoration(
            color: kBgCard,
            borderRadius: BorderRadius.circular(18),
            border: Border.all(color: kBorderSubtle),
          ),
          child: _auth.signedIn
              ? Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        _userAvatarCircle(size: 38),
                        const SizedBox(width: 11),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                _auth.userDisplayName.isNotEmpty
                                    ? _auth.userDisplayName
                                    : 'Google User',
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: const TextStyle(
                                  fontSize: 14.5,
                                  fontWeight: FontWeight.w700,
                                ),
                              ),
                              Text(
                                _auth.userEmail,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: const TextStyle(fontSize: 12, color: kTextSecondary),
                              ),
                            ],
                          ),
                        ),
                        OutlinedButton(
                          style: OutlinedButton.styleFrom(
                            foregroundColor: kTextPrimary,
                            side: const BorderSide(color: kBorderSubtle),
                            visualDensity: VisualDensity.compact,
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(10),
                            ),
                          ),
                          onPressed: _auth.syncing
                              ? null
                              : () => _syncCloudNow(pushAfterMerge: true, silent: false),
                          child: Text(
                            _auth.syncing ? 'Syncing…' : 'Sync',
                            style: const TextStyle(fontSize: 12),
                          ),
                        ),
                        const SizedBox(width: 6),
                        OutlinedButton(
                          style: OutlinedButton.styleFrom(
                            foregroundColor: kTextSecondary,
                            side: const BorderSide(color: kBorderSubtle),
                            visualDensity: VisualDensity.compact,
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(10),
                            ),
                          ),
                          onPressed: _handleGoogleSignOut,
                          child: const Text('Sign Out', style: TextStyle(fontSize: 12)),
                        ),
                      ],
                    ),
                    const SizedBox(height: 9),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                      decoration: BoxDecoration(
                        color: kAccentGreen.withValues(alpha: 0.11),
                        borderRadius: BorderRadius.circular(999),
                        border: Border.all(color: kAccentGreen.withValues(alpha: 0.25)),
                      ),
                      child: const Text(
                        '● Synced to your Google Drive • GTA 6 Gun Ranker/gta6_gun_ranker_user_data.json',
                        style: TextStyle(
                          fontSize: 11,
                          color: kAccentGreen,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ),
                    if (_auth.driveWebViewLink.isNotEmpty) ...[
                      const SizedBox(height: 8),
                      GestureDetector(
                        onTap: () => _openExternalUrl(_auth.driveWebViewLink),
                        child: const Text(
                          'Open saved data file in Google Drive ↗',
                          style: TextStyle(
                            fontSize: 12,
                            color: kAccentOrange,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                      ),
                    ],
                  ],
                )
              : Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text(
                      'Google Drive Sync',
                      style: TextStyle(fontSize: 14.5, fontWeight: FontWeight.w700),
                    ),
                    const SizedBox(height: 4),
                    const Text(
                      'Sign in with Google (zero keys required) to attach your Favorites & Notes to your login and store them privately in your own Google Drive.',
                      style: TextStyle(fontSize: 12.5, color: kTextSecondary, height: 1.4),
                    ),
                    const SizedBox(height: 12),
                    SizedBox(
                      width: double.infinity,
                      child: ElevatedButton.icon(
                        style: ElevatedButton.styleFrom(
                          backgroundColor: kTextPrimary,
                          foregroundColor: const Color(0xFF111216),
                          padding: const EdgeInsets.symmetric(vertical: 12),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(12),
                          ),
                        ),
                        onPressed: _auth.signingIn ? null : _handleGoogleSignIn,
                        icon: _googleGBadge(size: 17),
                        label: Text(
                          _auth.signingIn ? 'Connecting to Google…' : 'Sign in with Google',
                          style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w700),
                        ),
                      ),
                    ),
                  ],
                ),
        ),
        Text(
          'My Favorites & Notes (${personalSavedItems.length})',
          style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600),
        ),
        const SizedBox(height: 9),
        if (personalSavedItems.isEmpty)
          Container(
            margin: const EdgeInsets.only(bottom: 16),
            padding: const EdgeInsets.symmetric(vertical: 18, horizontal: 14),
            decoration: BoxDecoration(
              color: kBgCard,
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: kBorderSubtle),
            ),
            child: const Text(
              'Tap ★ on any weapon or open an item to write personal loadout notes.',
              style: TextStyle(fontSize: 12.5, color: kTextSecondary),
            ),
          )
        else ...[
          for (var i = 0; i < personalSavedItems.length; i++)
            _buildWeaponRow(personalSavedItems[i], i + 1),
          const SizedBox(height: 8),
        ],
        if (topGun != null)
          GestureDetector(
            onTap: () => _openDetails(topGun),
            child: Container(
              margin: const EdgeInsets.only(bottom: 14),
              padding: const EdgeInsets.all(15),
              decoration: BoxDecoration(
                color: kBgCard,
                borderRadius: BorderRadius.circular(18),
                border: Border.all(color: kAccentOrange.withValues(alpha: 0.35)),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    '#1 Personal Overall Gun',
                    style: TextStyle(
                      fontSize: 12,
                      color: kAccentOrange,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    topGun.name,
                    style: const TextStyle(fontSize: 19, fontWeight: FontWeight.w700),
                  ),
                  Text(
                    [topGun.weaponClass, topGun.manufacturer, topGun.locationSummary]
                        .whereType<String>()
                        .join(' • '),
                    style: const TextStyle(fontSize: 12, color: kTextSecondary),
                  ),
                ],
              ),
            ),
          ),
        const Text(
          '#1 Per Firearm Class',
          style: TextStyle(fontSize: 14, fontWeight: FontWeight.w600),
        ),
        const SizedBox(height: 9),
        for (final cls in classes)
          Builder(
            builder: (_) {
              final best = firearms.where((w) => w.weaponClass == cls).firstOrNull;
              if (best == null) return const SizedBox.shrink();
              return _buildWeaponRow(best, firearms.indexOf(best) + 1);
            },
          ),
        const SizedBox(height: 10),
        Row(
          children: [
            Expanded(
              child: ElevatedButton(
                style: ElevatedButton.styleFrom(
                  backgroundColor: kAccentOrange,
                  foregroundColor: Colors.white,
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(11)),
                ),
                onPressed: () {
                  final top10 = firearms
                      .take(10)
                      .toList()
                      .asMap()
                      .entries
                      .map((e) => '${e.key + 1}. ${e.value.name} (${e.value.weaponClass})')
                      .join('\n');
                  Clipboard.setData(ClipboardData(text: 'GTA 6 Top 10 Guns:\n$top10'));
                  _toast('Copied Top 10 guns to clipboard');
                },
                child: const Text('Copy Top 10'),
              ),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: OutlinedButton(
                style: OutlinedButton.styleFrom(
                  foregroundColor: kTextPrimary,
                  side: const BorderSide(color: kBorderSubtle),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(11)),
                ),
                onPressed: () {
                  setState(() {
                    _tiers.clear();
                    _elo.clear();
                    _duelCount = 0;
                    _customOrder = [..._defaultOrder];
                  });
                  _persist();
                  _toast('Rankings reset');
                },
                child: const Text('Reset'),
              ),
            ),
          ],
        ),
      ],
    );
  }

  String _sortLabel(String s) {
    switch (s) {
      case 'favorites':
        return 'Favorites';
      case 'myRank':
        return 'My Rank';
      case 'damage':
        return 'Damage';
      case 'accuracy':
        return 'Accuracy';
      case 'range':
        return 'Range';
      case 'handling':
        return 'Handling';
      case 'ammoCapacity':
        return 'Capacity';
      case 'priceValue':
        return 'Price';
      case 'locationCount':
        return 'Locations';
      case 'elo':
        return 'Duel ELO';
      case 'name':
        return 'Name';
      default:
        return 'Overall';
    }
  }

  Widget _chip({required String label, required bool active, required VoidCallback onTap}) {
    return Padding(
      padding: const EdgeInsets.only(right: 7),
      child: GestureDetector(
        onTap: onTap,
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 13, vertical: 7),
          decoration: BoxDecoration(
            color: active ? kAccentOrange : kBgCard,
            borderRadius: BorderRadius.circular(999),
            border: Border.all(color: active ? kAccentOrange : kBorderSubtle),
          ),
          child: Text(
            label,
            style: TextStyle(
              fontSize: 12,
              fontWeight: active ? FontWeight.w600 : FontWeight.w500,
              color: active ? Colors.white : kTextSecondary,
            ),
          ),
        ),
      ),
    );
  }

  Widget _summaryTile({
    required IconData icon,
    required String value,
    required String label,
    required bool highlight,
    required VoidCallback onTap,
  }) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: 12, horizontal: 8),
        decoration: BoxDecoration(
          color: kBgCard,
          borderRadius: BorderRadius.circular(16),
          border: Border.all(color: kBorderSubtle),
        ),
        child: Column(
          children: [
            Container(
              width: 28,
              height: 28,
              decoration: BoxDecoration(
                color: highlight ? kAccentOrange.withValues(alpha: 0.16) : kAccentOrange,
                shape: BoxShape.circle,
              ),
              child: Icon(
                icon,
                size: 15,
                color: highlight ? kAccentOrange : Colors.white,
              ),
            ),
            const SizedBox(height: 6),
            Text(
              value,
              style: TextStyle(
                fontSize: 20,
                fontWeight: FontWeight.w700,
                color: highlight ? kAccentOrange : kTextPrimary,
              ),
            ),
            const SizedBox(height: 2),
            Text(label, style: const TextStyle(fontSize: 12, color: kTextSecondary)),
          ],
        ),
      ),
    );
  }

  Widget _buildFloatingDock() {
    const icons = [
      Icons.home_rounded,
      Icons.view_in_ar_rounded,
      Icons.compare_arrows_rounded,
      Icons.person_outline_rounded,
    ];
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 7),
      decoration: BoxDecoration(
        color: kBgCard.withValues(alpha: 0.95),
        borderRadius: BorderRadius.circular(999),
        border: Border.all(color: const Color(0x18FFFFFF)),
        boxShadow: const [
          BoxShadow(color: Colors.black54, blurRadius: 24, offset: Offset(0, 10)),
        ],
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          for (var i = 0; i < icons.length; i++)
            Padding(
              padding: EdgeInsets.only(left: i == 0 ? 0 : 12),
              child: GestureDetector(
                onTap: () => setState(() => _activeTab = i),
                child: AnimatedContainer(
                  duration: const Duration(milliseconds: 160),
                  width: 44,
                  height: 44,
                  decoration: BoxDecoration(
                    color: _activeTab == i ? kAccentOrange : Colors.transparent,
                    shape: BoxShape.circle,
                    boxShadow: _activeTab == i
                        ? [
                            BoxShadow(
                              color: kAccentOrange.withValues(alpha: 0.4),
                              blurRadius: 14,
                            ),
                          ]
                        : null,
                  ),
                  child: Icon(
                    icons[i],
                    size: 21,
                    color: _activeTab == i ? Colors.white : kTextSecondary,
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }
}
