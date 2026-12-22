import 'dart:convert';

import 'api_service.dart';

class NotificationService {
  static Future<List<Map<String, dynamic>>> getNotifications() async {
    final response = await ApiService.get('/notifications');
    if (response.statusCode != 200) {
      throw Exception(ApiService.errorMessage(response));
    }
    final data = jsonDecode(response.body)['data'];
    return (data['notifications'] as List<dynamic>? ?? [])
        .whereType<Map<String, dynamic>>()
        .toList();
  }

  static Future<void> markAsRead(String id) async {
    final response = await ApiService.patch('/notifications/$id/read', {});
    if (response.statusCode != 200) {
      throw Exception(ApiService.errorMessage(response));
    }
  }

  static Future<void> markAllAsRead() async {
    final response = await ApiService.patch('/notifications/read-all', {});
    if (response.statusCode != 200) {
      throw Exception(ApiService.errorMessage(response));
    }
  }
}
