import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:provider/provider.dart';

import 'package:client_mobile/core/theme/app_theme.dart';
import 'package:client_mobile/logic/providers/auth_provider.dart';
import 'package:client_mobile/logic/providers/language_provider.dart';
import 'package:client_mobile/presentation/screens/login_screen.dart';
import 'package:client_mobile/presentation/screens/register_screen.dart';

void main() {
  testWidgets('App smoke test', (WidgetTester tester) async {
    await tester.pumpWidget(const MaterialApp(home: Scaffold()));

    expect(find.byType(Scaffold), findsOneWidget);
  });

  testWidgets('Login form validates empty credentials', (
    WidgetTester tester,
  ) async {
    await tester.pumpWidget(
      MultiProvider(
        providers: [
          ChangeNotifierProvider(create: (_) => AuthProvider()),
          ChangeNotifierProvider(create: (_) => LanguageProvider()),
        ],
        child: MaterialApp(
          theme: AppTheme.light,
          home: const LoginScreen(),
          routes: {'/register': (_) => const RegisterScreen()},
        ),
      ),
    );

    await tester.ensureVisible(find.text('Se connecter'));
    expect(find.text('Créer un compte'), findsOneWidget);
    expect(find.text('Mot de passe oublié ?'), findsNothing);
    expect(find.text('Continuer comme invité'), findsNothing);
    await tester.tap(find.text('Se connecter'));
    await tester.pumpAndSettle();

    expect(find.text('Saisis ton adresse e-mail.'), findsOneWidget);
  });

  testWidgets('Login opens the client account creation form', (
    WidgetTester tester,
  ) async {
    await tester.pumpWidget(
      MultiProvider(
        providers: [
          ChangeNotifierProvider(create: (_) => AuthProvider()),
          ChangeNotifierProvider(create: (_) => LanguageProvider()),
        ],
        child: MaterialApp(
          theme: AppTheme.light,
          home: const LoginScreen(),
          routes: {'/register': (_) => const RegisterScreen()},
        ),
      ),
    );

    await tester.ensureVisible(find.text('Créer un compte'));
    await tester.tap(find.text('Créer un compte'));
    await tester.pumpAndSettle();

    expect(find.text('Rejoins FoodiGo'), findsOneWidget);
    expect(find.text('Créer mon compte'), findsOneWidget);
  });
}
