import 'package:flutter/material.dart' hide Text;
import 'package:provider/provider.dart';

import '../../core/l10n/app_translations.dart';
import '../../core/l10n/translated_text.dart';
import '../../core/constants/api_constants.dart';
import '../../core/theme/app_theme.dart';
import '../../data/models/order.dart';
import '../../logic/providers/cart_provider.dart';
import '../../logic/providers/language_provider.dart';
import '../../data/services/restaurant_service.dart';
import 'orders_screen.dart';

class CartScreen extends StatefulWidget {
  const CartScreen({super.key});

  @override
  State<CartScreen> createState() => _CartScreenState();
}

class _CartScreenState extends State<CartScreen> {
  bool _placing = false;
  String? _checkoutMessage;
  final _streetCtrl = TextEditingController(text: 'Le Kram');
  final _cityCtrl = TextEditingController(text: 'Tunis');

  @override
  void dispose() {
    _streetCtrl.dispose();
    _cityCtrl.dispose();
    super.dispose();
  }

  Future<void> _placeOrders() async {
    final cart = context.read<CartProvider>();
    final restaurants = cart.restaurants;
    if (restaurants.isEmpty) return;

    setState(() {
      _placing = true;
      _checkoutMessage = null;
    });

    final completed = <String>[];
    final failed = <String>[];
    for (final restaurant in restaurants) {
      try {
        await OrderService.createOrder(
          restaurantId: restaurant.restaurantId,
          items: restaurant.items.values
              .map(
                (item) => {
                  'product': item.product.id,
                  'quantity': item.quantity,
                },
              )
              .toList(),
          deliveryAddress: {
            'street': _streetCtrl.text.trim(),
            'city': _cityCtrl.text.trim(),
          },
        );
        cart.removeRestaurant(restaurant.restaurantId);
        completed.add(restaurant.restaurantName);
      } catch (error) {
        failed.add('${restaurant.restaurantName}: $error');
      }
    }

    if (!mounted) return;
    setState(() => _placing = false);
    if (failed.isEmpty) {
      Navigator.pushReplacement(
        context,
        MaterialPageRoute(builder: (_) => const OrdersScreen()),
      );
      return;
    }

    setState(() {
      _checkoutMessage = [
        if (completed.isNotEmpty)
          '${context.tr('Commande envoyée pour :')} ${completed.join(', ')}.',
        '${context.tr('Échec :')} ${failed.join(' · ')}',
        context.tr(
          'Les articles des commandes échouées sont restés dans le panier.',
        ),
      ].join('\n');
    });
  }

