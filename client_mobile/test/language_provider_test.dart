import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:provider/provider.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'package:client_mobile/logic/providers/auth_provider.dart';
import 'package:client_mobile/logic/providers/language_provider.dart';
import 'package:client_mobile/presentation/screens/profile_tab.dart';

void main() {
  test('language selection is persisted and restored', () async {
    SharedPreferences.setMockInitialValues({});
    final provider = LanguageProvider();

    await provider.load();
    expect(provider.locale.languageCode, 'fr');

    await provider.setLanguage('ar');
    final restored = LanguageProvider();
    await restored.load();

    expect(restored.locale.languageCode, 'ar');
  });

  testWidgets('profile language picker changes visible app text', (
    tester,
  ) async {
    SharedPreferences.setMockInitialValues({});
    await tester.pumpWidget(
      MultiProvider(
        providers: [
          ChangeNotifierProvider(create: (_) => AuthProvider()),
          ChangeNotifierProvider(create: (_) => LanguageProvider()),
        ],
        child: const MaterialApp(home: ProfileTab()),
      ),
    );

    await tester.tap(find.text('Langue'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('English'));
    await tester.pumpAndSettle();

    expect(find.text('My orders'), findsOneWidget);
    expect(find.text('Addresses'), findsOneWidget);
  });
}
