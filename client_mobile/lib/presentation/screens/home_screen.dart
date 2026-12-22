import 'package:flutter/material.dart' hide Text;
import 'package:provider/provider.dart';

import '../../core/constants/api_constants.dart';
import '../../core/l10n/app_translations.dart';
import '../../core/l10n/translated_text.dart';
import '../../core/theme/app_theme.dart';
import '../../data/models/restaurant.dart';
import '../../data/services/restaurant_service.dart';
import '../../logic/providers/auth_provider.dart';
import '../../logic/providers/cart_provider.dart';
import '../../logic/providers/language_provider.dart';
import 'menu_screen.dart';

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  List<Restaurant> _featuredRestaurants = [];
  bool _loadingRestaurants = true;
  String? _restaurantsError;

  @override
  void initState() {
    super.initState();
    _loadFeaturedRestaurants();
  }

  Future<void> _loadFeaturedRestaurants() async {
    setState(() {
      _loadingRestaurants = true;
      _restaurantsError = null;
    });
    try {
      final restaurants = await RestaurantService.getRestaurants();
      restaurants.sort((a, b) => b.rating.compareTo(a.rating));
      if (mounted) {
        setState(() {
          _featuredRestaurants = restaurants.take(5).toList();
          _loadingRestaurants = false;
        });
      }
    } catch (error) {
      if (mounted) {
        setState(() {
          _restaurantsError = error.toString().replaceFirst('Exception: ', '');
          _loadingRestaurants = false;
        });
      }
    }
  }

  String _imageUrl(String? path) {
    if (path == null || path.isEmpty) return '';
    if (path.startsWith('http://') || path.startsWith('https://')) return path;
    return Uri.parse(ApiConstants.baseUrl).replace(path: path).toString();
  }

  @override
  Widget build(BuildContext context) {
    context.watch<LanguageProvider>();
    final auth = context.watch<AuthProvider>();
    final cart = context.watch<CartProvider>();
    final firstName = auth.user?.firstName ?? 'Client';

    return Scaffold(
      appBar: AppBar(
        titleSpacing: 20,
        title: Row(
          children: [
            Container(
              width: 38,
              height: 38,
              decoration: BoxDecoration(
                color: AppColors.primary.withValues(alpha: 0.1),
                borderRadius: BorderRadius.circular(13),
              ),
              child: const Icon(
                Icons.restaurant_menu,
                color: AppColors.primary,
                size: 21,
              ),
            ),
            const SizedBox(width: 10),
            const Text('FoodiGo'),
          ],
        ),
        actions: [
          Stack(
            children: [
              IconButton(
                tooltip: 'Mon panier',
                icon: const Icon(Icons.shopping_bag_outlined),
                onPressed: () => Navigator.pushNamed(context, '/cart'),
              ),
              if (cart.itemCount > 0)
                Positioned(
                  right: 6,
                  top: 5,
                  child: Container(
                    padding: const EdgeInsets.all(4),
                    decoration: const BoxDecoration(
                      color: AppColors.danger,
                      shape: BoxShape.circle,
                    ),
                    child: Text(
                      '${cart.itemCount}',
                      style: const TextStyle(
                        color: Colors.white,
                        fontSize: 10,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                  ),
                ),
            ],
          ),
          PopupMenuButton<String>(
            tooltip: 'Mon espace',
            icon: const Icon(Icons.account_circle_outlined),
            onSelected: (value) async {
              if (value == 'logout') {
                await auth.logout();
                if (context.mounted) {
                  Navigator.pushReplacementNamed(context, '/login');
                }
              } else {
                Navigator.pushNamed(context, '/$value');
              }
            },
            itemBuilder: (_) => const [
              PopupMenuItem(
                value: 'orders',
                child: ListTile(
                  leading: Icon(Icons.receipt_long),
                  title: Text('Mes commandes'),
                ),
              ),
              PopupMenuItem(
                value: 'favorites',
                child: ListTile(
                  leading: Icon(Icons.favorite_border),
                  title: Text('Mes favoris'),
                ),
              ),
              PopupMenuItem(
                value: 'notifications',
                child: ListTile(
                  leading: Icon(Icons.notifications_none),
                  title: Text('Notifications'),
                ),
              ),
              PopupMenuItem(
                value: 'profile',
                child: ListTile(
                  leading: Icon(Icons.person_outline),
                  title: Text('Mon profil'),
                ),
              ),
              PopupMenuDivider(),
              PopupMenuItem(
                value: 'logout',
                child: ListTile(
                  leading: Icon(Icons.logout),
                  title: Text('Déconnexion'),
                ),
              ),
            ],
          ),
          const SizedBox(width: 6),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(20, 10, 20, 32),
        children: [
          InkWell(
            borderRadius: BorderRadius.circular(14),
            onTap: () => Navigator.pushNamed(context, '/profile'),
            child: Padding(
              padding: const EdgeInsets.symmetric(vertical: 6),
              child: Row(
                children: [
                  const Icon(
                    Icons.location_on_outlined,
                    color: AppColors.primary,
                    size: 19,
                  ),
                  const SizedBox(width: 8),
                  const Text(
                    'LIVRÉ À',
                    style: TextStyle(
                      color: AppColors.textMuted,
                      fontSize: 10,
                      fontWeight: FontWeight.w700,
                      letterSpacing: 1.1,
                    ),
                  ),
                  const SizedBox(width: 8),
                  const Text(
                    'Choisir une adresse',
                    style: TextStyle(fontWeight: FontWeight.w600, fontSize: 13),
                  ),
                  const SizedBox(width: 2),
                  const Icon(
                    Icons.keyboard_arrow_down,
                    size: 18,
                    color: AppColors.textMuted,
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 22),
          Text(
            '${context.tr('Salut')} $firstName 👋',
            style: const TextStyle(
              color: AppColors.textMain,
              fontSize: 27,
              fontWeight: FontWeight.w800,
              height: 1.15,
            ),
          ),
          const SizedBox(height: 7),
          const Text(
            'Une petite faim ? On s’occupe de tout.',
            style: TextStyle(color: AppColors.textMuted, fontSize: 14),
          ),
          const SizedBox(height: 20),
          Material(
            color: AppColors.surface,
            borderRadius: BorderRadius.circular(16),
            child: InkWell(
              borderRadius: BorderRadius.circular(16),
              onTap: () => Navigator.pushNamed(context, '/restaurants'),
              child: Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: 15,
                  vertical: 15,
                ),
                decoration: BoxDecoration(
                  borderRadius: BorderRadius.circular(16),
                  border: Border.all(color: AppColors.border),
                ),
                child: const Row(
                  children: [
                    Icon(Icons.search, color: AppColors.primary),
                    SizedBox(width: 12),
                    Expanded(
                      child: Text(
                        'Restaurant, plat, envie…',
                        style: TextStyle(
                          color: AppColors.textMuted,
                          fontSize: 14,
                        ),
                      ),
                    ),
                    Icon(
                      Icons.tune_rounded,
                      color: AppColors.textMuted,
                      size: 20,
                    ),
                  ],
                ),
              ),
            ),
          ),
          const SizedBox(height: 22),
          Container(
            padding: const EdgeInsets.fromLTRB(20, 20, 16, 18),
            decoration: BoxDecoration(
              gradient: const LinearGradient(
                colors: [AppColors.primary, AppColors.primaryDark],
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
              ),
              borderRadius: BorderRadius.circular(22),
              boxShadow: [
                BoxShadow(
                  color: AppColors.primary.withValues(alpha: 0.18),
                  blurRadius: 18,
                  offset: const Offset(0, 8),
                ),
              ],
            ),
            child: Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 10,
                          vertical: 5,
                        ),
                        decoration: BoxDecoration(
                          color: Colors.white.withValues(alpha: 0.16),
                          borderRadius: BorderRadius.circular(20),
                        ),
                        child: const Text(
                          'TON PROCHAIN REPAS',
                          style: TextStyle(
                            color: Colors.white,
                            fontSize: 9,
                            fontWeight: FontWeight.bold,
                            letterSpacing: 1,
                          ),
                        ),
                      ),
                      const SizedBox(height: 12),
                      const Text(
                        'Fais-toi plaisir.',
                        style: TextStyle(
                          color: Colors.white,
                          fontSize: 22,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                      const SizedBox(height: 5),
                      const Text(
                        'Tes restaurants préférés, à portée de main.',
                        style: TextStyle(
                          color: Colors.white70,
                          fontSize: 12,
                          height: 1.4,
                        ),
                      ),
                      const SizedBox(height: 15),
                      FilledButton(
                        style: FilledButton.styleFrom(
                          backgroundColor: Colors.white,
                          foregroundColor: AppColors.primary,
                          padding: const EdgeInsets.symmetric(
                            horizontal: 16,
                            vertical: 11,
                          ),
                          minimumSize: Size.zero,
                          tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                        ),
                        onPressed: () =>
                            Navigator.pushNamed(context, '/restaurants'),
                        child: const Text(
                          'Explorer',
                          style: TextStyle(fontWeight: FontWeight.bold),
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(width: 8),
                const Text('🍽️', style: TextStyle(fontSize: 62)),
              ],
            ),
          ),
          const SizedBox(height: 27),
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Expanded(
                child: _SectionHeading(
                  title: 'Les mieux notés',
                  subtitle: 'De belles adresses à découvrir',
                ),
              ),
              TextButton(
                onPressed: () => Navigator.pushNamed(context, '/restaurants'),
                child: const Text('Tout voir'),
              ),
            ],
          ),
          const SizedBox(height: 10),
          if (_loadingRestaurants)
            const SizedBox(
              height: 190,
              child: Center(child: CircularProgressIndicator()),
            )
          else if (_restaurantsError != null)
            _RecommendationsError(
              message: _restaurantsError!,
              onRetry: _loadFeaturedRestaurants,
            )
          else if (_featuredRestaurants.isEmpty)
            _NoRecommendations(
              onExplore: () => Navigator.pushNamed(context, '/restaurants'),
            )
          else
            SizedBox(
              height: 205,
              child: ListView.separated(
                scrollDirection: Axis.horizontal,
                itemCount: _featuredRestaurants.length,
                separatorBuilder: (_, _) => const SizedBox(width: 12),
                itemBuilder: (context, index) {
                  final restaurant = _featuredRestaurants[index];
                  return _FeaturedRestaurantCard(
                    restaurant: restaurant,
                    imageUrl: _imageUrl(restaurant.logo),
                    onTap: () => Navigator.push(
                      context,
                      MaterialPageRoute(
                        builder: (_) => MenuScreen(restaurant: restaurant),
                      ),
                    ),
                  );
                },
              ),
            ),
          const SizedBox(height: 25),
          const _SectionHeading(
            title: 'Tout pour toi',
            subtitle: 'Tes essentiels, en un clic',
          ),
          const SizedBox(height: 14),
          GridView.count(
            crossAxisCount: 2,
            mainAxisSpacing: 11,
            crossAxisSpacing: 11,
            childAspectRatio: 1.53,
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            children: [
              _QuickAction(
                icon: Icons.storefront_outlined,
                label: 'Catégories',
                detail: 'Filtres dans chaque menu',
                color: AppColors.primary,
                onTap: () => Navigator.pushNamed(context, '/restaurants'),
              ),
              _QuickAction(
                icon: Icons.local_shipping_outlined,
                label: 'Suivi',
                detail: 'Voir mes commandes',
                color: const Color(0xFF32836D),
                onTap: () => Navigator.pushNamed(context, '/orders'),
              ),
              _QuickAction(
                icon: Icons.favorite_border,
                label: 'Mes favoris',
                detail: 'Mes bonnes adresses',
                color: const Color(0xFFE07069),
                onTap: () => Navigator.pushNamed(context, '/favorites'),
              ),
              _QuickAction(
                icon: Icons.notifications_none_rounded,
                label: 'Notifications',
                detail: 'Les dernières nouvelles',
                color: const Color(0xFFB27B32),
                onTap: () => Navigator.pushNamed(context, '/notifications'),
              ),
              _QuickAction(
                icon: Icons.credit_card_outlined,
                label: 'Paiement',
                detail: 'Espèces ou Paymee',
                color: const Color(0xFF4979A8),
                onTap: () => Navigator.pushNamed(context, '/cart'),
              ),
              _QuickAction(
                icon: Icons.help_outline_rounded,
                label: 'Aide',
                detail: 'Réponses à tes questions',
                color: const Color(0xFF8063A6),
                onTap: () => Navigator.pushNamed(context, '/help'),
              ),
            ],
          ),
          const SizedBox(height: 20),
          Material(
            color: AppColors.surface,
            borderRadius: BorderRadius.circular(16),
            child: InkWell(
              borderRadius: BorderRadius.circular(16),
              onTap: () => Navigator.pushNamed(context, '/profile'),
              child: Padding(
                padding: const EdgeInsets.all(15),
                child: Row(
                  children: [
                    Container(
                      width: 42,
                      height: 42,
                      decoration: BoxDecoration(
                        color: AppColors.gold.withValues(alpha: 0.18),
                        shape: BoxShape.circle,
                      ),
                      child: const Icon(
                        Icons.person_outline,
                        color: AppColors.primary,
                      ),
                    ),
                    const SizedBox(width: 12),
                    const Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Mon profil',
                            style: TextStyle(
                              fontWeight: FontWeight.bold,
                              fontSize: 14,
                            ),
                          ),
                          SizedBox(height: 3),
                          Text(
                            'Gérer mes infos et adresses',
                            style: TextStyle(
                              color: AppColors.textMuted,
                              fontSize: 12,
                            ),
                          ),
                        ],
                      ),
                    ),
                    const Icon(Icons.chevron_right, color: AppColors.textMuted),
                  ],
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _FeaturedRestaurantCard extends StatelessWidget {
  final Restaurant restaurant;
  final String imageUrl;
  final VoidCallback onTap;

  const _FeaturedRestaurantCard({
    required this.restaurant,
    required this.imageUrl,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) => SizedBox(
    width: 220,
    child: Material(
      color: AppColors.surface,
      borderRadius: BorderRadius.circular(16),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(16),
        child: Container(
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: AppColors.border),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              ClipRRect(
                borderRadius: const BorderRadius.vertical(
                  top: Radius.circular(15),
                ),
                child: SizedBox(
                  height: 112,
                  width: double.infinity,
                  child: imageUrl.isEmpty
                      ? const ColoredBox(
                          color: AppColors.bgBody,
                          child: Icon(
                            Icons.restaurant,
                            color: AppColors.textMuted,
                            size: 36,
                          ),
                        )
                      : Image.network(
                          imageUrl,
                          fit: BoxFit.cover,
                          errorBuilder: (_, _, _) => const ColoredBox(
                            color: AppColors.bgBody,
                            child: Icon(
                              Icons.restaurant,
                              color: AppColors.textMuted,
                              size: 36,
                            ),
                          ),
                        ),
                ),
              ),
              Padding(
                padding: const EdgeInsets.fromLTRB(12, 9, 12, 10),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      restaurant.name,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        fontSize: 13,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                    const SizedBox(height: 6),
                    Row(
                      children: [
                        const Icon(Icons.star, color: AppColors.gold, size: 16),
                        const SizedBox(width: 3),
                        Text(
                          restaurant.rating.toStringAsFixed(1),
                          style: const TextStyle(
                            fontSize: 11,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                        const SizedBox(width: 9),
                        Icon(
                          Icons.circle,
                          size: 8,
                          color: restaurant.isOpen
                              ? AppColors.success
                              : AppColors.textMuted,
                        ),
                        const SizedBox(width: 4),
                        Text(
                          restaurant.isOpen ? 'Ouvert' : 'Fermé',
                          style: const TextStyle(
                            color: AppColors.textMuted,
                            fontSize: 11,
                          ),
                        ),
                        const Spacer(),
                        Text(
                          '${restaurant.deliveryFee.toStringAsFixed(2)} DT',
                          style: const TextStyle(
                            color: AppColors.primary,
                            fontSize: 10,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    ),
  );
}

class _RecommendationsError extends StatelessWidget {
  final String message;
  final VoidCallback onRetry;

  const _RecommendationsError({required this.message, required this.onRetry});

  @override
  Widget build(BuildContext context) => Container(
    width: double.infinity,
    padding: const EdgeInsets.all(14),
    decoration: BoxDecoration(
      color: AppColors.surface,
      borderRadius: BorderRadius.circular(14),
      border: Border.all(color: AppColors.border),
    ),
    child: Row(
      children: [
        const Icon(Icons.wifi_off, color: AppColors.textMuted),
        const SizedBox(width: 10),
        Expanded(
          child: Text(
            message,
            maxLines: 2,
            overflow: TextOverflow.ellipsis,
            style: const TextStyle(color: AppColors.textMuted, fontSize: 12),
          ),
        ),
        IconButton(
          tooltip: 'Réessayer',
          onPressed: onRetry,
          icon: const Icon(Icons.refresh, color: AppColors.primary),
        ),
      ],
    ),
  );
}

class _NoRecommendations extends StatelessWidget {
  final VoidCallback onExplore;

  const _NoRecommendations({required this.onExplore});

  @override
  Widget build(BuildContext context) => Container(
    width: double.infinity,
    padding: const EdgeInsets.all(16),
    decoration: BoxDecoration(
      color: AppColors.surface,
      borderRadius: BorderRadius.circular(14),
      border: Border.all(color: AppColors.border),
    ),
    child: Row(
      children: [
        const Icon(Icons.storefront_outlined, color: AppColors.primary),
        const SizedBox(width: 10),
        const Expanded(
          child: Text(
            'Aucun restaurant à afficher pour le moment.',
            style: TextStyle(color: AppColors.textMuted, fontSize: 12),
          ),
        ),
        TextButton(onPressed: onExplore, child: const Text('Explorer')),
      ],
    ),
  );
}

class _SectionHeading extends StatelessWidget {
  final String title;
  final String subtitle;

  const _SectionHeading({required this.title, required this.subtitle});

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.start,
    children: [
      Text(
        title,
        style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
      ),
      const SizedBox(height: 4),
      Text(
        subtitle,
        style: const TextStyle(color: AppColors.textMuted, fontSize: 12),
      ),
    ],
  );
}

class _QuickAction extends StatelessWidget {
  final IconData icon;
  final String label;
  final String detail;
  final Color color;
  final VoidCallback onTap;

  const _QuickAction({
    required this.icon,
    required this.label,
    required this.detail,
    required this.color,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) => Material(
    color: AppColors.surface,
    borderRadius: BorderRadius.circular(16),
    child: InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(16),
      child: Container(
        padding: const EdgeInsets.all(13),
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(16),
          border: Border.all(color: AppColors.border),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Icon(icon, color: color, size: 24),
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  label,
                  style: const TextStyle(
                    fontSize: 13,
                    fontWeight: FontWeight.bold,
                  ),
                ),
                const SizedBox(height: 3),
                Text(
                  detail,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    fontSize: 10,
                    color: AppColors.textMuted,
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    ),
  );
}
