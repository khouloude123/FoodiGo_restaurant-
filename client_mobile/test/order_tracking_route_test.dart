import 'package:client_mobile/presentation/screens/order_tracking_screen.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:provider/provider.dart';
import 'package:client_mobile/logic/providers/language_provider.dart';

void main() {
  testWidgets('missing order ID guides the client back to their orders', (
    tester,
  ) async {
    await tester.pumpWidget(
      ChangeNotifierProvider(
        create: (_) => LanguageProvider(),
        child: MaterialApp(
          routes: {'/orders': (_) => const Scaffold(body: Text('Orders list'))},
          home: const OrderTrackingScreen(orderId: null),
        ),
      ),
    );

    expect(
      find.text(
        'Identifiant de commande manquant. Ouvre le suivi depuis Mes commandes.',
      ),
      findsOneWidget,
    );
    await tester.tap(find.text('Mes commandes'));
    await tester.pumpAndSettle();

    expect(find.text('Orders list'), findsOneWidget);
  });
}
