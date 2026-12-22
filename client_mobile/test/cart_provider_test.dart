import 'package:client_mobile/data/models/order.dart';
import 'package:client_mobile/logic/providers/cart_provider.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  Product product(String id, double price) => Product(
    id: id,
    name: 'Plat $id',
    price: price,
    image: null,
    categoryName: 'Plats',
  );

  test(
    'cart keeps products grouped by restaurant and sums each delivery fee',
    () {
      final cart = CartProvider()
        ..addItem(product('a', 10), 'restaurant-a', 'Restaurant A', 4)
        ..addItem(product('b', 15), 'restaurant-b', 'Restaurant B', 6);

      expect(cart.restaurants, hasLength(2));
      expect(cart.itemCount, 2);
      expect(cart.subtotal, 25);
      expect(cart.deliveryFee, 10);
      expect(cart.total, 35);
    },
  );

  test('removing a restaurant leaves the other restaurant cart untouched', () {
    final cart = CartProvider()
      ..addItem(product('a', 10), 'restaurant-a', 'Restaurant A', 4)
      ..addItem(product('b', 15), 'restaurant-b', 'Restaurant B', 6);

    cart.removeRestaurant('restaurant-a');

    expect(cart.restaurants, hasLength(1));
    expect(cart.restaurants.single.restaurantId, 'restaurant-b');
    expect(cart.itemCount, 1);
    expect(cart.total, 21);
  });
}
