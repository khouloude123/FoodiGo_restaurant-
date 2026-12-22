import 'package:flutter/material.dart';

class AppColors {
  static const Color bgBody = Color(0xFFFDFCFB);
  static const Color surface = Color(0xFFFFFFFF);
  static const Color primary = Color(0xFFE74C3C); // Rouge/Orange vif
  static const Color primaryDark = Color(0xFFC0392B);
  static const Color primaryLight = Color(0xFFFADBD8);
  static const Color textMain = Color(0xFF1A1A1A);
  static const Color textMuted = Color(0xFF7F8C8D);
  static const Color border = Color(0xFFECF0F1);
  static const Color success = Color(0xFF2ECC71);
  static const Color danger = Color(0xFFE74C3C);
  static const Color gold = Color(0xFFF39C12);
  static const Color star = Color(0xFFF39C12);
  static const Color cardBg = Color(0xFFF9F6F0);
}

class AppTheme {
  static ThemeData get light => ThemeData(
    scaffoldBackgroundColor: AppColors.bgBody,
    primaryColor: AppColors.primary,
    colorScheme: ColorScheme.fromSeed(seedColor: AppColors.primary, primary: AppColors.primary, surface: AppColors.surface),
    appBarTheme: const AppBarTheme(
      backgroundColor: AppColors.bgBody,
      elevation: 0,
      iconTheme: IconThemeData(color: AppColors.textMain),
      titleTextStyle: TextStyle(color: AppColors.textMain, fontSize: 20, fontWeight: FontWeight.bold),
    ),
    elevatedButtonTheme: ElevatedButtonThemeData(
      style: ElevatedButton.styleFrom(
        backgroundColor: AppColors.primary,
        foregroundColor: Colors.white,
        padding: const EdgeInsets.symmetric(vertical: 16),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
        textStyle: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
      ),
    ),
    inputDecorationTheme: InputDecorationTheme(
      filled: true,
      fillColor: AppColors.surface,
      border: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: const BorderSide(color: AppColors.border)),
      enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: const BorderSide(color: AppColors.border)),
      focusedBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: const BorderSide(color: AppColors.primary, width: 2)),
      contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 16),
    ),
    bottomNavigationBarTheme: const BottomNavigationBarThemeData(
      backgroundColor: AppColors.surface,
      selectedItemColor: AppColors.primary,
      unselectedItemColor: AppColors.textMuted,
      type: BottomNavigationBarType.fixed,
      elevation: 0,
    ),
  );
}
