import 'package:flutter/material.dart' hide Text;
import 'package:provider/provider.dart';

import '../../core/l10n/app_translations.dart';
import '../../core/l10n/translated_text.dart';
import '../../core/theme/app_theme.dart';
import '../../logic/providers/auth_provider.dart';
import '../../logic/providers/language_provider.dart';

class ProfileTab extends StatelessWidget {
  const ProfileTab({super.key});

  @override
  Widget build(BuildContext context) {
    context.watch<LanguageProvider>();
    final auth = Provider.of<AuthProvider>(context);
    final user = auth.user;
    final firstName = user?.firstName ?? '';
    final lastName = user?.lastName ?? '';

    return Scaffold(
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.all(20),
          children: [
            Row(
              children: [
                CircleAvatar(
                  radius: 30,
                  backgroundColor: AppColors.primaryLight,
                  child: Text(
                    '${firstName.isEmpty ? '' : firstName[0]}${lastName.isEmpty ? '' : lastName[0]}',
                    style: const TextStyle(
                      color: AppColors.primary,
                      fontWeight: FontWeight.bold,
                      fontSize: 20,
                    ),
                  ),
                ),
                const SizedBox(width: 16),
                Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      '$firstName $lastName',
                      style: const TextStyle(
                        fontSize: 18,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                    Text(
                      user?.phone ?? '+216',
                      style: const TextStyle(color: AppColors.textMuted),
                    ),
                  ],
                ),
              ],
            ),
            const SizedBox(height: 32),
            _item(
              context,
              'Mes commandes',
              Icons.receipt_long,
              () => Navigator.pushNamed(context, '/orders'),
            ),
            _item(
              context,
              'Favoris',
              Icons.favorite_border,
              () => Navigator.pushNamed(context, '/favorites'),
            ),
            _item(
              context,
              'Adresses',
              Icons.location_on_outlined,
              () => Navigator.pushNamed(context, '/profile'),
            ),
            _item(
              context,
              'Langue',
              Icons.language,
              () => _chooseLanguage(context),
            ),
            _item(
              context,
              'Notifications',
              Icons.notifications_none,
              () => Navigator.pushNamed(context, '/notifications'),
            ),
            _item(
              context,
              'Aide et contact',
              Icons.help_outline,
              () => Navigator.pushNamed(context, '/help'),
            ),
            const SizedBox(height: 16),
            TextButton.icon(
              onPressed: () async {
                await auth.logout();
                if (context.mounted) {
                  Navigator.pushReplacementNamed(context, '/login');
                }
              },
              icon: const Icon(Icons.logout, color: AppColors.danger),
              label: Text(
                context.tr('Se déconnecter'),
                style: const TextStyle(color: AppColors.danger),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Future<void> _chooseLanguage(BuildContext context) async {
    final selected = await showDialog<String>(
      context: context,
      builder: (dialogContext) => SimpleDialog(
        title: Text(dialogContext.tr('Choisir la langue')),
        children: [
          for (final language in const [
            ('fr', 'Français'),
            ('ar', 'العربية'),
            ('en', 'English'),
          ])
            SimpleDialogOption(
              onPressed: () => Navigator.pop(dialogContext, language.$1),
              child: Row(
                children: [
                  Expanded(child: Text(language.$2)),
                  if (context.read<LanguageProvider>().locale.languageCode ==
                      language.$1)
                    const Icon(Icons.check, color: AppColors.primary),
                ],
              ),
            ),
        ],
      ),
    );
    if (selected == null || !context.mounted) return;
    await context.read<LanguageProvider>().setLanguage(selected);
  }

  Widget _item(
    BuildContext context,
    String label,
    IconData icon,
    VoidCallback onTap,
  ) {
    return ListTile(
      contentPadding: EdgeInsets.zero,
      leading: Icon(icon, color: AppColors.textMain),
      title: Text(
        context.tr(label),
        style: const TextStyle(fontWeight: FontWeight.w500),
      ),
      trailing: const Icon(Icons.chevron_right, color: AppColors.textMuted),
      onTap: onTap,
    );
  }
}
