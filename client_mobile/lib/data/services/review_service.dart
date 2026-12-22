import 'dart:convert';
import 'api_service.dart';

class ReviewService {
  static Future<bool> submitReview(String orderId, int rating, String comment) async {
    final res = await ApiService.post('/client/reviews', {
      'orderId': orderId,
      'rating': rating,
      'comment': comment,
    });
    return res.statusCode == 201;
  }
}
