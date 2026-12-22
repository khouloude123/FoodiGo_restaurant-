import 'package:flutter/material.dart' hide Text;
import 'package:provider/provider.dart';

import '../../core/constants/api_constants.dart';
import '../../core/l10n/app_translations.dart';
import '../../core/l10n/translated_text.dart';
import '../../core/theme/app_theme.dart';
import '../../data/models/restaurant.dart';
import '../../data/services/favorite_service.dart';
import '../../data/services/restaurant_service.dart';
import '../../logic/providers/language_provider.dart';
import 'menu_screen.dart';

class RestaurantsScreen extends StatefulWidget {
  const RestaurantsScreen({super.key});
  @override
  State<RestaurantsScreen> createState() => _RestaurantsScreenState();
}

class _RestaurantsScreenState extends State<RestaurantsScreen> {
  List<Restaurant> _restaurants = [];
  final Set<String> _favoriteIds = {};
  final Set<String> _updatingFavoriteIds = {};
  bool _loading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final results = await Future.wait([
        RestaurantService.getRestaurants(),
        FavoriteService.getFavorites(),
      ]);
      if (!mounted) return;
      final restaurants = results[0];
      final favorites = results[1];
      setState(() {
        _restaurants = restaurants;
        _favoriteIds
          ..clear()
          ..addAll(favorites.map((restaurant) => restaurant.id));
      });
    } catch (error) {
      if (mounted) {
        setState(
          () => _error = error.toString().replaceFirst('Exception: ', ''),
        );
      }
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _toggleFavorite(Restaurant restaurant) async {
    if (!_updatingFavoriteIds.add(restaurant.id)) return;
    setState(() {});
    try {
      if (_favoriteIds.contains(restaurant.id)) {
        await FavoriteService.removeFavorite(restaurant.id);
        _favoriteIds.remove(restaurant.id);
      } else {
        await FavoriteService.addFavorite(restaurant.id);
        _favoriteIds.add(restaurant.id);
      }
    } catch (error) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(error.toString().replaceFirst('Exception: ', '')),
            backgroundColor: AppColors.danger,
          ),
        );
      }
    } finally {
      _updatingFavoriteIds.remove(restaurant.id);
      if (mounted) setState(() {});
    }
  }

  @override
  Widget build(BuildContext context) {
    context.watch<LanguageProvider>();
    return Scaffold(
      appBar: AppBar(
        leading: IconButton(
          icon: const Icon(Icons.arrow_back),
          onPressed: () => Navigator.pop(context),
        ),
        title: Text(context.tr('Restaurants')),
        actions: [
          IconButton(icon: const Icon(Icons.refresh), onPressed: _load),
        ],
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : _error != null
          ? Center(
              child: Padding(
                padding: const EdgeInsets.all(24),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(_error!, textAlign: TextAlign.center),
                    const SizedBox(height: 12),
                    OutlinedButton.icon(
                      onPressed: _load,
                      icon: const Icon(Icons.refresh),
                      label: Text(context.tr('Réessayer')),
                    ),
                  ],
                ),
              ),
            )
          : ListView.builder(
              padding: const EdgeInsets.all(20),
              itemCount: _restaurants.length,
              itemBuilder: (context, i) {
                final r = _restaurants[i];
                final logoUrl = ApiConstants.imageUrl(r.logo);
                return GestureDetector(
                  onTap: () => Navigator.push(
                    context,
                    MaterialPageRoute(
                      builder: (_) => MenuScreen(restaurant: r),
                    ),
                  ),
                  child: Container(
                    margin: const EdgeInsets.only(bottom: 16),
                    padding: const EdgeInsets.all(16),
                    decoration: BoxDecoration(
                      color: AppColors.surface,
                      borderRadius: BorderRadius.circular(20),
                    ),
                    child: Row(
                      children: [
                        Container(
                          width: 80,
                          height: 80,
                          decoration: BoxDecoration(
                            color: AppColors.cardBg,
                            borderRadius: BorderRadius.circular(16),
                          ),
                          child: logoUrl != null
                              ? ClipRRect(
                                  borderRadius: BorderRadius.circular(16),
                                  child: Image.network(
                                    logoUrl,
                                    fit: BoxFit.cover,
                                    errorBuilder:
                                        (context, error, stackTrace) =>
                                            const Center(
                                              child: Icon(
                                                Icons.restaurant,
                                                color: AppColors.textMuted,
                                              ),
                                            ),
                                  ),
                                )
                              : const Center(
                                  child: Text(
                                    '🍕',
                                    style: TextStyle(fontSize: 40),
                                  ),
                                ),
                        ),
                        const SizedBox(width: 16),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                r.name,
                                style: const TextStyle(
                                  fontWeight: FontWeight.bold,
                                  fontSize: 18,
                                ),
                              ),
                              Text(
                                r.description ?? '',
                                style: const TextStyle(
                                  color: AppColors.textMuted,
                                  fontSize: 12,
                                ),
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                              ),
                              const SizedBox(height: 8),
                              Row(
                                children: [
                                  const Icon(
                                    Icons.star,
                                    color: AppColors.gold,
                                    size: 14,
                                  ),
                                  const SizedBox(width: 4),
                                  Text(
                                    r.rating.toStringAsFixed(1),
                                    style: const TextStyle(
                                      fontWeight: FontWeight.bold,
                                      fontSize: 12,
                                    ),
                                  ),
                                  const SizedBox(width: 12),
                                  const Icon(
                                    Icons.delivery_dining,
                                    color: AppColors.primary,
                                    size: 14,
                                  ),
                                  Text(
                                    ' ${r.deliveryFee.toStringAsFixed(0)} DT',
                                    style: const TextStyle(
                                      fontWeight: FontWeight.bold,
                                      fontSize: 12,
                                    ),
                                  ),
                                  IconButton(
                                    tooltip: context.tr(
                                      _favoriteIds.contains(r.id)
                                          ? 'Retirer des favoris'
                                          : 'Ajouter aux favoris',
                                    ),
                                    onPressed:
                                        _updatingFavoriteIds.contains(r.id)
                                        ? null
                                        : () => _toggleFavorite(r),
                                    icon: _updatingFavoriteIds.contains(r.id)
                                        ? const SizedBox(
                                            width: 18,
                                            height: 18,
                                            child: CircularProgressIndicator(
                                              strokeWidth: 2,
                                            ),
                                          )
                                        : Icon(
                                            _favoriteIds.contains(r.id)
                                                ? Icons.favorite
                                                : Icons.favorite_border,
                                            color: _favoriteIds.contains(r.id)
                                                ? AppColors.danger
                                                : AppColors.textMuted,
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
                );
              },
            ),
    );
  }
}
