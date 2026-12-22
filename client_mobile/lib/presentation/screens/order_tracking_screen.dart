import 'dart:async';

import 'package:flutter/material.dart' hide Text;
import 'package:url_launcher/url_launcher.dart';

import '../../core/l10n/translated_text.dart';
import '../../core/theme/app_theme.dart';
import '../../data/models/order.dart';
import '../../data/services/restaurant_service.dart';

class OrderTrackingScreen extends StatefulWidget {
  final String? orderId;
  const OrderTrackingScreen({super.key, required this.orderId});

  @override
  State<OrderTrackingScreen> createState() => _OrderTrackingScreenState();
}

class _OrderTrackingScreenState extends State<OrderTrackingScreen> {
  static const _steps = [
    'pending',
    'accepted',
    'preparing',
    'ready',
    'assigned_to_delivery',
    'picked_up',
    'on_the_way',
    'delivered',
  ];

  static const _labels = {
    'pending': 'En attente du restaurant',
    'accepted': 'Commande acceptée',
    'preparing': 'En préparation',
    'ready': 'Prête à être récupérée',
    'assigned_to_delivery': 'Livreur assigné',
    'picked_up': 'Récupérée par le livreur',
    'on_the_way': 'En route vers toi',
    'delivered': 'Commande livrée',
    'rejected': 'Commande refusée',
    'cancelled': 'Commande annulée',
  };

  Order? _order;
  bool _loading = true;
  bool _refreshing = false;
  bool _startingPayment = false;
  bool _verifyingPayment = false;
  String? _error;
  String? _paymentId;
  Timer? _timer;

  @override
  void initState() {
    super.initState();
    if (widget.orderId?.trim().isNotEmpty != true) {
      _loading = false;
      _error = 'Identifiant de commande manquant. Ouvre le suivi depuis Mes commandes.';
      return;
    }
    _load();
    _timer = Timer.periodic(const Duration(seconds: 12), (_) {
      if (_order != null && !_isTerminal(_order!.status)) _load(silent: true);
    });
  }

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  bool _isTerminal(String status) =>
      const {'delivered', 'rejected', 'cancelled'}.contains(status);

  Future<void> _load({bool silent = false}) async {
    final orderId = widget.orderId?.trim();
    if (orderId == null || orderId.isEmpty) {
      if (mounted) {
        setState(() {
          _error = 'Identifiant de commande manquant. Ouvre le suivi depuis Mes commandes.';
          _loading = false;
        });
      }
      return;
    }
    if (_refreshing) return;
    if (mounted) {
      setState(() {
        _refreshing = true;
        if (_order == null && !silent) _loading = true;
        _error = null;
      });
    }
    try {
      final order = await OrderService.getOrder(orderId);
      if (!mounted) return;
      setState(() {
        _order = order;
        _loading = false;
      });
      if (_isTerminal(order.status)) _timer?.cancel();
    } catch (error) {
      if (!mounted) return;
      setState(() {
        _error = error.toString().replaceFirst('Exception: ', '');
        _loading = false;
      });
    } finally {
      if (mounted) setState(() => _refreshing = false);
    }
  }

  Future<void> _startPayment() async {
    final order = _order;
    if (order == null) return;
    setState(() {
      _startingPayment = true;
      _error = null;
    });
    try {
      final checkout = await OrderService.createPaymeeCheckout(order.id);
      final paymentId = checkout['paymentId']?.toString();
      final paymentUrl = checkout['paymentUrl']?.toString();
      if (paymentId == null ||
          paymentId.isEmpty ||
          paymentUrl == null ||
          paymentUrl.isEmpty) {
        throw Exception('Le lien de paiement est indisponible.');
      }

      final uri = Uri.tryParse(paymentUrl);
      if (uri == null || !{'https', 'http'}.contains(uri.scheme)) {
        throw Exception('Le lien de paiement reçu est invalide.');
      }
      if (!await launchUrl(uri, mode: LaunchMode.externalApplication)) {
        throw Exception(
          'Impossible d’ouvrir la page Paymee. Vérifie que le navigateur est disponible.',
        );
      }
      if (mounted) {
        setState(() => _paymentId = paymentId);
        _showMessage(
          'Termine le paiement dans le navigateur, puis reviens ici pour le vérifier.',
        );
      }
    } catch (error) {
      if (mounted) {
        setState(
          () => _error = error.toString().replaceFirst('Exception: ', ''),
        );
      }
    } finally {
      if (mounted) setState(() => _startingPayment = false);
    }
  }

