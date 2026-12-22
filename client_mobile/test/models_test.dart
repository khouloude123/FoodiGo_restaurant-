import 'package:client_mobile/data/models/order.dart';
import 'package:client_mobile/data/models/user.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test(
    'User parses saved addresses and serializes them for profile updates',
    () {
      final user = User.fromJson({
        '_id': 'user-1',
        'firstName': 'Amira',
        'lastName': 'Ben Ali',
        'email': 'amira@example.com',
        'role': 'client',
        'addresses': [
          {
            '_id': 'address-1',
            'label': 'Maison',
            'street': '10 Rue de Tunis',
            'city': 'Sousse',
            'zip': '4000',
            'phone': '20123456',
          },
        ],
      });

      expect(user.addresses, hasLength(1));
      expect(user.addresses.single.label, 'Maison');
      expect(user.addresses.single.toJson(), {
        '_id': 'address-1',
        'label': 'Maison',
        'street': '10 Rue de Tunis',
        'city': 'Sousse',
        'zip': '4000',
        'phone': '20123456',
      });
    },
  );

  test('Order keeps payment method and server payment status', () {
    final order = Order.fromJson({
      '_id': 'order-1',
      'orderNumber': 'FG-100',
      'total': 24.5,
      'status': 'accepted',
      'createdAt': '2026-11-18T12:00:00.000Z',
      'restaurant': {'name': 'Chez Amira'},
      'paymentMethod': 'online',
      'paymentStatus': 'paid',
    });

    expect(order.paymentMethod, 'online');
    expect(order.paymentStatus, 'paid');
    expect(order.restaurantName, 'Chez Amira');
  });
}
