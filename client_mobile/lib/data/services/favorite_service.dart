import 'dart:convert';
import '../models/restaurant.dart';
import 'api_service.dart';
import '../../core/constants/api_constants.dart';

class FavoriteService {
  static Future<List<Restaurant>> getFavorites() async {
    final res = await ApiService.get(ApiConstants.favorites);
    if (res.statusCode == 200) {
      final data = jsonDecode(res.body);
      final List<dynamic> list = data['data']['favorites'] ?? [];
      return list
          .whereType<Map<String, dynamic>>()
          .where((favorite) => favorite['restaurant'] is Map<String, dynamic>)
          .map(
            (favorite) =>
                Restaurant.fromJson(favorite['restaurant'] as Map<String, dynamic>),
          )
          .toList();
    }
    throw Exception(ApiService.errorMessage(res));
  }

  static Future<bool> addFavorite(String restaurantId) async {
    final res = await ApiService.post('${ApiConstants.favorites}/$restaurantId', {});
    if (res.statusCode == 200 || res.statusCode == 201) return true;
    throw Exception(ApiService.errorMessage(res));
  }

  static Future<bool> removeFavorite(String restaurantId) async {
    final res = await ApiService.delete(
      '${ApiConstants.favorites}/$restaurantId',
    );
    if (res.statusCode == 200) return true;
    throw Exception(ApiService.errorMessage(res));
  }
}
