import 'package:delivery_mobile/data/models/delivery.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test(
    'assigned delivery with legacy available status is treated as accepted',
    () {
      final delivery = Delivery.fromJson({
        '_id': 'order-id',
        'orderNumber': 'GF-1001',
        'status': 'ready',
        'driverStatus': 'available',
        'driver': 'driver-id',
        'total': 20,
        'deliveryFee': 5,
      });

      expect(delivery.driverStatus, 'accepted');
    },
  );

  test('unassigned offer keeps its available status', () {
    final delivery = Delivery.fromJson({
      '_id': 'order-id',
      'orderNumber': 'GF-1001',
      'status': 'ready',
      'driverStatus': 'available',
      'driver': null,
      'total': 20,
      'deliveryFee': 5,
    });

    expect(delivery.driverStatus, 'available');
  });

  test('legacy delivered assignment remains in completed deliveries', () {
    final delivery = Delivery.fromJson({
      '_id': 'order-id',
      'orderNumber': 'GF-1002',
      'status': 'delivered',
      'driverStatus': 'available',
      'driver': 'driver-id',
      'statusHistory': [
        {'status': 'delivered', 'changedAt': '2026-12-01T10:00:00.000Z'},
      ],
      'driverStatusHistory': [
        {'status': 'accepted'},
      ],
    });

    expect(delivery.driverStatus, 'delivered');
    expect(delivery.deliveredAt, DateTime.utc(2026, 12, 1, 10));
  });
}
