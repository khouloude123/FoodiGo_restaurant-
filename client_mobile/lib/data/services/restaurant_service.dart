import 'dart:convert';
import '../models/restaurant.dart';
import '../models/order.dart';
import 'api_service.dart';
import '../../core/constants/api_constants.dart';

class RestaurantService {
  static Future<List<Restaurant>> getRestaurants() async {
    final res = await ApiService.get(ApiConstants.restaurants);
    if (res.statusCode == 200) {
      final data = jsonDecode(res.body);
      final List list = data['data']['restaurants'] ?? [];
      return list.map((json) => Restaurant.fromJson(json)).toList();
    }
    throw Exception(ApiService.errorMessage(res));
  }

  static Future<Map<String, dynamic>?> getMenu(String restaurantId) async {
    final res = await ApiService.get('${ApiConstants.restaurants}/$restaurantId/menu');
    if (res.statusCode == 200) {
      return jsonDecode(res.body)['data'];
    }
    throw Exception(ApiService.errorMessage(res));
  }
}

class OrderService {
  static Future<List<Order>> getMyOrders() async {
    final res = await ApiService.get(ApiConstants.orders);
    if (res.statusCode == 200) {
      final data = jsonDecode(res.body);
      final List list = data['data']['orders'] ?? [];
      return list.map((json) => Order.fromJson(json)).toList();
    }
    throw Exception(ApiService.errorMessage(res));
  }

  static Future<Map<String, dynamic>?> createOrder({
    required String restaurantId,
    required List<Map<String, dynamic>> items,
    required Map<String, String> deliveryAddress,
    String paymentMethod = 'cash_on_delivery',
  }) async {
    final res = await ApiService.post(ApiConstants.orders, {
      'restaurant': restaurantId,
      'items': items,
      'deliveryAddress': deliveryAddress,
      'paymentMethod': paymentMethod,
    });
    if (res.statusCode == 201) {
      return jsonDecode(res.body)['data']['order'];
    }
    throw Exception(ApiService.errorMessage(res));
  }

  static Future<Order> getOrder(String orderId) async {
    final res = await ApiService.get('${ApiConstants.orders}/$orderId');
    if (res.statusCode != 200) throw Exception(ApiService.errorMessage(res));
    final data = jsonDecode(res.body)['data']['order'];
    return Order.fromJson(data);
  }

  static Future<Map<String, dynamic>> createPaymeeCheckout(String orderId) async {
    final res = await ApiService.post('/payments/orders/$orderId/paymee', {});
    if (res.statusCode != 200 && res.statusCode != 201) {
      throw Exception(ApiService.errorMessage(res));
    }
    return jsonDecode(res.body)['data'];
  }

  static Future<String> verifyPayment(String paymentId) async {
    final res = await ApiService.get('/payments/$paymentId/verify');
    if (res.statusCode != 200 && res.statusCode != 202) {
      throw Exception(ApiService.errorMessage(res));
    }
    return jsonDecode(res.body)['data']['status']?.toString() ?? 'pending';
  }
}
