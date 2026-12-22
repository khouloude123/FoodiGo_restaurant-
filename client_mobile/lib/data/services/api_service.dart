import 'dart:convert';

import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';

import '../../core/constants/api_constants.dart';

class ApiService {
  static const String _tokenKey = 'foodigo_client_token';

  static Future<String?> getToken() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getString(_tokenKey);
  }

  static Future<void> saveToken(String token) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_tokenKey, token);
  }

  static Future<void> clearToken() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove(_tokenKey);
  }

  static Future<Map<String, String>> _headers() async {
    final headers = {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    };
    final token = await getToken();
    if (token != null) headers['Authorization'] = 'Bearer $token';
    return headers;
  }

  static Future<http.Response> get(String endpoint) async {
    return http.get(
      Uri.parse('${ApiConstants.baseUrl}$endpoint'),
      headers: await _headers(),
    );
  }

  static Future<http.Response> post(
    String endpoint,
    Map<String, dynamic> body,
  ) async {
    return http.post(
      Uri.parse('${ApiConstants.baseUrl}$endpoint'),
      headers: await _headers(),
      body: jsonEncode(body),
    );
  }

  static Future<http.Response> put(
    String endpoint,
    Map<String, dynamic> body,
  ) async {
    return http.put(
      Uri.parse('${ApiConstants.baseUrl}$endpoint'),
      headers: await _headers(),
      body: jsonEncode(body),
    );
  }

  static Future<http.Response> patch(
    String endpoint,
    Map<String, dynamic> body,
  ) async {
    return http.patch(
      Uri.parse('${ApiConstants.baseUrl}$endpoint'),
      headers: await _headers(),
      body: jsonEncode(body),
    );
  }

  static Future<http.Response> delete(String endpoint) async {
    return http.delete(
      Uri.parse('${ApiConstants.baseUrl}$endpoint'),
      headers: await _headers(),
    );
  }

  static String errorMessage(http.Response response) {
    try {
      final body = jsonDecode(response.body);
      return body['error']?['message'] ??
          body['message'] ??
          'Erreur ${response.statusCode}';
    } on FormatException {
      return 'Erreur ${response.statusCode}';
    }
  }
}
