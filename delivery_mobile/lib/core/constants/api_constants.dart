import 'package:flutter/foundation.dart';

class ApiConstants {
  static const String _configuredBaseUrl = String.fromEnvironment(
    'API_BASE_URL',
  );

  static String get baseUrl {
    if (_configuredBaseUrl.isNotEmpty) return _configuredBaseUrl;
    if (!kIsWeb && defaultTargetPlatform == TargetPlatform.android) {
      return 'http://10.0.2.2:5000/api/v1';
    }
    return 'http://localhost:5000/api/v1';
  }

  static const String login = '/auth/login';
  static const String me = '/auth/me';
  static const String deliveries = '/driver/deliveries';
  static const String driverMe = '/driver/me';
  static const String driverMissions = '/driver/missions';
  static const String driverAvailability = '/driver/availability';
  static const String driverLocation = '/driver/location';
  static const String notifications = '/notifications';
  static const String notificationsReadAll = '/notifications/read-all';
}
