import 'dart:convert';
import 'package:http/http.dart' as http;
import '../models/api_exception.dart';
import '../models/driver_notification.dart';
import 'api_service.dart';
import '../../core/constants/api_constants.dart';

class DriverNotifications {
  final List<DriverNotification> items;
  final int unreadCount;

  const DriverNotifications({
    required this.items,
    required this.unreadCount,
  });
}

class DriverNotificationService {
  static Future<DriverNotifications> getNotifications() async {
    final response = await ApiService.get(ApiConstants.notifications);
    final data = _successData(response);
    final notifications = data['notifications'];
    if (notifications is! List) {
      throw const FormatException('La liste des notifications est invalide.');
    }
    return DriverNotifications(
      items: notifications
          .whereType<Map>()
          .map(
            (item) => DriverNotification.fromJson(
              Map<String, dynamic>.from(item),
            ),
          )
          .toList(),
      unreadCount: (data['unreadCount'] as num?)?.toInt() ?? 0,
    );
  }

  static Future<void> markAllRead() async {
    final response = await ApiService.patch(
      ApiConstants.notificationsReadAll,
      const {},
    );
    _successData(response);
  }

  static Future<void> markRead(String notificationId) async {
    final response = await ApiService.patch(
      '${ApiConstants.notifications}/$notificationId/read',
      const {},
    );
    _successData(response);
  }

  static Map<String, dynamic> _successData(http.Response response) {
    final body = jsonDecode(response.body);
    if (body is! Map) {
      throw ApiException(response.statusCode, 'Réponse serveur invalide.');
    }
    final payload = Map<String, dynamic>.from(body);
    if (response.statusCode < 200 ||
        response.statusCode >= 300 ||
        payload['success'] != true) {
      final error = payload['error'];
      final message = error is Map
          ? error['message']?.toString()
          : payload['message']?.toString();
      throw ApiException(
        response.statusCode,
        message ?? response.reasonPhrase ?? 'Erreur serveur.',
      );
    }
    final data = payload['data'];
    if (data is Map) return Map<String, dynamic>.from(data);
    return const {};
  }
}
