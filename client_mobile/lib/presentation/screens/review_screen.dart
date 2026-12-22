import 'package:flutter/material.dart' hide Text;
import 'package:provider/provider.dart';

import '../../core/l10n/app_translations.dart';
import '../../core/l10n/translated_text.dart';
import '../../core/theme/app_theme.dart';
import '../../data/services/review_service.dart';
import '../../logic/providers/language_provider.dart';

class ReviewScreen extends StatefulWidget {
  final String orderId;
  final String? restaurantName;
  const ReviewScreen({super.key, required this.orderId, this.restaurantName});

  @override
  State<ReviewScreen> createState() => _ReviewScreenState();
}

class _ReviewScreenState extends State<ReviewScreen> {
  int _rating = 5;
  final _commentCtrl = TextEditingController();
  bool _sending = false;

  Future<void> _submit() async {
    setState(() => _sending = true);
    final ok = await ReviewService.submitReview(
      widget.orderId,
      _rating,
      _commentCtrl.text.trim(),
    );
    if (ok && mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Merci pour votre avis !'),
          backgroundColor: AppColors.success,
        ),
      );
      Navigator.pop(context);
    } else if (mounted) {
      setState(() => _sending = false);
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Erreur lors de l\'envoi'),
          backgroundColor: AppColors.danger,
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    context.watch<LanguageProvider>();
    return Scaffold(
      appBar: AppBar(
        title: const Text('Donner mon avis'),
        leading: IconButton(
          icon: const Icon(Icons.arrow_back),
          onPressed: () => Navigator.pop(context),
        ),
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(24),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.center,
          children: [
            const Text('⭐', style: TextStyle(fontSize: 60)),
            const SizedBox(height: 16),
            const Text(
              'Comment etait votre repas ?',
              style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold),
            ),
            const SizedBox(height: 8),
            Text(
              widget.restaurantName ?? '',
              style: const TextStyle(color: AppColors.textMuted),
            ),
            const SizedBox(height: 32),
            Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: List.generate(
                5,
                (i) => IconButton(
                  icon: Icon(
                    i < _rating ? Icons.star : Icons.star_border,
                    color: AppColors.gold,
                    size: 40,
                  ),
                  onPressed: () => setState(() => _rating = i + 1),
                ),
              ),
            ),
            const SizedBox(height: 24),
            TextField(
              controller: _commentCtrl,
              maxLines: 4,
              decoration: InputDecoration(
                labelText: context.tr('Votre commentaire (optionnel)'),
                alignLabelWithHint: true,
              ),
            ),
            const SizedBox(height: 24),
            SizedBox(
              width: double.infinity,
              child: ElevatedButton(
                onPressed: _sending ? null : _submit,
                child: _sending
                    ? const CircularProgressIndicator(color: Colors.white)
                    : const Text('Envoyer mon avis'),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
