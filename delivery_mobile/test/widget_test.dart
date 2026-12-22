import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:provider/provider.dart';
import 'package:delivery_mobile/core/theme/app_theme.dart';
import 'package:delivery_mobile/data/models/delivery.dart';
import 'package:delivery_mobile/logic/providers/auth_provider.dart';
import 'package:delivery_mobile/presentation/screens/login_screen.dart';

void main() {
  testWidgets('GoFast login validates credentials and toggles password', (
    tester,
  ) async {
    await tester.pumpWidget(
      ChangeNotifierProvider(
        create: (_) => AuthProvider(),
        child: MaterialApp(theme: AppTheme.light, home: const LoginScreen()),
      ),
    );

    expect(find.text('GoFast'), findsOneWidget);
    expect(find.text('Connectez-vous à votre compte'), findsOneWidget);
    expect(find.text('Espace livreur'), findsOneWidget);
    expect(find.byKey(const ValueKey('login-email')), findsOneWidget);
    expect(find.byKey(const ValueKey('login-password')), findsOneWidget);

    TextField passwordField() => tester.widget<TextField>(
      find.descendant(
        of: find.byKey(const ValueKey('login-password')),
        matching: find.byType(TextField),
      ),
    );

    expect(passwordField().obscureText, isTrue);
    await tester.tap(find.byKey(const ValueKey('toggle-password')));
    await tester.pump();
    expect(passwordField().obscureText, isFalse);

    await tester.ensureVisible(find.text('Se connecter'));
    await tester.tap(find.text('Se connecter'));
    await tester.pump();
    expect(find.text('Saisissez votre adresse e-mail'), findsOneWidget);
  });

  test('delivery parses fee and delivered status timestamp', () {
    final delivery = Delivery.fromJson({
      '_id': 'order-1',
      'orderNumber': 'GF-1001',
      'status': 'delivered',
      'driverStatus': 'delivered',
      'total': 24.5,
      'deliveryFee': 7.5,
      'statusHistory': [
        {'status': 'delivered', 'changedAt': '2026-11-24T11:00:00.000Z'},
      ],
    });

    expect(delivery.deliveryFee, 7.5);
    expect(delivery.driverStatus, 'delivered');
    expect(delivery.deliveredAt, DateTime.utc(2026, 11, 24, 11));
  });

  test('delivery assignment is independent from restaurant order status', () {
    final delivery = Delivery.fromJson({
      '_id': 'order-2',
      'orderNumber': 'GF-1002',
      'status': 'pending',
      'driverStatus': 'accepted',
      'total': 24.5,
      'deliveryFee': 7.5,
    });

    expect(delivery.status, 'pending');
    expect(delivery.driverStatus, 'accepted');
  });
}
