import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:geolocator/geolocator.dart';
import 'package:intl/intl.dart';
import 'package:provider/provider.dart';

import '../../core/theme/app_theme.dart';
import '../../data/models/delivery.dart';
import '../../data/models/driver_notification.dart';
import '../../data/models/driver_mission_offer.dart';
import '../../data/models/driver_profile.dart';
import '../../data/services/delivery_service.dart';
import '../../data/services/driver_notification_service.dart';
import '../../logic/providers/auth_provider.dart';
import '../widgets/dashboard_widgets.dart';
import '../widgets/sidebar.dart';
import 'delivery_detail_screen.dart';

class MainScreen extends StatefulWidget {
  const MainScreen({super.key});

  @override
  State<MainScreen> createState() => _MainScreenState();
}

class _MainScreenState extends State<MainScreen> {
  int _currentIndex = 0;
  List<Delivery> _deliveries = [];
  List<Delivery> _offers = [];
  List<DriverMissionOffer> _missionHistory = [];
  List<DriverNotification> _notifications = [];
  DriverProfile? _profile;
  Position? _position;
  StreamSubscription<Position>? _locationSubscription;
  Timer? _missionRefreshTimer;
  String? _loadError;
  String? _locationError;
  String? _missionRefreshError;
  String? _notificationRefreshError;
  bool _loading = true;
  bool _changingAvailability = false;
  bool _refreshingPosition = false;
  bool _refreshingMissions = false;
  bool _refreshingNotifications = false;
  final Set<String> _busyMissionIds = {};
  final Set<String> _knownNotificationIds = {};
  int _unreadCount = 0;

  @override
  void initState() {
    super.initState();
    unawaited(_loadDashboard());
    _missionRefreshTimer = Timer.periodic(const Duration(seconds: 5), (_) {
      if (_loading) return;
      if (_busyMissionIds.isEmpty) {
        unawaited(_refreshAvailableMissions());
      }
      unawaited(_refreshNotifications());
    });
  }

  @override
  void dispose() {
    _missionRefreshTimer?.cancel();
    unawaited(_locationSubscription?.cancel());
    super.dispose();
  }

  void _signalNewOffers(List<Delivery> offers) {
    if (!mounted || offers.isEmpty) return;
    unawaited(HapticFeedback.heavyImpact());
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(
        SnackBar(
          content: Text(
            offers.length == 1
                ? 'Nouvelle commande disponible : ${offers.first.orderNumber}'
                : '${offers.length} nouvelles commandes disponibles',
          ),
          duration: const Duration(seconds: 8),
          backgroundColor: AppColors.primaryDark,
          action: SnackBarAction(
            label: 'Voir',
            textColor: Colors.white,
            onPressed: () => setState(() => _currentIndex = 1),
          ),
        ),
      );
  }

  Future<void> _refreshAvailableMissions() async {
    if (_refreshingMissions) return;
    _refreshingMissions = true;
    try {
      final results = await Future.wait<Object>([
        DeliveryService.getAvailableMissions(),
        DeliveryService.getMissionHistory(),
      ]);
      if (!mounted) return;
      final missions = results[0] as List<Delivery>;
      final knownOfferIds = _offers.map((offer) => offer.id).toSet();
      final newOffers = missions
          .where((mission) => !knownOfferIds.contains(mission.id))
          .toList();
      setState(() {
        _offers = missions;
        _missionHistory = results[1] as List<DriverMissionOffer>;
        _missionRefreshError = null;
      });
      _signalNewOffers(newOffers);
    } catch (error) {
      if (!mounted) return;
      setState(() => _missionRefreshError = error.toString());
    } finally {
      _refreshingMissions = false;
    }
  }

