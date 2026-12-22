import 'package:flutter/material.dart' hide Text;

import '../../core/l10n/translated_text.dart';
import '../../core/theme/app_theme.dart';

class HelpScreen extends StatelessWidget {
  const HelpScreen({super.key});

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('Aide & conseils')),
    body: ListView(
      padding: const EdgeInsets.fromLTRB(20, 12, 20, 28),
      children: [
        Container(
          padding: const EdgeInsets.all(20),
          decoration: BoxDecoration(
            gradient: const LinearGradient(
              colors: [AppColors.primary, AppColors.primaryDark],
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
            ),
            borderRadius: BorderRadius.circular(20),
          ),
          child: const Row(
            children: [
              Icon(Icons.support_agent, color: Colors.white, size: 38),
              SizedBox(width: 14),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'On est là pour t’aider',
                      style: TextStyle(
                        color: Colors.white,
                        fontSize: 18,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                    SizedBox(height: 5),
                    Text(
                      'Retrouve rapidement les infos utiles.',
                      style: TextStyle(color: Colors.white70, fontSize: 12),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 24),
        const Text(
          'Accès rapide',
          style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
        ),
        const SizedBox(height: 10),
        _HelpLink(
          icon: Icons.local_shipping_outlined,
          title: 'Suivre une commande',
          subtitle: 'Consulter son état et sa progression',
          onTap: () => Navigator.pushNamed(context, '/orders'),
        ),
        _HelpLink(
          icon: Icons.restaurant_menu,
          title: 'Trouver un plat par catégorie',
          subtitle: 'Ouvre un restaurant pour parcourir ses catégories',
          onTap: () => Navigator.pushNamed(context, '/restaurants'),
        ),
        _HelpLink(
          icon: Icons.credit_card_outlined,
          title: 'Voir les moyens de paiement',
          subtitle: 'Choisis ton mode de paiement dans le panier',
          onTap: () => Navigator.pushNamed(context, '/cart'),
        ),
        const SizedBox(height: 22),
        const Text(
          'Questions fréquentes',
          style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
        ),
        const SizedBox(height: 10),
        const _HelpAnswer(
          question: 'Où trouver les catégories de plats ?',
          answer: 'Choisis un restaurant dans la liste. Dans son menu, tu peux sélectionner une catégorie ou rechercher directement un plat.',
        ),
        const _HelpAnswer(
          question: 'Comment suivre ma commande ?',
          answer: 'Ouvre « Suivi » ou « Mes commandes », puis sélectionne une commande pour voir sa progression. Le statut se met à jour automatiquement.',
        ),
        const _HelpAnswer(
          question: 'Quels moyens de paiement sont disponibles ?',
          answer: 'Au moment de confirmer ta commande, tu peux choisir le paiement en espèces à la livraison ou le paiement en ligne avec Paymee.',
        ),
      ],
    ),
  );
}

class _HelpLink extends StatelessWidget {
  final IconData icon;
  final String title;
  final String subtitle;
  final VoidCallback onTap;

  const _HelpLink({
    required this.icon,
    required this.title,
    required this.subtitle,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) => Card(
    elevation: 0,
    margin: const EdgeInsets.only(bottom: 9),
    shape: RoundedRectangleBorder(
      borderRadius: BorderRadius.circular(14),
      side: const BorderSide(color: AppColors.border),
    ),
    child: ListTile(
      onTap: onTap,
      leading: CircleAvatar(
        backgroundColor: AppColors.primary.withValues(alpha: 0.08),
        child: Icon(icon, color: AppColors.primary),
      ),
      title: Text(title, style: const TextStyle(fontWeight: FontWeight.bold)),
      subtitle: Text(
        subtitle,
        style: const TextStyle(fontSize: 12, color: AppColors.textMuted),
      ),
      trailing: const Icon(Icons.chevron_right, color: AppColors.textMuted),
    ),
  );
}

class _HelpAnswer extends StatelessWidget {
  final String question;
  final String answer;

  const _HelpAnswer({required this.question, required this.answer});

  @override
  Widget build(BuildContext context) => Card(
    elevation: 0,
    margin: const EdgeInsets.only(bottom: 9),
    shape: RoundedRectangleBorder(
      borderRadius: BorderRadius.circular(14),
      side: const BorderSide(color: AppColors.border),
    ),
    child: ExpansionTile(
      iconColor: AppColors.primary,
      collapsedIconColor: AppColors.textMuted,
      title: Text(
        question,
        style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600),
      ),
      childrenPadding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
      children: [
        Text(
          answer,
          style: const TextStyle(
            color: AppColors.textMuted,
            fontSize: 13,
            height: 1.5,
          ),
        ),
      ],
    ),
  );
}
