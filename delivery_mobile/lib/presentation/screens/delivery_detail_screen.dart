import 'dart:async';

import 'package:flutter/material.dart';

import '../../core/theme/app_theme.dart';
import '../../data/models/delivery.dart';
import '../../data/services/delivery_service.dart';

class DeliveryDetailScreen extends StatefulWidget {
  final Delivery delivery;

  const DeliveryDetailScreen({super.key, required this.delivery});

  @override
  State<DeliveryDetailScreen> createState() => _DeliveryDetailScreenState();
}

class _DeliveryDetailScreenState extends State<DeliveryDetailScreen> {
  late Delivery _delivery;
  late String _status;
  bool _loading = false;
  bool _refreshingDelivery = false;
  String? _refreshError;
  Timer? _deliveryRefreshTimer;

  @override
  void initState() {
    super.initState();
    _delivery = widget.delivery;
    _status = _delivery.driverStatus;
    unawaited(_refreshDelivery());
    _deliveryRefreshTimer = Timer.periodic(
      const Duration(seconds: 5),
      (_) => unawaited(_refreshDelivery()),
    );
  }

  @override
  void dispose() {
    _deliveryRefreshTimer?.cancel();
    super.dispose();
  }

  Future<void> _refreshDelivery() async {
    if (_refreshingDelivery || _loading) return;
    _refreshingDelivery = true;
    try {
      final delivery = await DeliveryService.getDelivery(_delivery.id);
      if (!mounted) return;
      setState(() {
        _delivery = delivery;
        _status = delivery.driverStatus;
        _refreshError = null;
      });
    } catch (error) {
      if (!mounted) return;
      final message = error.toString();
      if (_refreshError != message) {
        setState(() => _refreshError = message);
      }
    } finally {
      _refreshingDelivery = false;
    }
  }

  int get _currentStep {
    switch (_status) {
      case 'picked_up':
        return 1;
      case 'on_the_way':
        return 2;
      case 'delivered':
        return 3;
      default:
        return 0;
    }
  }

