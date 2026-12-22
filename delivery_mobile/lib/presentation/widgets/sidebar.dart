import 'package:flutter/material.dart';
import '../../core/theme/app_theme.dart';

class Sidebar extends StatelessWidget {
  final int currentIndex;
  final ValueChanged<int> onTap;
  final VoidCallback onLogout;
  final String driverName;
  final int unreadCount;
  final bool isDrawer;

  const Sidebar({
    super.key,
    required this.currentIndex,
    required this.onTap,
    required this.onLogout,
    required this.driverName,
    required this.unreadCount,
    this.isDrawer = false,
  });

  static const _items = [
    (Icons.dashboard_rounded, 'Tableau de bord'),
    (Icons.assignment_rounded, 'Mes missions'),
    (Icons.location_on_rounded, 'Ma position'),
    (Icons.account_balance_wallet_rounded, 'Mes gains'),
    (Icons.person_rounded, 'Mon profil'),
    (Icons.notifications_rounded, 'Notifications'),
    (Icons.settings_rounded, 'Paramètres'),
  ];

  @override
  Widget build(BuildContext context) {
    return Container(
      width: isDrawer ? 258 : 200,
      color: AppColors.sidebarBg,
      child: SafeArea(
        child: Column(
          children: [
            const SizedBox(height: 18),
            Container(
              width: 76,
              height: 68,
              decoration: BoxDecoration(
                color: AppColors.primary,
                borderRadius: BorderRadius.circular(22),
              ),
              child: const Icon(
                Icons.delivery_dining_rounded,
                color: AppColors.sidebarBg,
                size: 48,
              ),
            ),
            const SizedBox(height: 7),
            const Text(
              'GoFast',
              style: TextStyle(
                color: Colors.white,
                fontSize: 24,
                fontWeight: FontWeight.w900,
                letterSpacing: -1,
              ),
            ),
            const Text(
              'Livreur',
              style: TextStyle(color: AppColors.textMuted, fontSize: 12),
            ),
            const SizedBox(height: 24),
            Expanded(
              child: ListView(
                padding: const EdgeInsets.symmetric(horizontal: 12),
                children: [
                  for (var index = 0; index < _items.length; index++)
                    _navigationItem(
                      context,
                      index,
                      _items[index].$1,
                      _items[index].$2,
                    ),
                  const SizedBox(height: 8),
                  _logoutItem(context),
                ],
              ),
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(18, 8, 18, 18),
              child: Column(
                children: [
                  const Icon(
                    Icons.delivery_dining_rounded,
                    color: AppColors.primary,
                    size: 66,
                  ),
                  Text(
                    driverName,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(
                      color: Colors.white,
                      fontSize: 12,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _navigationItem(
    BuildContext context,
    int index,
    IconData icon,
    String label,
  ) {
    final selected = currentIndex == index;
    return Padding(
      padding: const EdgeInsets.only(bottom: 5),
      child: Material(
        color: selected ? AppColors.primary : Colors.transparent,
        borderRadius: BorderRadius.circular(13),
        child: InkWell(
          borderRadius: BorderRadius.circular(13),
          onTap: () {
            onTap(index);
            if (isDrawer) Navigator.pop(context);
          },
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 11, vertical: 12),
            child: Row(
              children: [
                Icon(
                  icon,
                  color: selected ? Colors.black : Colors.white,
                  size: 20,
                ),
                const SizedBox(width: 11),
                Expanded(
                  child: Text(
                    label,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(
                      color: selected ? Colors.black : Colors.white,
                      fontSize: 12,
                      fontWeight:
                          selected ? FontWeight.w800 : FontWeight.w500,
                    ),
                  ),
                ),
                if (index == 5 && unreadCount > 0)
                  Container(
                    padding:
                        const EdgeInsets.symmetric(horizontal: 6, vertical: 3),
                    decoration: BoxDecoration(
                      color: selected ? Colors.black : AppColors.danger,
                      borderRadius: BorderRadius.circular(10),
                    ),
                    child: Text(
                      '$unreadCount',
                      style: TextStyle(
                        color: selected ? AppColors.primary : Colors.white,
                        fontSize: 9,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                  ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _logoutItem(BuildContext context) {
    return Material(
      color: Colors.transparent,
      borderRadius: BorderRadius.circular(13),
      child: InkWell(
        borderRadius: BorderRadius.circular(13),
        onTap: () {
          onLogout();
          if (isDrawer) Navigator.pop(context);
        },
        child: const Padding(
          padding: EdgeInsets.symmetric(horizontal: 11, vertical: 12),
          child: Row(
            children: [
              Icon(Icons.logout_rounded, color: Colors.white, size: 20),
              SizedBox(width: 11),
              Text(
                'Déconnexion',
                style: TextStyle(color: Colors.white, fontSize: 12),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
