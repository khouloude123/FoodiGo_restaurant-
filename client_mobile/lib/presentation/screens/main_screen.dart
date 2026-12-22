import 'package:flutter/material.dart' hide Text;
import 'package:provider/provider.dart';

import '../../core/l10n/app_translations.dart';
import '../../logic/providers/language_provider.dart';
import 'home_tab.dart';
import 'restaurants_screen.dart';
import 'orders_screen.dart';
import 'profile_tab.dart';
import 'cart_screen.dart';

class MainScreen extends StatefulWidget {
  const MainScreen({super.key});
  @override
  State<MainScreen> createState() => _MainScreenState();
}

class _MainScreenState extends State<MainScreen> {
  int _currentIndex = 0;
  final List<Widget> _screens = [
    const HomeTab(),
    const RestaurantsScreen(),
    const CartScreen(),
    const OrdersScreen(),
    const ProfileTab(),
  ];

  @override
  Widget build(BuildContext context) {
    context.watch<LanguageProvider>();
    return Scaffold(
      body: _screens[_currentIndex],
      bottomNavigationBar: BottomNavigationBar(
        currentIndex: _currentIndex,
        onTap: (i) => setState(() => _currentIndex = i),
        items: [
          BottomNavigationBarItem(
            icon: Icon(Icons.home),
            label: context.tr('Accueil'),
          ),
          BottomNavigationBarItem(
            icon: Icon(Icons.restaurant_menu),
            label: context.tr('Menu'),
          ),
          BottomNavigationBarItem(
            icon: Icon(Icons.shopping_bag),
            label: context.tr('Panier'),
          ),
          BottomNavigationBarItem(
            icon: Icon(Icons.receipt_long),
            label: context.tr('Commandes'),
          ),
          BottomNavigationBarItem(
            icon: Icon(Icons.person),
            label: context.tr('Profil'),
          ),
        ],
      ),
    );
  }
}
