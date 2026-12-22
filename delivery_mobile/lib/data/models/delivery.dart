class DeliveryStatusEvent {
  final String status;
  final DateTime? changedAt;
  final String? note;

  const DeliveryStatusEvent({required this.status, this.changedAt, this.note});

  factory DeliveryStatusEvent.fromJson(Map<String, dynamic> json) {
    return DeliveryStatusEvent(
      status: json['status']?.toString() ?? '',
      changedAt: DateTime.tryParse('${json['changedAt'] ?? ''}'),
      note: json['note']?.toString(),
    );
  }
}

class Delivery {
  final String id;
  final String orderNumber;
  final String status;
  final String driverStatus;
  final double total;
  final double deliveryFee;
  final String? restaurantName;
  final String? restaurantAddress;
  final String? clientName;
  final String? clientPhone;
  final String? deliveryStreet;
  final String? deliveryCity;
  final DateTime? createdAt;
  final String paymentStatus;
  final List<DeliveryStatusEvent> statusHistory;

  const Delivery({
    required this.id,
    required this.orderNumber,
    required this.status,
    required this.driverStatus,
    required this.total,
    required this.deliveryFee,
    required this.paymentStatus,
    this.restaurantName,
    this.restaurantAddress,
    this.clientName,
    this.clientPhone,
    this.deliveryStreet,
    this.deliveryCity,
    this.createdAt,
    this.statusHistory = const [],
  });

  DateTime? get deliveredAt {
    for (final event in statusHistory.reversed) {
      if (event.status == 'delivered') return event.changedAt;
    }
    return null;
  }

  factory Delivery.fromJson(Map<String, dynamic> json) {
    final restaurant = _asMap(json['restaurant']);
    final restaurantAddress = _asMap(restaurant['address']);
    final client = _asMap(json['client']);
    final deliveryAddress = _asMap(json['deliveryAddress']);
    final driverHistory = json['driverStatusHistory'];
    final orderHistory = json['statusHistory'];
    bool containsDeliveredEvent(dynamic events) {
      return events is List &&
          events.any((event) => event is Map && event['status'] == 'delivered');
    }

    final rawHistory =
        driverHistory is List &&
            driverHistory.isNotEmpty &&
            (containsDeliveredEvent(driverHistory) ||
                !containsDeliveredEvent(orderHistory))
        ? driverHistory
        : orderHistory;
    final history = rawHistory is List
        ? rawHistory
              .whereType<Map>()
              .map(
                (event) => DeliveryStatusEvent.fromJson(
                  Map<String, dynamic>.from(event),
                ),
              )
              .toList()
        : <DeliveryStatusEvent>[];
    final status = json['status']?.toString() ?? '';
    final storedDriverStatus = json['driverStatus']?.toString();
    final isAssignedToDriver = json['driver'] != null;
    final hasLegacyAssignedStatus =
        storedDriverStatus == 'available' && isAssignedToDriver;
    final isWaitingForPickup =
        status == 'assigned_to_delivery' ||
        (isAssignedToDriver &&
            const {'accepted', 'preparing', 'ready'}.contains(status));
    final driverStatus = storedDriverStatus == null || hasLegacyAssignedStatus
        ? (isWaitingForPickup ? 'accepted' : status)
        : storedDriverStatus;

    return Delivery(
      id: json['_id']?.toString() ?? '',
      orderNumber: json['orderNumber']?.toString() ?? '',
      status: status,
      driverStatus: driverStatus,
      total: (json['total'] as num?)?.toDouble() ?? 0,
      deliveryFee: (json['deliveryFee'] as num?)?.toDouble() ?? 0,
      paymentStatus: json['paymentStatus']?.toString() ?? 'pending',
      restaurantName: restaurant['name']?.toString(),
      restaurantAddress: [
        restaurantAddress['street'],
        restaurantAddress['city'],
      ].whereType<String>().where((part) => part.isNotEmpty).join(', '),
      clientName: '${client['firstName'] ?? ''} ${client['lastName'] ?? ''}'
          .trim(),
      clientPhone: client['phone']?.toString(),
      deliveryStreet: deliveryAddress['street']?.toString(),
      deliveryCity: deliveryAddress['city']?.toString(),
      createdAt: DateTime.tryParse('${json['createdAt'] ?? ''}'),
      statusHistory: history,
    );
  }

  static Map<String, dynamic> _asMap(dynamic value) {
    if (value is Map) return Map<String, dynamic>.from(value);
    return const <String, dynamic>{};
  }
}
