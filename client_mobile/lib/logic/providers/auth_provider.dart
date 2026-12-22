import 'dart:convert';

import 'package:flutter/material.dart';

import '../../data/models/user.dart';
import '../../data/services/api_service.dart';
import '../../core/constants/api_constants.dart';

class AuthProvider with ChangeNotifier {
  User? _user;
  bool _loading = false;
  String? _error;
  String? _errorCode;

  User? get user => _user;
  bool get loading => _loading;
  String? get error => _error;
  String? get errorCode => _errorCode;
  bool get isAuthenticated => _user != null;

  Future<bool> login(String email, String password) async {
    _loading = true;
    _error = null;
    _errorCode = null;
    notifyListeners();
    try {
      final res = await ApiService.post(ApiConstants.login, {
        'email': email,
        'password': password,
      });
      final data = jsonDecode(res.body);
      if (res.statusCode == 200 && data['success'] == true) {
        final userData = data['data']['user'];
        if (userData['role'] != 'client') {
          _error = 'Acces reserve aux clients';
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
        _errorCode = data['error']?['code']?.toString();
        _loading = false;
        notifyListeners();
        return false;
      }
    } catch (e) {
      _error = 'Impossible de contacter le serveur';
      _errorCode = null;
      _loading = false;
      notifyListeners();
      return false;
    }
  }

  Future<bool> register({
    required String firstName,
    required String lastName,
    required String email,
    required String password,
    String? phone,
  }) async {
    _loading = true;
    _error = null;
    _errorCode = null;
    notifyListeners();
    try {
      final res = await ApiService.post(ApiConstants.register, {
        'firstName': firstName,
        'lastName': lastName,
        'email': email,
        'password': password,
        if (phone != null && phone.isNotEmpty) 'phone': phone,
      });
      final data = jsonDecode(res.body);
      if ((res.statusCode == 200 || res.statusCode == 201) &&
          data['success'] == true) {
        _loading = false;
        notifyListeners();
        return true;
      }

      _error = ApiService.errorMessage(res);
      _errorCode = data['error']?['code']?.toString();
      _loading = false;
      notifyListeners();
      return false;
    } catch (_) {
      _error = 'Impossible de contacter le serveur';
      _errorCode = null;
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

  Future<bool> updateProfile({
    required String firstName,
    required String lastName,
    required String phone,
    required List<Map<String, dynamic>> addresses,
  }) async {
    try {
      final res = await ApiService.put(ApiConstants.me, {
        'firstName': firstName,
        'lastName': lastName,
        'phone': phone,
        'addresses': addresses,
      });
      if (res.statusCode != 200) {
        final data = jsonDecode(res.body);
        _error =
            data['error']?['message'] ??
            'Impossible de mettre à jour le profil';
        notifyListeners();
        return false;
      }

      final data = jsonDecode(res.body);
      _user = User.fromJson(data['data']['user']);
      _error = null;
      notifyListeners();
      return true;
    } catch (_) {
      _error = 'Impossible de contacter le serveur';
      notifyListeners();
      return false;
    }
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
