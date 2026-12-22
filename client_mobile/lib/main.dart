import 'package:flutter/material.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:provider/provider.dart';

import 'core/theme/app_theme.dart';
import 'logic/providers/auth_provider.dart';
import 'logic/providers/cart_provider.dart';
import 'logic/providers/language_provider.dart';
import 'presentation/screens/login_screen.dart';
import 'presentation/screens/register_screen.dart';
import 'presentation/screens/main_screen.dart';
import 'presentation/screens/cart_screen.dart';
import 'presentation/screens/orders_screen.dart';
import 'presentation/screens/order_tracking_screen.dart';
import 'presentation/screens/favorites_screen.dart';
import 'presentation/screens/review_screen.dart';
import 'presentation/screens/profile_screen.dart';
import 'presentation/screens/notifications_screen.dart';
import 'presentation/screens/help_screen.dart';

void main() {
  runApp(
    MultiProvider(
      providers: [
        ChangeNotifierProvider(create: (_) => AuthProvider()..tryAutoLogin()),
        ChangeNotifierProvider(create: (_) => CartProvider()),
        ChangeNotifierProvider(create: (_) => LanguageProvider()..load()),
      ],
      child: const FoodiGoApp(),
    ),
  );
}

class FoodiGoApp extends StatelessWidget {
  const FoodiGoApp({super.key});
  @override
  Widget build(BuildContext context) {
    final locale = context.watch<LanguageProvider>().locale;
    return MaterialApp(
      title: 'FoodiGo',
      theme: AppTheme.light,
      debugShowCheckedModeBanner: false,
      locale: locale,
      supportedLocales: const [Locale('fr'), Locale('ar'), Locale('en')],
      localizationsDelegates: const [
        GlobalMaterialLocalizations.delegate,
        GlobalWidgetsLocalizations.delegate,
        GlobalCupertinoLocalizations.delegate,
      ],
      builder: (context, child) => Directionality(
        textDirection: locale.languageCode == 'ar'
            ? TextDirection.rtl
            : TextDirection.ltr,
        child: child!,
      ),
      initialRoute: '/login',
      routes: {
        '/login': (_) => const LoginScreen(),
        '/register': (_) => const RegisterScreen(),
        '/main': (_) => const MainScreen(),
        '/cart': (_) => const CartScreen(),
        '/orders': (_) => const OrdersScreen(),
        '/favorites': (_) => const FavoritesScreen(),
        '/profile': (_) => const ProfileScreen(),
        '/notifications': (_) => const NotificationsScreen(),
        '/help': (_) => const HelpScreen(),
        '/order-tracking': (context) {
          final args = ModalRoute.of(context)?.settings.arguments;
          return OrderTrackingScreen(orderId: args is String ? args : null);
        },
        '/review': (context) {
          final args =
              ModalRoute.of(context)!.settings.arguments
                  as Map<String, dynamic>;
          return ReviewScreen(
            orderId: args['orderId'],
            restaurantName: args['restaurantName'],
          );
        },
      },
    );
  }
}
