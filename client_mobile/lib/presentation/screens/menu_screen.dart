import 'package:flutter/material.dart' hide Text;
import 'package:provider/provider.dart';

import '../../core/constants/api_constants.dart';
import '../../core/l10n/app_translations.dart';
import '../../core/l10n/translated_text.dart';
import '../../core/theme/app_theme.dart';
import '../../data/models/order.dart';
import '../../data/models/restaurant.dart';
import '../../data/services/restaurant_service.dart';
import '../../logic/providers/cart_provider.dart';
import '../../logic/providers/language_provider.dart';
import 'cart_screen.dart';

class MenuScreen extends StatefulWidget {
  final Restaurant restaurant;
  const MenuScreen({super.key, required this.restaurant});

  @override
  State<MenuScreen> createState() => _MenuScreenState();
}

class _MenuScreenState extends State<MenuScreen> {
  final _searchController = TextEditingController();
  List<dynamic> _menu = [];
  bool _loading = true;
  String? _error;
  String _selectedCategory = 'Tout';

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final data = await RestaurantService.getMenu(widget.restaurant.id);
      if (mounted) {
        setState(() {
          _menu = data?['menu'] as List<dynamic>? ?? [];
          _loading = false;
        });
      }
    } catch (error) {
      if (mounted) {
        setState(() {
          _error = error.toString().replaceFirst('Exception: ', '');
          _loading = false;
        });
      }
    }
  }

  List<String> get _categories => [
    'Tout',
    ..._menu
        .map((category) => category['category']?['name']?.toString() ?? '')
        .where((name) => name.isNotEmpty),
  ];

  String _imageUrl(String? path) {
    if (path == null || path.isEmpty) return '';
    if (path.startsWith('http://') || path.startsWith('https://')) return path;
    return Uri.parse(ApiConstants.baseUrl).replace(path: path).toString();
  }

  @override
  Widget build(BuildContext context) {
    context.watch<LanguageProvider>();
    final cart = context.watch<CartProvider>();
    final query = _searchController.text.trim().toLowerCase();
    final categories = _menu
        .where((category) {
          final name = category['category']?['name']?.toString() ?? '';
          return _selectedCategory == 'Tout' || name == _selectedCategory;
        })
        .map((category) {
          final categoryName =
              category['category']?['name']?.toString() ?? 'Menu';
          final products = (category['products'] as List<dynamic>? ?? []).where(
            (product) {
              final name = product['name']?.toString().toLowerCase() ?? '';
              final description =
                  product['description']?.toString().toLowerCase() ?? '';
              return query.isEmpty ||
                  name.contains(query) ||
                  description.contains(query);
            },
          ).toList();
          return {'name': categoryName, 'products': products};
        })
        .where((category) => (category['products'] as List).isNotEmpty)
        .toList();

    return Scaffold(
      appBar: AppBar(
        title: Text(widget.restaurant.name),
        actions: [
          Stack(
            children: [
              IconButton(
                tooltip: context.tr('Mon panier'),
                icon: const Icon(Icons.shopping_cart_outlined),
                onPressed: () => Navigator.push(
                  context,
                  MaterialPageRoute(builder: (_) => const CartScreen()),
                ),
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
        ],
      ),
      body: Column(
        children: [
          Container(
            width: double.infinity,
            margin: const EdgeInsets.fromLTRB(16, 4, 16, 12),
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              color: widget.restaurant.isOpen
                  ? AppColors.success.withValues(alpha: 0.08)
                  : AppColors.danger.withValues(alpha: 0.08),
              borderRadius: BorderRadius.circular(14),
            ),
            child: Row(
              children: [
                Icon(
                  widget.restaurant.isOpen
                      ? Icons.check_circle_outline
                      : Icons.info_outline,
                  color: widget.restaurant.isOpen
                      ? AppColors.success
                      : AppColors.danger,
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: Text(
                    widget.restaurant.isOpen
                        ? '${context.tr('Restaurant ouvert')} · ${context.tr('Livraison')} ${widget.restaurant.deliveryFee.toStringAsFixed(2)} DT'
                        : context.tr(
                            'Restaurant fermé · La commande est indisponible pour le moment.',
                          ),
                    style: TextStyle(
                      color: widget.restaurant.isOpen
                          ? AppColors.success
                          : AppColors.danger,
                      fontWeight: FontWeight.w600,
                      fontSize: 12,
                    ),
                  ),
                ),
              ],
            ),
          ),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: TextField(
              controller: _searchController,
              onChanged: (_) => setState(() {}),
              decoration: InputDecoration(
                hintText: context.tr('Rechercher un plat'),
                prefixIcon: const Icon(Icons.search),
                suffixIcon: query.isEmpty
                    ? null
                    : IconButton(
                        onPressed: () {
                          _searchController.clear();
                          setState(() {});
                        },
                        icon: const Icon(Icons.close),
                      ),
              ),
            ),
          ),
          const SizedBox(height: 10),
          if (!_loading && _error == null && _menu.isNotEmpty)
            SizedBox(
              height: 46,
              child: ListView.separated(
                padding: const EdgeInsets.symmetric(horizontal: 16),
                scrollDirection: Axis.horizontal,
                itemCount: _categories.length,
                separatorBuilder: (_, _) => const SizedBox(width: 8),
                itemBuilder: (_, index) {
                  final category = _categories[index];
                  return ChoiceChip(
                    label: Text(category),
                    selected: _selectedCategory == category,
                    onSelected: (_) =>
                        setState(() => _selectedCategory = category),
                  );
                },
              ),
            ),
          Expanded(
            child: _loading
                ? const Center(child: CircularProgressIndicator())
                : _error != null
                ? _MenuMessage(message: _error!, retry: _load)
                : categories.isEmpty
                ? Center(
                    child: Text(
                      query.isEmpty
                          ? 'Aucun plat disponible.'
                          : 'Aucun plat ne correspond à la recherche.',
                      style: const TextStyle(color: AppColors.textMuted),
                    ),
                  )
                : RefreshIndicator(
                    onRefresh: _load,
                    child: ListView(
                      padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
                      children: [
                        for (final category in categories) ...[
                          Padding(
                            padding: const EdgeInsets.only(top: 12, bottom: 8),
                            child: Text(
                              category['name'] as String,
                              style: const TextStyle(
                                fontSize: 19,
                                fontWeight: FontWeight.bold,
                              ),
                            ),
                          ),
                          for (final rawProduct
                              in category['products'] as List<dynamic>)
                            _ProductCard(
                              product: Product.fromJson(
                                rawProduct,
                                category['name'] as String,
                              ),
                              imageUrl: _imageUrl(
                                rawProduct['image']?.toString(),
                              ),
                              enabled: widget.restaurant.isOpen,
                              onAdd: () {
                                final product = Product.fromJson(
                                  rawProduct,
                                  category['name'] as String,
                                );
                                cart.addItem(
                                  product,
                                  widget.restaurant.id,
                                  widget.restaurant.name,
                                  widget.restaurant.deliveryFee,
                                );
                                ScaffoldMessenger.of(context).showSnackBar(
                                  SnackBar(
                                    content: Text(
                                      '${product.name} ajouté au panier',
                                    ),
                                    duration: const Duration(seconds: 1),
                                    backgroundColor: AppColors.success,
                                  ),
                                );
                              },
                            ),
                        ],
                      ],
                    ),
                  ),
          ),
        ],
      ),
    );
  }
}

