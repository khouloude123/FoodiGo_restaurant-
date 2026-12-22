import 'package:flutter/material.dart';

import '../../data/models/order.dart';

class RestaurantCart {
  final String restaurantId;
  String restaurantName;
  double deliveryFee;
  final Map<String, CartItem> items = {};

  RestaurantCart({
    required this.restaurantId,
    required this.restaurantName,
    required this.deliveryFee,
  });

  double get subtotal =>
      items.values.fold(0, (sum, item) => sum + item.subtotal);
}

class CartProvider with ChangeNotifier {
  final Map<String, RestaurantCart> _restaurants = {};

  List<RestaurantCart> get restaurants =>
      List.unmodifiable(_restaurants.values);

  int get itemCount => _restaurants.values.fold(
    0,
    (sum, restaurant) =>
        sum +
        restaurant.items.values.fold(0, (count, item) => count + item.quantity),
  );

  double get subtotal => _restaurants.values.fold(
    0,
    (sum, restaurant) => sum + restaurant.subtotal,
  );

  double get deliveryFee => _restaurants.values.fold(
    0,
    (sum, restaurant) => sum + restaurant.deliveryFee,
  );

  double get total => subtotal + deliveryFee;

  void addItem(
    Product product,
    String restaurantId,
    String restaurantName,
    double deliveryFee,
  ) {
    final restaurant = _restaurants.putIfAbsent(
      restaurantId,
      () => RestaurantCart(
        restaurantId: restaurantId,
        restaurantName: restaurantName,
        deliveryFee: deliveryFee,
      ),
    );
    restaurant
      ..restaurantName = restaurantName
      ..deliveryFee = deliveryFee;

    final item = restaurant.items[product.id];
    if (item != null) {
      item.quantity++;
    } else {
      restaurant.items[product.id] = CartItem(product: product);
    }
    notifyListeners();
  }

  void removeItem(String restaurantId, String productId) {
    final restaurant = _restaurants[restaurantId];
    if (restaurant == null) return;
    restaurant.items.remove(productId);
    if (restaurant.items.isEmpty) _restaurants.remove(restaurantId);
    notifyListeners();
  }

  void decreaseQuantity(String restaurantId, String productId) {
    final item = _restaurants[restaurantId]?.items[productId];
    if (item == null) return;
    if (item.quantity > 1) {
      item.quantity--;
    } else {
      removeItem(restaurantId, productId);
      return;
    }
    notifyListeners();
  }

  void removeRestaurant(String restaurantId) {
    if (_restaurants.remove(restaurantId) != null) notifyListeners();
  }

  void clear() {
    if (_restaurants.isEmpty) return;
    _restaurants.clear();
    notifyListeners();
  }
}
