import 'delivery.dart';

class DriverMissionOffer {
  final String id;
  final String status;
  final DateTime? offeredAt;
  final Delivery? order;

  const DriverMissionOffer({
    required this.id,
    required this.status,
    this.offeredAt,
    this.order,
  });

  factory DriverMissionOffer.fromJson(Map<String, dynamic> json) {
    final order = json['order'];
    return DriverMissionOffer(
      id: json['_id']?.toString() ?? '',
      status: json['status']?.toString() ?? '',
      offeredAt: DateTime.tryParse('${json['offeredAt'] ?? ''}'),
      order: order is Map
          ? Delivery.fromJson(Map<String, dynamic>.from(order))
          : null,
    );
  }
}