  Future<void> _updateStatus(String action, String newStatus) async {
    setState(() => _loading = true);
    try {
      await DeliveryService.updateStatus(_delivery.id, action);
      if (!mounted) return;
      setState(() {
        _status = newStatus;
        _loading = false;
      });
      if (newStatus == 'delivered') {
        Navigator.pop(context, true);
        return;
      }
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Statut de la mission mis à jour.'),
          backgroundColor: AppColors.success,
        ),
      );
    } catch (error) {
      if (!mounted) return;
      setState(() => _loading = false);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('La mission n’a pas pu être mise à jour : $error'),
          backgroundColor: AppColors.danger,
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final delivery = _delivery;
    final action = _nextAction;

    return Scaffold(
      appBar: AppBar(
        leading: IconButton(
          tooltip: 'Retour',
          onPressed: () => Navigator.pop(context),
          icon: const Icon(Icons.arrow_back_rounded),
        ),
        title: Text('Mission ${delivery.orderNumber}'),
      ),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(16, 5, 16, 20),
        children: [
          Container(
            padding: const EdgeInsets.all(17),
            decoration: BoxDecoration(
              color: AppColors.cardDark,
              borderRadius: BorderRadius.circular(19),
            ),
            child: Row(
              children: [
                Container(
                  width: 48,
                  height: 48,
                  decoration: BoxDecoration(
                    color: AppColors.primary,
                    borderRadius: BorderRadius.circular(15),
                  ),
                  child: const Icon(
                    Icons.delivery_dining_rounded,
                    color: Colors.black,
                    size: 29,
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        delivery.orderNumber,
                        style: const TextStyle(
                          color: Colors.white70,
                          fontSize: 11,
                        ),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        _statusLabel(_status),
                        style: const TextStyle(
                          color: Colors.white,
                          fontSize: 17,
                          fontWeight: FontWeight.w900,
                        ),
                      ),
                    ],
                  ),
                ),
                const Icon(
                  Icons.star_rounded,
                  color: AppColors.primary,
                  size: 22,
                ),
              ],
            ),
          ),
          const SizedBox(height: 13),
          _section(
            title: 'Progression de la mission',
            icon: Icons.route_rounded,
            child: Column(
              children: [
                _timelineStep(
                  'Mission acceptée',
                  'Rendez-vous au restaurant',
                  0,
                ),
                _timelineStep(
                  'Commande récupérée',
                  delivery.restaurantName ?? 'Au restaurant',
                  1,
                ),
                _timelineStep(
                  'En route vers le client',
                  'Suivez l’adresse de livraison',
                  2,
                ),
                _timelineStep(
                  'Livraison terminée',
                  'Commande remise au client',
                  3,
                  isLast: true,
                ),
              ],
            ),
          ),
          if (_refreshError != null) ...[
            const SizedBox(height: 12),
            Text(
              'Impossible d’actualiser le statut : $_refreshError',
              style: const TextStyle(color: AppColors.danger, fontSize: 12),
            ),
          ],
          if (_status == 'accepted' &&
              delivery.status != 'ready' &&
              delivery.status != 'assigned_to_delivery') ...[
            const SizedBox(height: 12),
            Container(
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(
                color: AppColors.primary.withValues(alpha: 0.14),
                borderRadius: BorderRadius.circular(15),
                border: Border.all(
                  color: AppColors.primary.withValues(alpha: 0.35),
                ),
              ),
              child: const Row(
                children: [
                  Icon(Icons.hourglass_top_rounded, color: AppColors.primary),
                  SizedBox(width: 10),
                  Expanded(
                    child: Text(
                      'Mission acceptée. En attente de la préparation de la commande au restaurant.',
                      style: TextStyle(fontSize: 12, height: 1.4),
                    ),
                  ),
                ],
              ),
            ),
          ],
          const SizedBox(height: 12),
          _section(
            title: 'Point de retrait',
            icon: Icons.storefront_rounded,
            child: _place(
              Icons.restaurant_rounded,
              delivery.restaurantName ?? 'Restaurant',
              delivery.restaurantAddress ?? 'Adresse non renseignée',
            ),
          ),
          const SizedBox(height: 12),
          _section(
            title: 'Adresse de livraison',
            icon: Icons.location_on_rounded,
            child: Column(
              children: [
                _place(
                  Icons.person_pin_circle_rounded,
                  delivery.clientName?.isNotEmpty == true
                      ? delivery.clientName!
                      : 'Client',
                  '${delivery.deliveryStreet ?? ''}, ${delivery.deliveryCity ?? ''}'
                      .replaceAll(RegExp(r'^,\s*|,\s*$'), ''),
                ),
                if (delivery.clientPhone?.isNotEmpty == true) ...[
                  const SizedBox(height: 12),
                  Row(
                    children: [
                      const Icon(
                        Icons.phone_outlined,
                        color: AppColors.textMuted,
                        size: 17,
                      ),
                      const SizedBox(width: 8),
                      SelectableText(
                        delivery.clientPhone!,
                        style: const TextStyle(
                          fontSize: 12,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ],
                  ),
                ],
              ],
            ),
          ),
          const SizedBox(height: 12),
          Container(
            padding: const EdgeInsets.all(15),
            decoration: BoxDecoration(
              color: AppColors.primary.withValues(alpha: 0.18),
              borderRadius: BorderRadius.circular(16),
              border: Border.all(
                color: AppColors.primary.withValues(alpha: 0.4),
              ),
            ),
            child: Column(
              children: [
                _amountRow('Total commande', delivery.total),
                const SizedBox(height: 8),
                const Divider(height: 1, color: AppColors.border),
                const SizedBox(height: 8),
                _amountRow(
                  'Frais de livraison',
                  delivery.deliveryFee,
                  emphasize: true,
                ),
              ],
            ),
          ),
        ],
      ),
      bottomNavigationBar: action == null
          ? null
          : SafeArea(
              minimum: const EdgeInsets.fromLTRB(16, 8, 16, 13),
              child: _progressButton(action),
            ),
    );
  }

  Widget _progressButton((String, String, IconData, String) action) {
    return SizedBox(
      height: 50,
      child: ElevatedButton.icon(
        onPressed: _loading ? null : () => _updateStatus(action.$1, action.$2),
        icon: _loading
            ? const SizedBox(
                width: 17,
                height: 17,
                child: CircularProgressIndicator(
                  strokeWidth: 2,
                  color: Colors.black,
                ),
              )
            : Icon(action.$3, size: 19),
        label: Text(_loading ? 'Mise à jour…' : action.$4),
      ),
    );
  }

  (String, String, IconData, String)? get _nextAction {
    switch (_status) {
      case 'accepted':
        if (_delivery.status != 'ready' &&
            _delivery.status != 'assigned_to_delivery') {
          return null;
        }
        return (
          'pick-up',
          'picked_up',
          Icons.storefront_rounded,
          'Confirmer le retrait',
        );
      case 'assigned_to_delivery':
        return (
          'pick-up',
          'picked_up',
          Icons.storefront_rounded,
          'Confirmer le retrait',
        );
      case 'picked_up':
        return (
          'on-the-way',
          'on_the_way',
          Icons.navigation_rounded,
          'Démarrer la livraison',
        );
      case 'on_the_way':
        return (
          'delivered',
          'delivered',
          Icons.check_circle_outline_rounded,
          'Confirmer la livraison',
        );
      default:
        return null;
    }
  }

  String _statusLabel(String status) {
    switch (status) {
      case 'accepted':
      case 'assigned_to_delivery':
        return 'Mission acceptée';
      case 'picked_up':
        return 'Commande récupérée';
      case 'on_the_way':
        return 'En route vers le client';
      case 'delivered':
        return 'Livraison terminée';
      default:
        return status.replaceAll('_', ' ');
    }
  }

  Widget _section({
    required String title,
    required IconData icon,
    required Widget child,
  }) {
    return Container(
      padding: const EdgeInsets.all(15),
      decoration: BoxDecoration(
        color: AppColors.surface,
        borderRadius: BorderRadius.circular(17),
        border: Border.all(color: AppColors.border),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(icon, color: AppColors.primaryDark, size: 18),
              const SizedBox(width: 8),
              Text(
                title,
                style: const TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.w900,
                ),
              ),
            ],
          ),
          const SizedBox(height: 14),
          child,
        ],
      ),
    );
  }

  Widget _place(IconData icon, String name, String address) {
    return Row(
      children: [
        Container(
          width: 39,
          height: 39,
          decoration: BoxDecoration(
            color: AppColors.primary.withValues(alpha: 0.19),
            borderRadius: BorderRadius.circular(13),
          ),
          child: Icon(icon, color: AppColors.primaryDark, size: 19),
        ),
        const SizedBox(width: 10),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                name,
                style: const TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.w800,
                ),
              ),
              const SizedBox(height: 3),
              Text(
                address.isEmpty ? 'Adresse non renseignée' : address,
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

  Widget _timelineStep(
    String title,
    String subtitle,
    int step, {
    bool isLast = false,
  }) {
    final done = step <= _currentStep;
    final current = step == _currentStep;
    return IntrinsicHeight(
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(
            width: 22,
            child: Column(
              children: [
                Container(
                  width: 20,
                  height: 20,
                  decoration: BoxDecoration(
                    color: done ? AppColors.primary : AppColors.surfaceLight,
                    shape: BoxShape.circle,
                  ),
                  child: Icon(
                    done ? Icons.check_rounded : Icons.circle,
                    color: done ? Colors.black : AppColors.textMuted,
                    size: done ? 13 : 7,
                  ),
                ),
                if (!isLast)
                  Expanded(
                    child: Container(
                      width: 2,
                      margin: const EdgeInsets.symmetric(vertical: 3),
                      color: step < _currentStep
                          ? AppColors.primaryDark
                          : AppColors.border,
                    ),
                  ),
              ],
            ),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Padding(
              padding: EdgeInsets.only(bottom: isLast ? 0 : 16, top: 2),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    title,
                    style: TextStyle(
                      fontSize: 11,
                      fontWeight: current ? FontWeight.w900 : FontWeight.w600,
                    ),
                  ),
                  const SizedBox(height: 2),
                  Text(
                    subtitle,
                    style: const TextStyle(
                      color: AppColors.textMuted,
                      fontSize: 10,
                    ),
                  ),
                ],
              ),
            ),
          ),
          if (current)
            const Text(
              'EN COURS',
              style: TextStyle(
                color: AppColors.primaryDark,
                fontSize: 8,
                fontWeight: FontWeight.w900,
              ),
            ),
        ],
      ),
    );
  }

  Widget _amountRow(String label, double amount, {bool emphasize = false}) {
    return Row(
      children: [
        Expanded(
          child: Text(
            label,
            style: TextStyle(
              color: emphasize ? AppColors.textMain : AppColors.textMuted,
              fontSize: 11,
              fontWeight: emphasize ? FontWeight.w800 : FontWeight.w500,
            ),
          ),
        ),
        Text(
          '${amount.toStringAsFixed(2)} TND',
          style: TextStyle(
            color: emphasize ? AppColors.primaryDark : AppColors.textMain,
            fontSize: emphasize ? 14 : 11,
            fontWeight: FontWeight.w900,
          ),
        ),
      ],
    );
  }
}