  Future<void> _verifyPayment() async {
    final paymentId = _paymentId;
    if (paymentId == null) return;
    setState(() {
      _verifyingPayment = true;
      _error = null;
    });
    try {
      final status = await OrderService.verifyPayment(paymentId);
      if (!mounted) return;
      if (status == 'paid') {
        _showMessage('Paiement confirmé.');
        await _load();
      } else {
        _showMessage(
          'Paiement pas encore confirmé. Réessaie dans quelques instants.',
        );
      }
    } catch (error) {
      if (mounted) {
        setState(
          () => _error = error.toString().replaceFirst('Exception: ', ''),
        );
      }
    } finally {
      if (mounted) setState(() => _verifyingPayment = false);
    }
  }

  void _showMessage(String message) {
    ScaffoldMessenger.of(context)
        .showSnackBar(SnackBar(content: Text(message)));
  }

  int get _currentStep {
    final index = _steps.indexOf(_order?.status ?? '');
    return index < 0 ? 0 : index;
  }

  @override
  Widget build(BuildContext context) {
    final order = _order;
    return Scaffold(
      appBar: AppBar(
        title: const Text('Suivi de commande'),
        actions: [
          IconButton(
            tooltip: 'Actualiser',
            onPressed: _refreshing ? null : _load,
            icon: const Icon(Icons.refresh),
          ),
        ],
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : order == null
          ? _ErrorState(
              message: _error ?? 'Impossible de charger cette commande.',
              onRetry: widget.orderId?.trim().isNotEmpty == true
                  ? _load
                  : () => Navigator.pushReplacementNamed(context, '/orders'),
              actionLabel: widget.orderId?.trim().isNotEmpty == true
                  ? 'Réessayer'
                  : 'Mes commandes',
            )
          : RefreshIndicator(
              onRefresh: _load,
              child: ListView(
                padding: const EdgeInsets.all(20),
                children: [
                  Container(
                    padding: const EdgeInsets.all(18),
                    decoration: BoxDecoration(
                      gradient: const LinearGradient(
                        colors: [AppColors.primary, AppColors.primaryDark],
                      ),
                      borderRadius: BorderRadius.circular(18),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text(
                          'COMMANDE',
                          style: TextStyle(
                            color: Colors.white70,
                            fontSize: 11,
                            fontWeight: FontWeight.bold,
                            letterSpacing: 1.2,
                          ),
                        ),
                        const SizedBox(height: 6),
                        Text(
                          order.orderNumber,
                          style: const TextStyle(
                            color: Colors.white,
                            fontSize: 22,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                        if ((order.restaurantName ?? '').isNotEmpty) ...[
                          const SizedBox(height: 4),
                          Text(
                            order.restaurantName!,
                            style: const TextStyle(color: Colors.white70),
                          ),
                        ],
                        const SizedBox(height: 14),
                        Text(
                          _labels[order.status] ?? order.status,
                          style: const TextStyle(
                            color: Colors.white,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 16),
                  if (_error != null)
                    Container(
                      margin: const EdgeInsets.only(bottom: 12),
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        color: AppColors.danger.withValues(alpha: 0.08),
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: Text(
                        _error!,
                        style: const TextStyle(color: AppColors.danger),
                      ),
                    ),
                  if (order.status == 'rejected' || order.status == 'cancelled')
                    _TerminalMessage(status: order.status)
                  else
                    _Timeline(
                      steps: _steps,
                      labels: _labels,
                      currentStep: _currentStep,
                    ),
                  const SizedBox(height: 16),
                  _PaymentCard(
                    order: order,
                    startingPayment: _startingPayment,
                    verifyingPayment: _verifyingPayment,
                    canVerify: _paymentId != null,
                    onPay: _startPayment,
                    onVerify: _verifyPayment,
                  ),
                  const SizedBox(height: 16),
                  if (order.status == 'delivered')
                    ElevatedButton.icon(
                      onPressed: () => Navigator.pushNamed(
                        context,
                        '/review',
                        arguments: {
                          'orderId': order.id,
                          'restaurantName': order.restaurantName,
                        },
                      ),
                      icon: const Icon(Icons.star_outline),
                      label: const Text('Donner mon avis'),
                    ),
                ],
              ),
            ),
    );
  }
}

class _Timeline extends StatelessWidget {
  final List<String> steps;
  final Map<String, String> labels;
  final int currentStep;

  const _Timeline({
    required this.steps,
    required this.labels,
    required this.currentStep,
  });

  @override
  Widget build(BuildContext context) => Card(
    elevation: 0,
    shape: RoundedRectangleBorder(
      borderRadius: BorderRadius.circular(16),
      side: const BorderSide(color: AppColors.border),
    ),
    child: Padding(
      padding: const EdgeInsets.all(18),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text(
            'Progression',
            style: TextStyle(fontWeight: FontWeight.bold, fontSize: 17),
          ),
          const SizedBox(height: 14),
          for (var index = 0; index < steps.length; index++)
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                SizedBox(
                  width: 30,
                  child: Column(
                    children: [
                      Container(
                        width: 24,
                        height: 24,
                        decoration: BoxDecoration(
                          color: index <= currentStep
                              ? AppColors.primary
                              : AppColors.bgBody,
                          shape: BoxShape.circle,
                          border: Border.all(
                            color: index == currentStep
                                ? AppColors.primary
                                : AppColors.border,
                          ),
                        ),
                        child: Icon(
                          index < currentStep
                              ? Icons.check
                              : index == currentStep
                              ? Icons.circle
                              : Icons.circle_outlined,
                          color: index <= currentStep
                              ? Colors.white
                              : AppColors.textMuted,
                          size: index == currentStep ? 11 : 15,
                        ),
                      ),
                      if (index < steps.length - 1)
                        Container(
                          width: 2,
                          height: 22,
                          color: index < currentStep
                              ? AppColors.primary
                              : AppColors.border,
                        ),
                    ],
                  ),
                ),
                Expanded(
                  child: Padding(
                    padding: const EdgeInsets.only(top: 3, bottom: 18),
                    child: Text(
                      labels[steps[index]] ?? steps[index],
                      style: TextStyle(
                        fontWeight: index == currentStep
                            ? FontWeight.bold
                            : FontWeight.normal,
                        color: index <= currentStep
                            ? AppColors.textMain
                            : AppColors.textMuted,
                      ),
                    ),
                  ),
                ),
              ],
            ),
        ],
      ),
    ),
  );
}

class _PaymentCard extends StatelessWidget {
  final Order order;
  final bool startingPayment;
  final bool verifyingPayment;
  final bool canVerify;
  final VoidCallback onPay;
  final VoidCallback onVerify;

  const _PaymentCard({
    required this.order,
    required this.startingPayment,
    required this.verifyingPayment,
    required this.canVerify,
    required this.onPay,
    required this.onVerify,
  });

  @override
  Widget build(BuildContext context) {
    final online = order.paymentMethod == 'online';
    final paid = order.paymentStatus == 'paid';
    return Card(
      elevation: 0,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(16),
        side: const BorderSide(color: AppColors.border),
      ),
      child: Padding(
        padding: const EdgeInsets.all(18),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text(
              'Récapitulatif',
              style: TextStyle(fontWeight: FontWeight.bold, fontSize: 17),
            ),
            const SizedBox(height: 12),
            _row('Total', '${order.total.toStringAsFixed(2)} DT', bold: true),
            const SizedBox(height: 8),
            _row(
              'Paiement',
              online ? 'Paymee · en ligne' : 'Espèces à la livraison',
            ),
            const SizedBox(height: 8),
            _row(
              'État du paiement',
              paid
                  ? 'Payé'
                  : online
                  ? 'En attente'
                  : 'À la livraison',
            ),
            if (online &&
                !paid &&
                !{'cancelled', 'rejected'}.contains(order.status)) ...[
              const SizedBox(height: 14),
              if (!canVerify)
                SizedBox(
                  width: double.infinity,
                  child: ElevatedButton.icon(
                    onPressed: startingPayment ? null : onPay,
                    icon: startingPayment
                        ? const SizedBox(
                            width: 18,
                            height: 18,
                            child: CircularProgressIndicator(
                              color: Colors.white,
                              strokeWidth: 2,
                            ),
                          )
                        : const Icon(Icons.open_in_new),
                    label: Text(
                      startingPayment
                          ? 'Préparation du paiement...'
                          : 'Payer avec Paymee',
                    ),
                  ),
                )
              else
                SizedBox(
                  width: double.infinity,
                  child: OutlinedButton.icon(
                    onPressed: verifyingPayment ? null : onVerify,
                    icon: verifyingPayment
                        ? const SizedBox(
                            width: 18,
                            height: 18,
                            child: CircularProgressIndicator(strokeWidth: 2),
                          )
                        : const Icon(Icons.verified_outlined),
                    label: Text(
                      verifyingPayment
                          ? 'Vérification...'
                          : 'J’ai payé · vérifier',
                    ),
                  ),
                ),
            ],
          ],
        ),
      ),
    );
  }

  Widget _row(String label, String value, {bool bold = false}) => Row(
    mainAxisAlignment: MainAxisAlignment.spaceBetween,
    children: [
      Text(
        label,
        style: TextStyle(
          color: bold ? AppColors.textMain : AppColors.textMuted,
          fontWeight: bold ? FontWeight.bold : FontWeight.normal,
        ),
      ),
      const SizedBox(width: 8),
      Flexible(
        child: Text(
          value,
          textAlign: TextAlign.end,
          style: TextStyle(
            fontWeight: bold ? FontWeight.bold : FontWeight.w600,
          ),
        ),
      ),
    ],
  );
}