  Future<void> _refreshNotifications() async {
    if (_refreshingNotifications) return;
    _refreshingNotifications = true;
    try {
      final data = await DriverNotificationService.getNotifications();
      if (!mounted) return;
      final newNotifications = data.items
          .where(
            (item) =>
                item.isRead == false &&
                _knownNotificationIds.isNotEmpty &&
                !_knownNotificationIds.contains(item.id),
          )
          .toList();
      for (final notification in newNotifications) {
        if (notification.type == 'driver_assigned' ||
            notification.type == 'order_ready') {
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(
              content: Text(notification.message),
              backgroundColor: AppColors.primaryDark,
              action: SnackBarAction(
                label: 'Voir',
                textColor: Colors.white,
                onPressed: () {
                  if (notification.type == 'order_ready') {
                    unawaited(_loadDashboard());
                  }
                  setState(() {
                    _currentIndex = switch (notification.type) {
                      'driver_offer' => 1,
                      'order_ready' => 0,
                      _ => 5,
                    };
                  });
                },
              ),
            ),
          );
        }
      }
      _knownNotificationIds
        ..clear()
        ..addAll(data.items.map((item) => item.id));
      setState(() {
        _notifications = data.items;
        _unreadCount = data.unreadCount;
        _notificationRefreshError = null;
      });
    } catch (error) {
      if (!mounted) return;
      setState(() => _notificationRefreshError = error.toString());
    } finally {
      _refreshingNotifications = false;
    }
  }

  Future<void> _loadDashboard() async {
    setState(() {
      _loading = true;
      _loadError = null;
    });

    try {
      final data = await Future.wait<Object>([
        DeliveryService.getMyDeliveries(),
        DeliveryService.getAvailableMissions(),
        DeliveryService.getDriverProfile(),
        DriverNotificationService.getNotifications(),
        DeliveryService.getMissionHistory(),
      ]);
      if (!mounted) return;

      final notificationData = data[3] as DriverNotifications;
      final offers = data[1] as List<Delivery>;
      final knownOfferIds = _offers.map((offer) => offer.id).toSet();
      final newOffers = offers
          .where((mission) => !knownOfferIds.contains(mission.id))
          .toList();
      _knownNotificationIds
        ..clear()
        ..addAll(notificationData.items.map((item) => item.id));
      setState(() {
        _deliveries = data[0] as List<Delivery>;
        _offers = offers;
        _profile = data[2] as DriverProfile;
        _notifications = notificationData.items;
        _missionHistory = data[4] as List<DriverMissionOffer>;
        _unreadCount = notificationData.unreadCount;
        _missionRefreshError = null;
        _loading = false;
      });
      _signalNewOffers(newOffers);
      unawaited(_resumeLocationIfGranted());
    } catch (error) {
      if (!mounted) return;
      setState(() {
        _loading = false;
        _loadError = error.toString();
      });
    }
  }

  Future<void> _resumeLocationIfGranted() async {
    if (_profile?.isOnline != true) return;
    try {
      if (!await Geolocator.isLocationServiceEnabled()) {
        setState(() => _locationError = 'Activez le service de localisation.');
        return;
      }
      final permission = await Geolocator.checkPermission();
      if (permission == LocationPermission.denied ||
          permission == LocationPermission.deniedForever ||
          permission == LocationPermission.unableToDetermine) {
        setState(() => _locationError = 'Autorisez l’accès à votre position.');
        return;
      }
      _startLocationTracking();
    } catch (error) {
      if (mounted) setState(() => _locationError = error.toString());
    }
  }

  Future<void> _ensureLocationPermission() async {
    if (!await Geolocator.isLocationServiceEnabled()) {
      throw StateError('Activez le service de localisation de votre appareil.');
    }
    var permission = await Geolocator.checkPermission();
    if (permission == LocationPermission.denied ||
        permission == LocationPermission.unableToDetermine) {
      permission = await Geolocator.requestPermission();
    }
    if (permission == LocationPermission.denied) {
      throw StateError(
        'L’autorisation GPS est nécessaire pour passer en ligne.',
      );
    }
    if (permission == LocationPermission.deniedForever) {
      throw StateError(
        'Autorisez la localisation dans les réglages de votre appareil.',
      );
    }
  }

  void _startLocationTracking() {
    unawaited(_locationSubscription?.cancel());
    _locationSubscription =
        Geolocator.getPositionStream(
          locationSettings: const LocationSettings(
            accuracy: LocationAccuracy.high,
            distanceFilter: 25,
          ),
        ).listen(
          (position) {
            if (!mounted) return;
            setState(() {
              _position = position;
              _locationError = null;
              final profile = _profile;
              if (profile != null) {
                _profile = profile.withLocation(
                  position.latitude,
                  position.longitude,
                );
              }
            });
            unawaited(_sendLocation(position));
          },
          onError: (Object error) {
            if (mounted) setState(() => _locationError = error.toString());
          },
        );
  }

  Future<void> _sendLocation(Position position) async {
    if (_profile?.isOnline != true) return;
    try {
      await DeliveryService.updateLocation(
        position.latitude,
        position.longitude,
      );
    } catch (error) {
      if (mounted) setState(() => _locationError = error.toString());
    }
  }

  Future<void> _refreshPosition() async {
    if (_refreshingPosition) return;
    if (_profile?.isOnline != true) {
      setState(
        () => _locationError = 'Passez en ligne pour partager votre GPS.',
      );
      return;
    }
    setState(() {
      _refreshingPosition = true;
      _locationError = null;
    });
    try {
      await _ensureLocationPermission();
      final position = await Geolocator.getCurrentPosition(
        locationSettings: const LocationSettings(
          accuracy: LocationAccuracy.high,
        ),
      );
      if (!mounted) return;
      setState(() {
        _position = position;
        _locationError = null;
        _profile = _profile?.withLocation(
          position.latitude,
          position.longitude,
        );
      });
      await _sendLocation(position);
    } catch (error) {
      if (!mounted) return;
      setState(() => _locationError = error.toString());
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('Position non actualisée : $error'),
          backgroundColor: AppColors.danger,
        ),
      );
    } finally {
      if (mounted) setState(() => _refreshingPosition = false);
    }
  }

  Future<void> _toggleOnline(bool isOnline) async {
    if (_changingAvailability) return;
    setState(() => _changingAvailability = true);
    try {
      if (isOnline) await _ensureLocationPermission();
      final data = await DeliveryService.setOnline(isOnline);
      if (!mounted) return;
      setState(() {
        _profile = _profile?.withAvailability(data);
        _locationError = null;
      });
      if (isOnline) {
        _startLocationTracking();
      } else {
        await _locationSubscription?.cancel();
        _locationSubscription = null;
      }
      await _loadDashboard();
    } catch (error) {
      if (!mounted) return;
      setState(() {
        _locationError = isOnline ? error.toString() : _locationError;
      });
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('Impossible de modifier votre disponibilité : $error'),
          backgroundColor: AppColors.danger,
        ),
      );
    } finally {
      if (mounted) setState(() => _changingAvailability = false);
    }
  }

  Future<void> _acceptMission(Delivery mission) async {
    setState(() => _busyMissionIds.add(mission.id));
    try {
      await DeliveryService.acceptMission(mission.id);
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Mission acceptée. Bonne livraison !'),
          backgroundColor: AppColors.success,
        ),
      );
      await _loadDashboard();
    } catch (error) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('La mission n’a pas pu être acceptée : $error'),
          backgroundColor: AppColors.danger,
        ),
      );
    } finally {
      if (mounted) setState(() => _busyMissionIds.remove(mission.id));
    }
  }

  Future<void> _rejectMission(Delivery mission) async {
    setState(() => _busyMissionIds.add(mission.id));
    try {
      await DeliveryService.rejectMission(mission.id);
      if (!mounted) return;
      setState(() => _offers.removeWhere((item) => item.id == mission.id));
      await _refreshAvailableMissions();
      if (!mounted) return;
      ScaffoldMessenger.of(context)
          .showSnackBar(const SnackBar(content: Text('Mission refusée.')));
    } catch (error) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('La mission n’a pas pu être refusée : $error'),
          backgroundColor: AppColors.danger,
        ),
      );
    } finally {
      if (mounted) setState(() => _busyMissionIds.remove(mission.id));
    }
  }

  Future<void> _logout() async {
    final auth = context.read<AuthProvider>();
    try {
      if (_profile?.isOnline == true) {
        await DeliveryService.setOnline(false);
      }
      await _locationSubscription?.cancel();
      await auth.logout();
      if (mounted) Navigator.pushReplacementNamed(context, '/login');
    } catch (error) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('Déconnexion impossible : $error'),
          backgroundColor: AppColors.danger,
        ),
      );
    }
  }

  Future<void> _openDelivery(Delivery delivery) async {
    final completed = await Navigator.push<bool>(
      context,
      MaterialPageRoute(
        builder: (_) => DeliveryDetailScreen(delivery: delivery),
      ),
    );
    if (!mounted) return;
    await _loadDashboard();
    if (!mounted || completed != true) return;
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(
        content: Text('Livraison enregistrée dans l’historique.'),
        backgroundColor: AppColors.success,
      ),
    );
  }

  Future<void> _markAllNotificationsRead() async {
    try {
      await DriverNotificationService.markAllRead();
      if (!mounted) return;
      setState(() {
        _unreadCount = 0;
        _notifications = _notifications
            .map((item) => item.copyWith(isRead: true))
            .toList();
      });
    } catch (error) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            'Les notifications n’ont pas pu être mises à jour : $error',
          ),
          backgroundColor: AppColors.danger,
        ),
      );
    }
  }

  Future<void> _markNotificationRead(DriverNotification notification) async {
    if (notification.isRead) return;
    try {
      await DriverNotificationService.markRead(notification.id);
      if (!mounted) return;
      setState(() {
        _notifications = _notifications
            .map(
              (item) => item.id == notification.id
                  ? item.copyWith(isRead: true)
                  : item,
            )
            .toList();
        _unreadCount = (_unreadCount - 1).clamp(0, _unreadCount);
      });
    } catch (error) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('Notification non mise à jour : $error'),
          backgroundColor: AppColors.danger,
        ),
      );
    }
  }

  Delivery? get _activeDelivery {
    for (final delivery in _deliveries) {
      if (delivery.driverStatus != 'delivered' &&
          delivery.driverStatus != 'cancelled') {
        return delivery;
      }
    }
    return null;
  }

  bool get _canAcceptMission =>
      _profile?.isOnline == true && _profile?.isAvailable == true;

  List<Delivery> get _deliveredToday {
    final today = DateTime.now();
    return _deliveries.where((delivery) {
      if (delivery.driverStatus != 'delivered') return false;
      final deliveredAt = delivery.deliveredAt;
      if (deliveredAt == null) return false;
      final localDeliveryDate = deliveredAt.toLocal();
      return localDeliveryDate.year == today.year &&
          localDeliveryDate.month == today.month &&
          localDeliveryDate.day == today.day;
    }).toList();
  }

  double get _feesToday => _deliveredToday.fold(
    0,
    (total, delivery) => total + delivery.deliveryFee,
  );

  String _durationLabel(int seconds) {
    final hours = seconds ~/ 3600;
    final minutes = (seconds % 3600) ~/ 60;
    return hours == 0 ? '${minutes}min' : '${hours}h ${minutes}min';
  }

  String _statusLabel(String status) {
    switch (status) {
      case 'accepted':
      case 'assigned_to_delivery':
        return 'Mission acceptée';
      case 'picked_up':
        return 'Commande récupérée';
      case 'on_the_way':
        return 'En route';
      case 'delivered':
        return 'Livraison terminée';
      case 'available':
      case 'ready':
        return 'Nouvelle mission';
      default:
        return status.replaceAll('_', ' ');
    }
  }

  @override
  Widget build(BuildContext context) {
    final user = context.watch<AuthProvider>().user;
    final firstName = user?.firstName ?? 'Livreur';
    final isWide = MediaQuery.sizeOf(context).width >= 1000;
    final sidebar = Sidebar(
      currentIndex: _currentIndex,
      onTap: (index) => setState(() => _currentIndex = index),
      onLogout: _logout,
      driverName: '$firstName ${user?.lastName ?? ''}'.trim(),
      unreadCount: _unreadCount,
    );

    return Scaffold(
      drawer: isWide
          ? null
          : Drawer(
              width: 270,
              child: Sidebar(
                currentIndex: _currentIndex,
                onTap: (index) => setState(() => _currentIndex = index),
                onLogout: _logout,
                driverName: '$firstName ${user?.lastName ?? ''}'.trim(),
                unreadCount: _unreadCount,
                isDrawer: true,
              ),
            ),
      body: SafeArea(
        child: Row(
          children: [
            if (isWide) sidebar,
            Expanded(
              child: Column(
                children: [
                  _header(firstName, isWide),
                  const Divider(height: 1, color: AppColors.border),
                  Expanded(
                    child: _loading
                        ? const Center(
                            child: CircularProgressIndicator(
                              color: AppColors.primaryDark,
                            ),
                          )
                        : _loadError != null
                        ? _loadErrorPanel()
                        : _pageContent(isWide),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _header(String firstName, bool isWide) {
    final user = context.watch<AuthProvider>().user;
    return Padding(
      padding: EdgeInsets.fromLTRB(isWide ? 24 : 10, 12, isWide ? 24 : 10, 12),
      child: Row(
        children: [
          if (!isWide)
            Builder(
              builder: (context) => IconButton(
                tooltip: 'Ouvrir le menu',
                onPressed: () => Scaffold.of(context).openDrawer(),
                icon: const Icon(Icons.menu_rounded),
              ),
            ),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Bonjour $firstName ! 👋',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(
                    fontSize: isWide ? 24 : 16,
                    fontWeight: FontWeight.w900,
                    letterSpacing: -0.5,
                  ),
                ),
                if (isWide)
                  const Text(
                    'Bonne route et livraisons réussies !',
                    style: TextStyle(color: AppColors.textMuted, fontSize: 12),
                  ),
              ],
            ),
          ),
          _onlineControl(compact: !isWide),
          const SizedBox(width: 8),
          IconButton(
            tooltip: 'Notifications',
            onPressed: () => setState(() => _currentIndex = 5),
            icon: Badge(
              isLabelVisible: _unreadCount > 0,
              label: Text('$_unreadCount'),
              child: const Icon(Icons.notifications_none_rounded, size: 23),
            ),
          ),
          if (isWide || MediaQuery.sizeOf(context).width > 520) ...[
            const SizedBox(width: 4),
            CircleAvatar(
              radius: 19,
              backgroundColor: AppColors.primary,
              child: Text(
                (user?.firstName.isNotEmpty == true ? user!.firstName[0] : 'L')
                    .toUpperCase(),
                style: const TextStyle(
                  color: Colors.black,
                  fontWeight: FontWeight.w900,
                ),
              ),
            ),
          ],
        ],
      ),
    );
  }

  Widget _onlineControl({required bool compact}) {
    final online = _profile?.isOnline ?? false;
    return Container(
      padding: EdgeInsets.only(
        left: compact ? 8 : 12,
        right: compact ? 2 : 5,
        top: 3,
        bottom: 3,
      ),
      decoration: BoxDecoration(
        color: AppColors.primary.withValues(alpha: 0.14),
        borderRadius: BorderRadius.circular(22),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(
            Icons.circle,
            size: 8,
            color: online ? AppColors.success : AppColors.textMuted,
          ),
          if (!compact) ...[
            const SizedBox(width: 7),
            Text(
              online ? 'En ligne' : 'Hors ligne',
              style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w700),
            ),
          ],
          Switch.adaptive(
            value: online,
            onChanged: _changingAvailability ? null : _toggleOnline,
            activeTrackColor: AppColors.primary,
            materialTapTargetSize: MaterialTapTargetSize.shrinkWrap,
          ),
        ],
      ),
    );
  }

  Widget _pageContent(bool isWide) {
    if (_currentIndex == 0) return _dashboardPage();
    if (_currentIndex == 1) return _missionsPage();
    if (_currentIndex == 2) return _positionPage();
    if (_currentIndex == 3) return _earningsPage();
    if (_currentIndex == 4) return _profilePage();
    if (_currentIndex == 5) return _notificationsPage();
    return _settingsPage();
  }

  Widget _dashboardPage() {
    return LayoutBuilder(
      builder: (context, constraints) {
        final width = constraints.maxWidth;
        final columns = width >= 850
            ? 4
            : width >= 560
            ? 3
            : 2;
        const gap = 11.0;
        final cardWidth = (width - gap * (columns - 1)) / columns;
        final current = _activeDelivery;

        return RefreshIndicator(
          color: AppColors.primaryDark,
          onRefresh: _loadDashboard,
          child: ListView(
            padding: EdgeInsets.all(width >= 1000 ? 20 : 13),
            children: [
              Wrap(
                spacing: gap,
                runSpacing: gap,
                children: [
                  SizedBox(
                    width: cardWidth,
                    child: DashboardStatCard(
                      icon: Icons.delivery_dining_rounded,
                      title: 'Missions aujourd’hui',
                      value: '${_deliveredToday.length}',
                      caption: 'Livraisons terminées',
                      dark: true,
                    ),
                  ),
                  SizedBox(
                    width: cardWidth,
                    child: DashboardStatCard(
                      icon: Icons.account_balance_wallet_rounded,
                      title: 'Frais de livraison',
                      value: '${_feesToday.toStringAsFixed(2)} TND',
                      caption: 'Sur les livraisons du jour',
                    ),
                  ),
                  SizedBox(
                    width: cardWidth,
                    child: const DashboardStatCard(
                      icon: Icons.star_rounded,
                      title: 'Ma note',
                      value: '—',
                      caption: 'Évaluation non disponible',
                      dark: true,
                    ),
                  ),
                  SizedBox(
                    width: cardWidth,
                    child: DashboardStatCard(
                      icon: Icons.schedule_rounded,
                      title: 'Temps en ligne',
                      value: _durationLabel(
                        _profile?.currentOnlineSeconds ?? 0,
                      ),
                      caption: _profile?.isOnline == true
                          ? 'Session en cours'
                          : 'Aujourd’hui',
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 15),
              if (width >= 920)
                Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Expanded(flex: 3, child: _mapPanel()),
                    const SizedBox(width: 15),
                    Expanded(flex: 2, child: _activeMissionPanel(current)),
                  ],
                )
              else ...[
                _mapPanel(),
                const SizedBox(height: 13),
                _activeMissionPanel(current),
              ],
              const SizedBox(height: 14),
              if (width >= 920)
                Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Expanded(
                      flex: 3,
                      child: _offersPanel(compact: true, showAll: false),
                    ),
                    const SizedBox(width: 15),
                    Expanded(flex: 2, child: _historyPanel()),
                  ],
                )
              else ...[
                _offersPanel(compact: false, showAll: false),
                const SizedBox(height: 13),
                _historyPanel(),
              ],
            ],
          ),
        );
      },
    );
  }

  Widget _mapPanel() {
    final profile = _profile;
    return PositionMapCard(
      isOnline: profile?.isOnline ?? false,
      latitude: _position?.latitude ?? profile?.latitude,
      longitude: _position?.longitude ?? profile?.longitude,
      locationError: _locationError,
      onEnableLocation: () => _toggleOnline(true),
      onRefresh: _refreshPosition,
    );
  }

  Widget _activeMissionPanel(Delivery? delivery) {
    return DashboardSection(
      title: 'Mission en cours',
      icon: Icons.delivery_dining_rounded,
      trailing: delivery == null
          ? null
          : _statusChip(
              _statusLabel(delivery.driverStatus),
              AppColors.primaryDark,
            ),
      child: delivery == null
          ? _emptyMessage(
              Icons.route_rounded,
              'Aucune mission en cours',
              'Acceptez une nouvelle mission pour la voir ici.',
            )
          : Padding(
              padding: const EdgeInsets.all(14),
              child: Column(
                children: [
                  _missionPlace(
                    Icons.restaurant_rounded,
                    delivery.restaurantName ?? 'Restaurant',
                    delivery.restaurantAddress ?? 'Adresse du restaurant',
                  ),
                  const Padding(
                    padding: EdgeInsets.symmetric(vertical: 5),
                    child: Icon(
                      Icons.south_rounded,
                      color: AppColors.primaryDark,
                      size: 21,
                    ),
                  ),
                  _missionPlace(
                    Icons.person_pin_circle_rounded,
                    delivery.clientName?.isNotEmpty == true
                        ? delivery.clientName!
                        : 'Client',
                    '${delivery.deliveryStreet ?? ''}, ${delivery.deliveryCity ?? ''}'
                        .replaceAll(RegExp(r'^,\s*|,\s*$'), ''),
                  ),
                  const SizedBox(height: 12),
                  Row(
                    children: [
                      const Icon(
                        Icons.confirmation_number_outlined,
                        size: 16,
                        color: AppColors.textMuted,
                      ),
                      const SizedBox(width: 5),
                      Expanded(
                        child: Text(
                          delivery.orderNumber,
                          style: const TextStyle(
                            fontSize: 11,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                      ),
                      Text(
                        '${delivery.deliveryFee.toStringAsFixed(2)} TND',
                        style: const TextStyle(
                          color: AppColors.success,
                          fontSize: 12,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  SizedBox(
                    width: double.infinity,
                    child: ElevatedButton.icon(
                      onPressed: () => _openDelivery(delivery),
                      icon: const Icon(Icons.navigation_rounded, size: 17),
                      label: const Text('Continuer la mission'),
                    ),
                  ),
                ],
              ),
            ),
    );
  }

  Widget _missionPlace(IconData icon, String name, String address) {
    return Row(
      children: [
        Container(
          width: 39,
          height: 39,
          decoration: BoxDecoration(
            color: AppColors.primary.withValues(alpha: 0.17),
            shape: BoxShape.circle,
          ),
          child: Icon(icon, color: AppColors.primaryDark, size: 20),
        ),
        const SizedBox(width: 10),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                name,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.w800,
                ),
              ),
              const SizedBox(height: 2),
              Text(
                address.isEmpty ? 'Adresse non renseignée' : address,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(
                  color: AppColors.textMuted,
                  fontSize: 10,
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _offersPanel({required bool compact, required bool showAll}) {
    final offers = showAll ? _offers : _offers.take(compact ? 1 : 2).toList();
    return DashboardSection(
      title: 'Nouvelles missions',
      icon: Icons.bolt_rounded,
      trailing: TextButton(
        onPressed: () => setState(() => _currentIndex = 1),
        child: Text(
          'Voir toutes${_offers.isNotEmpty ? ' (${_offers.length})' : ''}',
        ),
      ),
      child: offers.isEmpty
          ? _emptyMessage(
              Icons.inbox_outlined,
              'Aucune nouvelle mission',
              _missionRefreshError ??
                  'Les nouvelles commandes apparaîtront ici dès leur envoi.',
            )
          : Column(
              children: [
                if (_missionRefreshError != null) ...[
                  Padding(
                    padding: const EdgeInsets.all(12),
                    child: Text(
                      'Actualisation des missions impossible : $_missionRefreshError',
                      style: const TextStyle(
                        color: AppColors.danger,
                        fontSize: 11,
                      ),
                    ),
                  ),
                ],
                for (var index = 0; index < offers.length; index++) ...[
                  _offerItem(offers[index]),
                  if (index < offers.length - 1)
                    const Divider(height: 1, color: AppColors.border),
                ],
              ],
            ),
    );
  }

  Widget _offerItem(Delivery mission) {
    final busy = _busyMissionIds.contains(mission.id);
    return Padding(
      padding: const EdgeInsets.all(12),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                width: 46,
                height: 46,
                decoration: BoxDecoration(
                  color: AppColors.sidebarBg,
                  borderRadius: BorderRadius.circular(13),
                ),
                child: const Icon(
                  Icons.restaurant_menu_rounded,
                  color: AppColors.primary,
                  size: 24,
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      mission.restaurantName ?? 'Nouvelle commande',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                    const SizedBox(height: 3),
                    Text(
                      '${mission.clientName?.isNotEmpty == true ? mission.clientName : 'Client'} · ${mission.deliveryCity ?? 'Adresse à confirmer'}',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        color: AppColors.textMuted,
                        fontSize: 10,
                      ),
                    ),
                  ],
                ),
              ),
              Text(
                '${mission.deliveryFee.toStringAsFixed(2)} TND',
                style: const TextStyle(
                  color: AppColors.success,
                  fontSize: 11,
                  fontWeight: FontWeight.w800,
                ),
              ),
            ],
          ),
          const SizedBox(height: 8),
          Text(
            '${mission.orderNumber}  ·  ${mission.deliveryStreet ?? 'Adresse non renseignée'}',
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: const TextStyle(color: AppColors.textMuted, fontSize: 10),
          ),
          const SizedBox(height: 10),
          Row(
            children: [
              Expanded(
                child: OutlinedButton.icon(
                  onPressed: busy ? null : () => _rejectMission(mission),
                  icon: const Icon(Icons.close_rounded, size: 16),
                  label: const Text('Refuser'),
                  style: OutlinedButton.styleFrom(
                    foregroundColor: AppColors.textMain,
                    side: const BorderSide(color: AppColors.border),
                    padding: const EdgeInsets.symmetric(vertical: 10),
                  ),
                ),
              ),
              const SizedBox(width: 9),
              Expanded(
                child: ElevatedButton.icon(
                  onPressed: busy || !_canAcceptMission
                      ? null
                      : () => _acceptMission(mission),
                  icon: busy
                      ? const SizedBox(
                          width: 14,
                          height: 14,
                          child: CircularProgressIndicator(
                            strokeWidth: 2,
                            color: Colors.black,
                          ),
                        )
                      : const Icon(Icons.check_rounded, size: 16),
                  label: const Text('Accepter'),
                  style: ElevatedButton.styleFrom(
                    padding: const EdgeInsets.symmetric(vertical: 10),
                  ),
                ),
              ),
            ],
          ),
          if (!_canAcceptMission) ...[
            const SizedBox(height: 7),
            Text(
              _profile?.isOnline != true
                  ? 'Passez en ligne pour accepter une mission.'
                  : 'Terminez votre mission actuelle avant d’en accepter une autre.',
              style: const TextStyle(color: AppColors.textMuted, fontSize: 9),
            ),
          ],
        ],
      ),
    );
  }

  Widget _historyPanel() {
    final activities = _latestActivities;
    return DashboardSection(
      title: 'Historique récent',
      icon: Icons.history_rounded,
      child: activities.isEmpty
          ? _emptyMessage(
              Icons.history_rounded,
              'Votre activité apparaîtra ici',
              'Les étapes de vos missions seront conservées.',
            )
          : Column(
              children: [
                for (var index = 0; index < activities.length; index++) ...[
                  _activityRow(activities[index]),
                  if (index < activities.length - 1)
                    const Divider(height: 1, color: AppColors.border),
                ],
              ],
            ),
    );
  }

  List<_ActivityItem> get _latestActivities {
    final activities = <_ActivityItem>[];
    for (final delivery in _deliveries) {
      for (final event in delivery.statusHistory) {
        activities.add(_ActivityItem(delivery, event));
      }
    }
    activities.sort((a, b) {
      final first = a.event.changedAt;
      final second = b.event.changedAt;
      if (first == null) return 1;
      if (second == null) return -1;
      return second.compareTo(first);
    });
    return activities.take(3).toList();
  }

  Widget _activityRow(_ActivityItem item) {
    final delivered = item.event.status == 'delivered';
    final time = item.event.changedAt == null
        ? '—'
        : DateFormat('HH:mm').format(item.event.changedAt!.toLocal());
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 13, vertical: 12),
      child: Row(
        children: [
          Icon(
            delivered ? Icons.check_circle_rounded : Icons.circle,
            color: delivered ? AppColors.success : AppColors.primaryDark,
            size: 17,
          ),
          const SizedBox(width: 9),
          Expanded(
            child: Text(
              _statusLabel(item.event.status),
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w600),
            ),
          ),
          Text(
            time,
            style: const TextStyle(color: AppColors.textMuted, fontSize: 10),
          ),
          const SizedBox(width: 11),
          Text(
            delivered
                ? '+${item.delivery.deliveryFee.toStringAsFixed(2)} TND'
                : '—',
            style: TextStyle(
              color: delivered ? AppColors.success : AppColors.textMuted,
              fontSize: 10,
              fontWeight: FontWeight.w800,
            ),
          ),
        ],
      ),
    );
  }

  Widget _missionsPage() {
    final active = _activeDelivery;
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        _pageTitle(
          'Mes missions',
          'Suivez vos courses et les nouvelles offres.',
        ),
        const SizedBox(height: 14),
        _activeMissionPanel(active),
        const SizedBox(height: 15),
        _offersPanel(compact: false, showAll: true),
        const SizedBox(height: 15),
        DashboardSection(
          title: 'Historique des offres',
          icon: Icons.history_rounded,
          child: _missionHistory.isEmpty
              ? _emptyMessage(
                  Icons.history_rounded,
                  'Aucune offre reçue',
                  'Les offres acceptées, refusées et expirées apparaîtront ici.',
                )
              : Column(
                  children: [
                    for (
                      var index = 0;
                      index < _missionHistory.length;
                      index++
                    ) ...[
                      _missionHistoryRow(_missionHistory[index]),
                      if (index < _missionHistory.length - 1)
                        const Divider(height: 1, color: AppColors.border),
                    ],
                  ],
                ),
        ),
        const SizedBox(height: 15),
        DashboardSection(
          title: 'Livraisons terminées',
          icon: Icons.check_circle_outline_rounded,
          child:
              _deliveries
                  .where((delivery) => delivery.driverStatus == 'delivered')
                  .isEmpty
              ? _emptyMessage(
                  Icons.check_circle_outline_rounded,
                  'Aucune livraison terminée',
                  'Vos courses terminées apparaîtront ici.',
                )
              : Column(
                  children: [
                    for (final delivery
                        in _deliveries
                            .where(
                              (delivery) =>
                                  delivery.driverStatus == 'delivered',
                            )
                            .take(8))
                      _completedDeliveryRow(delivery),
                  ],
                ),
        ),
      ],
    );
  }

  Widget _missionHistoryRow(DriverMissionOffer entry) {
    final order = entry.order;
    final date = entry.offeredAt == null
        ? 'Date inconnue'
        : DateFormat('dd/MM/yyyy · HH:mm').format(entry.offeredAt!.toLocal());
    final (label, color) = switch (entry.status) {
      'accepted' => ('Acceptée', AppColors.success),
      'rejected' => ('Refusée', AppColors.danger),
      'timed_out' => ('Expirée', AppColors.textMuted),
      'unavailable' => ('Indisponible', AppColors.textMuted),
      _ => ('Proposée', AppColors.primaryDark),
    };

    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 11),
      child: Row(
        children: [
          const Icon(
            Icons.receipt_long_rounded,
            color: AppColors.primaryDark,
            size: 19,
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  order?.orderNumber ?? 'Commande indisponible',
                  style: const TextStyle(
                    fontSize: 11,
                    fontWeight: FontWeight.w800,
                  ),
                ),
                const SizedBox(height: 3),
                Text(
                  '${order?.restaurantName ?? 'Restaurant'} · $date',
                  style: const TextStyle(
                    color: AppColors.textMuted,
                    fontSize: 10,
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(width: 8),
          _statusChip(label, color),
        ],
      ),
    );
  }

  Widget _positionPage() {
    final latitude = _position?.latitude ?? _profile?.latitude;
    final longitude = _position?.longitude ?? _profile?.longitude;
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        _pageTitle(
          'Ma position',
          'Partage GPS uniquement lorsque vous êtes en ligne.',
        ),
        const SizedBox(height: 14),
        _mapPanel(),
        const SizedBox(height: 14),
        _infoCard(
          icon: Icons.my_location_rounded,
          title: 'Coordonnées GPS',
          value: latitude == null || longitude == null
              ? 'En attente de la position de votre appareil'
              : '${latitude.toStringAsFixed(6)}, ${longitude.toStringAsFixed(6)}',
        ),
        if (_locationError != null) ...[
          const SizedBox(height: 10),
          _infoCard(
            icon: Icons.warning_amber_rounded,
            title: 'Localisation',
            value: _locationError!,
          ),
        ],
        const SizedBox(height: 14),
        ElevatedButton.icon(
          onPressed: _refreshingPosition
              ? null
              : _profile?.isOnline == true
              ? _refreshPosition
              : () => _toggleOnline(true),
          icon: _refreshingPosition
              ? const SizedBox(
                  width: 18,
                  height: 18,
                  child: CircularProgressIndicator(strokeWidth: 2),
                )
              : Icon(
                  _profile?.isOnline == true
                      ? Icons.my_location_rounded
                      : Icons.wifi_tethering_rounded,
                ),
          label: Text(
            _refreshingPosition
                ? 'Actualisation...'
                : _profile?.isOnline == true
                ? 'Actualiser ma position'
                : 'Passer en ligne et activer le GPS',
          ),
        ),
      ],
    );
  }

  Widget _earningsPage() {
    final completed =
        _deliveries
            .where((delivery) => delivery.driverStatus == 'delivered')
            .toList()
          ..sort((first, second) {
            final firstDate = first.deliveredAt;
            final secondDate = second.deliveredAt;
            if (firstDate == null) return 1;
            if (secondDate == null) return -1;
            return secondDate.compareTo(firstDate);
          });
    final totalFees = completed.fold<double>(
      0,
      (sum, delivery) => sum + delivery.deliveryFee,
    );

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        _pageTitle('Mes gains', 'Montants basés sur les frais de livraison.'),
        const SizedBox(height: 14),
        Row(
          children: [
            Expanded(
              child: DashboardStatCard(
                icon: Icons.account_balance_wallet_rounded,
                title: 'Frais de livraison cumulés',
                value: '${totalFees.toStringAsFixed(2)} TND',
                caption: 'Sur ${completed.length} commandes terminées',
                dark: true,
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: DashboardStatCard(
                icon: Icons.today_rounded,
                title: 'Aujourd’hui',
                value: '${_feesToday.toStringAsFixed(2)} TND',
                caption: '${_deliveredToday.length} livraison(s)',
              ),
            ),
          ],
        ),
        const SizedBox(height: 14),
        DashboardSection(
          title: 'Livraisons récentes',
          icon: Icons.receipt_long_rounded,
          child: completed.isEmpty
              ? _emptyMessage(
                  Icons.account_balance_wallet_outlined,
                  'Aucun frais enregistré',
                  'Les frais apparaîtront après vos premières livraisons.',
                )
              : Column(
                  children: [
                    for (final delivery in completed.take(20))
                      _completedDeliveryRow(delivery),
                  ],
                ),
        ),
        const SizedBox(height: 10),
        const Text(
          'Les revenus réels du livreur ne sont pas encore fournis par le serveur. '
          'Les montants affichés correspondent uniquement aux frais de livraison.',
          style: TextStyle(color: AppColors.textMuted, fontSize: 10),
        ),
      ],
    );
  }

  Widget _completedDeliveryRow(Delivery delivery) {
    final date = delivery.deliveredAt == null
        ? 'Date inconnue'
        : DateFormat('dd/MM/yyyy · HH:mm')
              .format(delivery.deliveredAt!.toLocal());
    return InkWell(
      onTap: () => _openDelivery(delivery),
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
        child: Row(
          children: [
            Container(
              width: 37,
              height: 37,
              decoration: BoxDecoration(
                color: AppColors.success.withValues(alpha: 0.1),
                borderRadius: BorderRadius.circular(12),
              ),
              child: const Icon(
                Icons.check_rounded,
                color: AppColors.success,
                size: 20,
              ),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    delivery.restaurantName ?? delivery.orderNumber,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(
                      fontSize: 11,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                  const SizedBox(height: 3),
                  Text(
                    '$date · ${delivery.orderNumber}',
                    style: const TextStyle(
                      color: AppColors.textMuted,
                      fontSize: 9,
                    ),
                  ),
                ],
              ),
            ),
            Text(
              '+${delivery.deliveryFee.toStringAsFixed(2)} TND',
              style: const TextStyle(
                color: AppColors.success,
                fontSize: 11,
                fontWeight: FontWeight.w800,
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _profilePage() {
    final user = context.watch<AuthProvider>().user;
    final profile = _profile;
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        _pageTitle('Mon profil', 'Vos informations de livreur.'),
        const SizedBox(height: 14),
        DashboardSection(
          title: 'Informations personnelles',
          icon: Icons.person_outline_rounded,
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              children: [
                CircleAvatar(
                  radius: 35,
                  backgroundColor: AppColors.primary,
                  child: Text(
                    (user?.firstName.isNotEmpty == true
                            ? user!.firstName[0]
                            : 'L')
                        .toUpperCase(),
                    style: const TextStyle(
                      color: Colors.black,
                      fontSize: 25,
                      fontWeight: FontWeight.w900,
                    ),
                  ),
                ),
                const SizedBox(height: 10),
                Text(
                  '${user?.firstName ?? ''} ${user?.lastName ?? ''}'.trim(),
                  style: const TextStyle(
                    fontSize: 17,
                    fontWeight: FontWeight.w900,
                  ),
                ),
                const SizedBox(height: 3),
                Text(
                  user?.email ?? 'E-mail non renseigné',
                  style: const TextStyle(
                    color: AppColors.textMuted,
                    fontSize: 11,
                  ),
                ),
                const SizedBox(height: 17),
                _profileLine(
                  Icons.phone_outlined,
                  'Téléphone',
                  user?.phone ?? 'Non renseigné',
                ),
                _profileLine(
                  Icons.two_wheeler_rounded,
                  'Véhicule',
                  _vehicleLabel(profile?.vehicleType),
                ),
                _profileLine(
                  Icons.badge_outlined,
                  'Modèle',
                  profile?.vehicleModel ?? 'Non renseigné',
                ),
                _profileLine(
                  Icons.pin_outlined,
                  'Immatriculation',
                  profile?.vehiclePlate ?? 'Non renseignée',
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }

  String _vehicleLabel(String? type) {
    switch (type) {
      case 'moto':
        return 'Moto';
      case 'scooter':
        return 'Scooter';
      case 'bike':
        return 'Vélo';
      case 'car':
        return 'Voiture';
      default:
        return type ?? 'Non renseigné';
    }
  }

  Widget _profileLine(IconData icon, String label, String value) {
    return Padding(
      padding: const EdgeInsets.only(top: 13),
      child: Row(
        children: [
          Icon(icon, color: AppColors.primaryDark, size: 18),
          const SizedBox(width: 9),
          SizedBox(
            width: 108,
            child: Text(
              label,
              style: const TextStyle(color: AppColors.textMuted, fontSize: 11),
            ),
          ),
          Expanded(
            child: Text(
              value,
              textAlign: TextAlign.end,
              style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w700),
            ),
          ),
        ],
      ),
    );
  }

  Widget _notificationsPage() {
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        _pageTitle('Notifications', 'Restez informé de vos missions.'),
        if (_notificationRefreshError != null) ...[
          const SizedBox(height: 10),
          Text(
            'Actualisation des notifications impossible : $_notificationRefreshError',
            style: const TextStyle(color: AppColors.danger, fontSize: 11),
          ),
        ],
        const SizedBox(height: 14),
        DashboardSection(
          title: 'Toutes les notifications',
          icon: Icons.notifications_none_rounded,
          trailing: _unreadCount == 0
              ? null
              : TextButton(
                  onPressed: _markAllNotificationsRead,
                  child: const Text('Tout marquer comme lu'),
                ),
          child: _notifications.isEmpty
              ? _emptyMessage(
                  Icons.notifications_off_outlined,
                  'Aucune notification',
                  'Les mises à jour de vos missions apparaîtront ici.',
                )
              : Column(
                  children: [
                    for (
                      var index = 0;
                      index < _notifications.length;
                      index++
                    ) ...[
                      _notificationRow(_notifications[index]),
                      if (index < _notifications.length - 1)
                        const Divider(height: 1, color: AppColors.border),
                    ],
                  ],
                ),
        ),
      ],
    );
  }

  Widget _notificationRow(DriverNotification notification) {
    final time = notification.createdAt == null
        ? ''
        : DateFormat('dd/MM · HH:mm').format(notification.createdAt!.toLocal());
    return InkWell(
      onTap: () => _markNotificationRead(notification),
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Icon(
              notification.isRead
                  ? Icons.notifications_none_rounded
                  : Icons.notifications_active_rounded,
              color: notification.isRead
                  ? AppColors.textMuted
                  : AppColors.primaryDark,
              size: 20,
            ),
            const SizedBox(width: 10),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    notification.title,
                    style: TextStyle(
                      fontSize: 11,
                      fontWeight: notification.isRead
                          ? FontWeight.w600
                          : FontWeight.w900,
                    ),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    notification.message,
                    style: const TextStyle(
                      color: AppColors.textMuted,
                      fontSize: 10,
                    ),
                  ),
                  if (time.isNotEmpty) ...[
                    const SizedBox(height: 4),
                    Text(
                      time,
                      style: const TextStyle(
                        color: AppColors.textMuted,
                        fontSize: 9,
                      ),
                    ),
                  ],
                ],
              ),
            ),
            if (!notification.isRead)
              const Icon(Icons.circle, color: AppColors.primaryDark, size: 8),
          ],
        ),
      ),
    );
  }

  Widget _settingsPage() {
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        _pageTitle('Paramètres', 'Gérez votre disponibilité et votre compte.'),
        const SizedBox(height: 14),
        DashboardSection(
          title: 'Disponibilité',
          icon: Icons.toggle_on_rounded,
          child: Padding(
            padding: const EdgeInsets.all(15),
            child: Row(
              children: [
                const Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Recevoir des missions',
                        style: TextStyle(
                          fontSize: 12,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                      SizedBox(height: 4),
                      Text(
                        'Votre position est partagée quand vous êtes en ligne.',
                        style: TextStyle(
                          color: AppColors.textMuted,
                          fontSize: 10,
                        ),
                      ),
                    ],
                  ),
                ),
                Switch.adaptive(
                  value: _profile?.isOnline ?? false,
                  onChanged: _changingAvailability ? null : _toggleOnline,
                  activeTrackColor: AppColors.primary,
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 12),
        DashboardSection(
          title: 'Compte',
          icon: Icons.manage_accounts_outlined,
          child: ListTile(
            leading: const Icon(Icons.logout_rounded, color: AppColors.danger),
            title: const Text(
              'Se déconnecter',
              style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700),
            ),
            onTap: _logout,
          ),
        ),
        const SizedBox(height: 15),
        const Text(
          'GoFast Livreur · FoodiGo',
          textAlign: TextAlign.center,
          style: TextStyle(color: AppColors.textMuted, fontSize: 10),
        ),
      ],
    );
  }

  Widget _pageTitle(String title, String subtitle) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          title,
          style: const TextStyle(fontSize: 21, fontWeight: FontWeight.w900),
        ),
        const SizedBox(height: 4),
        Text(
          subtitle,
          style: const TextStyle(color: AppColors.textMuted, fontSize: 11),
        ),
      ],
    );
  }

  Widget _statusChip(String label, Color color) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 5),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.14),
        borderRadius: BorderRadius.circular(12),
      ),
      child: Text(
        label,
        style: TextStyle(
          color: color,
          fontSize: 9,
          fontWeight: FontWeight.w800,
        ),
      ),
    );
  }

  Widget _emptyMessage(IconData icon, String title, String message) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 17, vertical: 23),
      child: Column(
        children: [
          Icon(icon, color: AppColors.primaryDark, size: 30),
          const SizedBox(height: 8),
          Text(
            title,
            textAlign: TextAlign.center,
            style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w800),
          ),
          const SizedBox(height: 4),
          Text(
            message,
            textAlign: TextAlign.center,
            style: const TextStyle(color: AppColors.textMuted, fontSize: 10),
          ),
        ],
      ),
    );
  }

  Widget _infoCard({
    required IconData icon,
    required String title,
    required String value,
  }) {
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: AppColors.surface,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: AppColors.border),
      ),
      child: Row(
        children: [
          Icon(icon, color: AppColors.primaryDark, size: 20),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  title,
                  style: const TextStyle(
                    color: AppColors.textMuted,
                    fontSize: 10,
                  ),
                ),
                const SizedBox(height: 3),
                Text(
                  value,
                  style: const TextStyle(
                    fontSize: 11,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _loadErrorPanel() {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(25),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Icon(
              Icons.cloud_off_rounded,
              color: AppColors.danger,
              size: 37,
            ),
            const SizedBox(height: 11),
            const Text(
              'Impossible de charger le tableau de bord.',
              textAlign: TextAlign.center,
              style: TextStyle(fontWeight: FontWeight.w800),
            ),
            const SizedBox(height: 5),
            Text(
              _loadError ?? '',
              textAlign: TextAlign.center,
              style: const TextStyle(color: AppColors.textMuted, fontSize: 11),
            ),
            const SizedBox(height: 12),
            ElevatedButton.icon(
              onPressed: _loadDashboard,
              icon: const Icon(Icons.refresh_rounded, size: 17),
              label: const Text('Réessayer'),
            ),
          ],
        ),
      ),
    );
  }
}

class _ActivityItem {
  final Delivery delivery;
  final DeliveryStatusEvent event;

  const _ActivityItem(this.delivery, this.event);
}