  @override
  Widget build(BuildContext context) {
    context.watch<LanguageProvider>();
    final cart = context.watch<CartProvider>();
    final restaurants = cart.restaurants;

    return Scaffold(
      appBar: AppBar(
        leading: IconButton(
          icon: const Icon(Icons.arrow_back),
          onPressed: () => Navigator.pop(context),
        ),
        title: const Text('Mon panier'),
      ),
      body: restaurants.isEmpty
          ? const Center(
              child: Text(
                'Votre panier est vide',
                style: TextStyle(color: AppColors.textMuted),
              ),
            )
          : Column(
              children: [
                Expanded(
                  child: ListView.builder(
                    padding: const EdgeInsets.all(16),
                    itemCount: restaurants.length,
                    itemBuilder: (context, index) {
                      final restaurant = restaurants[index];
                      return Container(
                        margin: const EdgeInsets.only(bottom: 14),
                        padding: const EdgeInsets.all(14),
                        decoration: BoxDecoration(
                          color: AppColors.surface,
                          borderRadius: BorderRadius.circular(16),
                        ),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              children: [
                                const Icon(
                                  Icons.restaurant,
                                  color: AppColors.primary,
                                ),
                                const SizedBox(width: 8),
                                Expanded(
                                  child: Text(
                                    restaurant.restaurantName,
                                    style: const TextStyle(
                                      fontSize: 16,
                                      fontWeight: FontWeight.bold,
                                    ),
                                  ),
                                ),
                                Text(
                                  'Livraison ${restaurant.deliveryFee.toStringAsFixed(2)} TND',
                                  style: const TextStyle(
                                    color: AppColors.textMuted,
                                    fontSize: 11,
                                  ),
                                ),
                              ],
                            ),
                            const Divider(height: 20),
                            for (final item in restaurant.items.values)
                              _cartItemRow(cart, restaurant, item),
                          ],
                        ),
                      );
                    },
                  ),
                ),
                Container(
                  padding: const EdgeInsets.all(20),
                  decoration: const BoxDecoration(
                    color: AppColors.surface,
                    borderRadius: BorderRadius.vertical(
                      top: Radius.circular(24),
                    ),
                  ),
                  child: Column(
                    children: [
                      TextField(
                        controller: _streetCtrl,
                        decoration: InputDecoration(
                          labelText: context.tr('Adresse de livraison'),
                          suffixIcon: Icon(
                            Icons.edit,
                            color: AppColors.primary,
                          ),
                        ),
                      ),
                      const SizedBox(height: 8),
                      TextField(
                        controller: _cityCtrl,
                        decoration: InputDecoration(
                          labelText: context.tr('Ville'),
                        ),
                      ),
                      const SizedBox(height: 12),
                      if (_checkoutMessage != null) ...[
                        Container(
                          width: double.infinity,
                          padding: const EdgeInsets.all(10),
                          decoration: BoxDecoration(
                            color: AppColors.danger.withValues(alpha: 0.08),
                            borderRadius: BorderRadius.circular(10),
                          ),
                          child: Text(
                            _checkoutMessage!,
                            style: const TextStyle(
                              color: AppColors.danger,
                              fontSize: 12,
                            ),
                          ),
                        ),
                        const SizedBox(height: 12),
                      ],
                      const Row(
                        children: [
                          Expanded(
                            child: Text(
                              'Paiement à la livraison',
                              style: TextStyle(fontWeight: FontWeight.bold),
                            ),
                          ),
                          Icon(
                            Icons.radio_button_checked,
                            color: AppColors.primary,
                          ),
                        ],
                      ),
                      const SizedBox(height: 12),
                      _totalRow('Sous-total', cart.subtotal),
                      const SizedBox(height: 5),
                      _totalRow('Livraisons', cart.deliveryFee),
                      const Divider(height: 20),
                      _totalRow('Total', cart.total, emphasized: true),
                      const SizedBox(height: 6),
                      const Text(
                        'Une commande séparée sera envoyée à chaque restaurant.',
                        textAlign: TextAlign.center,
                        style: TextStyle(
                          color: AppColors.textMuted,
                          fontSize: 11,
                        ),
                      ),
                      const SizedBox(height: 14),
                      SizedBox(
                        width: double.infinity,
                        child: ElevatedButton(
                          onPressed: _placing ? null : _placeOrders,
                          child: _placing
                              ? const CircularProgressIndicator(
                                  color: Colors.white,
                                )
                              : Text(
                                  'Confirmer ${restaurants.length > 1 ? 'les commandes' : 'la commande'}',
                                ),
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
    );
  }

  Widget _cartItemRow(
    CartProvider cart,
    RestaurantCart restaurant,
    CartItem item,
  ) {
    final imageUrl = ApiConstants.imageUrl(item.product.image);
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: Row(
        children: [
          Container(
            width: 52,
            height: 52,
            decoration: BoxDecoration(
              color: AppColors.cardBg,
              borderRadius: BorderRadius.circular(10),
            ),
            child: imageUrl == null
                ? const Icon(Icons.fastfood, color: AppColors.textMuted)
                : ClipRRect(
                    borderRadius: BorderRadius.circular(10),
                    child: Image.network(
                      imageUrl,
                      fit: BoxFit.cover,
                      errorBuilder: (context, error, stackTrace) => const Icon(
                        Icons.fastfood,
                        color: AppColors.textMuted,
                      ),
                    ),
                  ),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  item.product.name,
                  style: const TextStyle(fontWeight: FontWeight.bold),
                ),
                Text(
                  '${item.product.price.toStringAsFixed(2)} TND',
                  style: const TextStyle(
                    color: AppColors.textMuted,
                    fontSize: 12,
                  ),
                ),
              ],
            ),
          ),
          IconButton(
            tooltip: 'Retirer un article',
            visualDensity: VisualDensity.compact,
            onPressed: () =>
                cart.decreaseQuantity(restaurant.restaurantId, item.product.id),
            icon: const Icon(Icons.remove_circle_outline, size: 20),
          ),
          Text('${item.quantity}'),
          IconButton(
            tooltip: 'Ajouter un article',
            visualDensity: VisualDensity.compact,
            onPressed: () => cart.addItem(
              item.product,
              restaurant.restaurantId,
              restaurant.restaurantName,
              restaurant.deliveryFee,
            ),
            icon: const Icon(Icons.add_circle_outline, size: 20),
          ),
          Text(
            '${item.subtotal.toStringAsFixed(2)} TND',
            style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 12),
          ),
        ],
      ),
    );
  }

  Widget _totalRow(String label, double amount, {bool emphasized = false}) {
    final style = TextStyle(
      fontSize: emphasized ? 18 : 13,
      fontWeight: emphasized ? FontWeight.bold : FontWeight.w500,
      color: emphasized ? AppColors.primary : AppColors.textMain,
    );
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Text(label, style: style),
        Text('${amount.toStringAsFixed(2)} TND', style: style),
      ],
    );
  }
}