class _ProductCard extends StatelessWidget {
  final Product product;
  final String imageUrl;
  final bool enabled;
  final VoidCallback onAdd;

  const _ProductCard({
    required this.product,
    required this.imageUrl,
    required this.enabled,
    required this.onAdd,
  });

  @override
  Widget build(BuildContext context) => Card(
    elevation: 0,
    margin: const EdgeInsets.only(bottom: 10),
    shape: RoundedRectangleBorder(
      borderRadius: BorderRadius.circular(14),
      side: const BorderSide(color: AppColors.border),
    ),
    child: Padding(
      padding: const EdgeInsets.all(12),
      child: Row(
        children: [
          ClipRRect(
            borderRadius: BorderRadius.circular(10),
            child: SizedBox(
              width: 76,
              height: 76,
              child: imageUrl.isEmpty
                  ? const ColoredBox(
                      color: AppColors.bgBody,
                      child: Icon(Icons.fastfood, color: AppColors.textMuted),
                    )
                  : Image.network(
                      imageUrl,
                      fit: BoxFit.cover,
                      errorBuilder: (_, _, _) => const ColoredBox(
                        color: AppColors.bgBody,
                        child: Icon(Icons.fastfood, color: AppColors.textMuted),
                      ),
                    ),
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  product.name,
                  style: const TextStyle(
                    fontWeight: FontWeight.bold,
                    fontSize: 15,
                  ),
                ),
                if ((product.description ?? '').isNotEmpty) ...[
                  const SizedBox(height: 4),
                  Text(
                    product.description!,
                    style: const TextStyle(
                      fontSize: 12,
                      color: AppColors.textMuted,
                    ),
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                  ),
                ],
                const SizedBox(height: 8),
                Text(
                  '${product.price.toStringAsFixed(2)} DT',
                  style: const TextStyle(
                    fontWeight: FontWeight.bold,
                    color: AppColors.primary,
                  ),
                ),
              ],
            ),
          ),
          IconButton(
            tooltip: context.tr(
              enabled ? 'Ajouter au panier' : 'Restaurant fermé',
            ),
            onPressed: enabled ? onAdd : null,
            icon: const Icon(
              Icons.add_circle,
              color: AppColors.primary,
              size: 32,
            ),
          ),
        ],
      ),
    ),
  );
}

class _MenuMessage extends StatelessWidget {
  final String message;
  final VoidCallback retry;
  const _MenuMessage({required this.message, required this.retry});

  @override
  Widget build(BuildContext context) => Center(
    child: Padding(
      padding: const EdgeInsets.all(24),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Text(message, textAlign: TextAlign.center),
          const SizedBox(height: 12),
          OutlinedButton.icon(
            onPressed: retry,
            icon: const Icon(Icons.refresh),
            label: const Text('Réessayer'),
          ),
        ],
      ),
    ),
  );
}