class _TerminalMessage extends StatelessWidget {
  final String status;
  const _TerminalMessage({required this.status});

  @override
  Widget build(BuildContext context) {
    final rejected = status == 'rejected';
    return Card(
      elevation: 0,
      color: AppColors.danger.withValues(alpha: 0.06),
      child: Padding(
        padding: const EdgeInsets.all(18),
        child: Row(
          children: [
            Icon(
              rejected ? Icons.cancel_outlined : Icons.info_outline,
              color: AppColors.danger,
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Text(
                rejected
                    ? 'Le restaurant n’a pas pu accepter cette commande.'
                    : 'Cette commande a été annulée.',
                style: const TextStyle(color: AppColors.danger),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _ErrorState extends StatelessWidget {
  final String message;
  final VoidCallback onRetry;
  final String actionLabel;

  const _ErrorState({
    required this.message,
    required this.onRetry,
    required this.actionLabel,
  });

  @override
  Widget build(BuildContext context) => Center(
    child: Padding(
      padding: const EdgeInsets.all(24),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          const Icon(Icons.wifi_off, size: 48, color: AppColors.textMuted),
          const SizedBox(height: 12),
          Text(message, textAlign: TextAlign.center),
          const SizedBox(height: 12),
          OutlinedButton.icon(
            onPressed: onRetry,
            icon: const Icon(Icons.refresh),
            label: Text(actionLabel),
          ),
        ],
      ),
    ),
  );
}
