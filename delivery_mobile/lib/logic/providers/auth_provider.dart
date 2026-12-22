import 'dart:convert';
import 'package:flutter/material.dart';
import '../../data/models/user.dart';
import '../../data/services/api_service.dart';
import '../../core/constants/api_constants.dart';

class AuthProvider with ChangeNotifier {
  User? _user;
  bool _loading = false;
  String? _error;

  User? get user => _user;
  bool get loading => _loading;
  String? get error => _error;
  bool get isAuthenticated => _user != null;

  Future<bool> login(String email, String password) async {
    _loading = true;
    _error = null;
    notifyListeners();
    try {
      final res = await ApiService.post(ApiConstants.login, {'email': email, 'password': password});
      final data = jsonDecode(res.body);
      if (res.statusCode == 200 && data['success'] == true) {
        final userData = data['data']['user'];
        if (userData['role'] != 'delivery_driver') {
          _error = 'Acces reserve aux livreurs';
          _loading = false;
          notifyListeners();
          return false;
        }
        _user = User.fromJson(userData);
        await ApiService.saveToken(data['data']['token']);
        _loading = false;
        notifyListeners();
        return true;
      } else {
        _error = data['error']?['message'] ?? 'Erreur de connexion';
        _loading = false;
        notifyListeners();
        return false;
      }
    } catch (e) {
      _error = 'Impossible de contacter le serveur';
      _loading = false;
      notifyListeners();
      return false;
    }
  }

  Future<void> logout() async {
    _user = null;
    await ApiService.clearToken();
    notifyListeners();
  }

  Future<void> tryAutoLogin() async {
    final token = await ApiService.getToken();
    if (token == null) return;
    try {
      final res = await ApiService.get(ApiConstants.me);
      if (res.statusCode == 200) {
        final data = jsonDecode(res.body);
        _user = User.fromJson(data['data']['user']);
        notifyListeners();
      }
    } catch (_) {}
  }
}
