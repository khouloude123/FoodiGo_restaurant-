import 'dart:convert';

import 'package:http/http.dart' as http;

import '../models/api_exception.dart';
import '../models/delivery.dart';
import '../models/driver_mission_offer.dart';
import '../models/driver_profile.dart';
import 'api_service.dart';
import '../../core/constants/api_constants.dart';

class DeliveryService {
  static Future<List<Delivery>> getMyDeliveries({
    bool includeCompleted = true,
  }) async {
    final response = await ApiService.get(
      '${ApiConstants.deliveries}?includeCompleted=$includeCompleted',
    );
    final data = _successData(response);
    final deliveries = data['deliveries'];
    if (deliveries is! List) {
      throw const FormatException('La liste des livraisons est invalide.');
    }
    return deliveries
        .whereType<Map>()
        .map((json) => Delivery.fromJson(Map<String, dynamic>.from(json)))
        .toList();
  }

  static Future<Delivery> getDelivery(String deliveryId) async {
    final response = await ApiService.get(
      '${ApiConstants.deliveries}/$deliveryId',
    );
    final data = _successData(response);
    final order = data['order'];
    if (order is! Map) {
      throw const FormatException('La livraison est invalide.');
    }
    return Delivery.fromJson(Map<String, dynamic>.from(order));
  }

  static Future<List<Delivery>> getAvailableMissions() async {
    final response = await ApiService.get(
      '${ApiConstants.driverMissions}/available',
    );
    final data = _successData(response);
    final missions = data['missions'];
    if (missions is! List) {
      throw const FormatException('La liste des missions est invalide.');
    }
    return missions
        .whereType<Map>()
        .map((json) => Delivery.fromJson(Map<String, dynamic>.from(json)))
        .toList();
  }

  static Future<List<DriverMissionOffer>> getMissionHistory() async {
    final response = await ApiService.get(
      '${ApiConstants.driverMissions}/history',
    );
    final data = _successData(response);
    final history = data['history'];
    if (history is! List) {
      throw const FormatException('L’historique des missions est invalide.');
    }
    return history
        .whereType<Map>()
        .map(
          (json) =>
              DriverMissionOffer.fromJson(Map<String, dynamic>.from(json)),
        )
        .toList();
  }

  static Future<DriverProfile> getDriverProfile() async {
    final response = await ApiService.get(ApiConstants.driverMe);
    final data = _successData(response);
    final driver = data['driver'];
    if (driver is! Map) {
      throw const FormatException('Le profil livreur est invalide.');
    }
    return DriverProfile.fromJson(Map<String, dynamic>.from(driver));
  }

  static Future<Delivery> acceptMission(String missionId) async {
    final response = await ApiService.post(
      '${ApiConstants.driverMissions}/$missionId/accept',
      const {},
    );
    final data = _successData(response);
    final order = data['order'];
    if (order is! Map) {
      throw const FormatException('La mission acceptee est invalide.');
    }
    return Delivery.fromJson(Map<String, dynamic>.from(order));
  }

  static Future<void> rejectMission(String missionId) async {
    final response = await ApiService.post(
      '${ApiConstants.driverMissions}/$missionId/reject',
      const {},
    );
    _successData(response, requireData: false);
  }

  static Future<Map<String, dynamic>> setOnline(bool isOnline) async {
    final response = await ApiService.patch(ApiConstants.driverAvailability, {
      'isOnline': isOnline,
    });
    return _successData(response);
  }

  static Future<void> updateLocation(double latitude, double longitude) async {
    final response = await ApiService.patch(ApiConstants.driverLocation, {
      'lat': latitude,
      'lng': longitude,
    });
    _successData(response);
  }

  static Future<bool> updateStatus(String orderId, String action) async {
    final response = await ApiService.patch(
      '${ApiConstants.deliveries}/$orderId/$action',
      const {},
    );
    _successData(response);
    return true;
  }

  static Map<String, dynamic> _successData(
    http.Response response, {
    bool requireData = true,
  }) {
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
    if (!requireData && data == null) return const {};
    if (data is! Map) {
      throw ApiException(response.statusCode, 'Données serveur invalides.');
    }
    return Map<String, dynamic>.from(data);
  }
}
