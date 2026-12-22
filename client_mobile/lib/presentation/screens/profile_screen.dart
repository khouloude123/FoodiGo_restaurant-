import 'package:flutter/material.dart' hide Text;
import 'package:provider/provider.dart';

import '../../core/l10n/app_translations.dart';
import '../../core/l10n/translated_text.dart';
import '../../core/theme/app_theme.dart';
import '../../data/models/user.dart';
import '../../logic/providers/auth_provider.dart';
import '../../logic/providers/language_provider.dart';

class ProfileScreen extends StatefulWidget {
  const ProfileScreen({super.key});

  @override
  State<ProfileScreen> createState() => _ProfileScreenState();
}

class _ProfileScreenState extends State<ProfileScreen> {
  final _firstNameController = TextEditingController();
  final _lastNameController = TextEditingController();
  final _phoneController = TextEditingController();
  List<UserAddress> _addresses = [];
  bool _saving = false;
  String? _loadedUserId;

  @override
  void dispose() {
    _firstNameController.dispose();
    _lastNameController.dispose();
    _phoneController.dispose();
    super.dispose();
  }

  void _syncUser(User user) {
    if (_loadedUserId == user.id) return;
    _loadedUserId = user.id;
    _firstNameController.text = user.firstName;
    _lastNameController.text = user.lastName;
    _phoneController.text = user.phone ?? '';
    _addresses = List.of(user.addresses);
  }

  Future<void> _editAddress({UserAddress? address, int? index}) async {
    final label = TextEditingController(
      text: address?.label ?? context.tr('Domicile'),
    );
    final street = TextEditingController(text: address?.street ?? '');
    final city = TextEditingController(text: address?.city ?? '');
    final zip = TextEditingController(text: address?.zip ?? '');
    final phone = TextEditingController(text: address?.phone ?? '');
    final formKey = GlobalKey<FormState>();

    final result = await showDialog<UserAddress>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: Text(
          context.tr(
            address == null ? 'Ajouter une adresse' : 'Modifier l’adresse',
          ),
        ),
        content: Form(
          key: formKey,
          child: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                TextFormField(
                  controller: label,
                  decoration: InputDecoration(
                    labelText: dialogContext.tr('Libellé (ex. Maison)'),
                  ),
                  validator: (value) => value == null || value.trim().isEmpty
                      ? dialogContext.tr('Le libellé est requis')
                      : null,
                ),
                TextFormField(
                  controller: street,
                  decoration: InputDecoration(
                    labelText: dialogContext.tr('Rue et numéro'),
                  ),
                  validator: (value) => value == null || value.trim().isEmpty
                      ? dialogContext.tr('La rue est requise')
                      : null,
                ),
                TextFormField(
                  controller: city,
                  decoration: InputDecoration(
                    labelText: dialogContext.tr('Ville'),
                  ),
                  validator: (value) => value == null || value.trim().isEmpty
                      ? dialogContext.tr('La ville est requise')
                      : null,
                ),
                TextFormField(
                  controller: zip,
                  decoration: InputDecoration(
                    labelText: dialogContext.tr('Code postal (facultatif)'),
                  ),
                  keyboardType: TextInputType.number,
                ),
                TextFormField(
                  controller: phone,
                  decoration: InputDecoration(
                    labelText: dialogContext.tr('Téléphone (facultatif)'),
                  ),
                  keyboardType: TextInputType.phone,
                ),
              ],
            ),
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(dialogContext),
            child: Text(dialogContext.tr('Annuler')),
          ),
          ElevatedButton(
            onPressed: () {
              if (!formKey.currentState!.validate()) return;
              Navigator.pop(
                dialogContext,
                UserAddress(
                  id: address?.id ?? '',
                  label: label.text.trim(),
                  street: street.text.trim(),
                  city: city.text.trim(),
                  zip: zip.text.trim(),
                  phone: phone.text.trim(),
                ),
              );
            },
            child: Text(dialogContext.tr('Enregistrer')),
          ),
        ],
      ),
    );

    label.dispose();
    street.dispose();
    city.dispose();
    zip.dispose();
    phone.dispose();
    if (result == null || !mounted) return;
    setState(() {
      if (index == null) {
        _addresses.add(result);
      } else {
        _addresses[index] = result;
      }
    });
  }

  Future<void> _save() async {
    if (_firstNameController.text.trim().isEmpty ||
        _lastNameController.text.trim().isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(context.tr('Le prénom et le nom sont obligatoires.')),
          backgroundColor: AppColors.danger,
        ),
      );
      return;
    }
    final auth = context.read<AuthProvider>();
    setState(() => _saving = true);
    final success = await auth.updateProfile(
      firstName: _firstNameController.text.trim(),
      lastName: _lastNameController.text.trim(),
      phone: _phoneController.text.trim(),
      addresses: _addresses.map((address) => address.toJson()).toList(),
    );
    if (!mounted) return;
    setState(() => _saving = false);
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(
          success
              ? context.tr('Profil mis à jour.')
              : auth.error ?? context.tr('Mise à jour impossible.'),
        ),
        backgroundColor: success ? AppColors.success : AppColors.danger,
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    context.watch<LanguageProvider>();
    final user = context.watch<AuthProvider>().user;
    if (user == null) {
      return Scaffold(
        body: Center(
          child: Text(context.tr('Connectez-vous pour voir votre profil.')),
        ),
      );
    }
    _syncUser(user);

    return Scaffold(
      appBar: AppBar(title: Text(context.tr('Mon profil'))),
      body: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          Container(
            padding: const EdgeInsets.all(20),
            decoration: BoxDecoration(
              color: AppColors.surface,
              borderRadius: BorderRadius.circular(20),
              border: Border.all(color: AppColors.border),
            ),
            child: Column(
              children: [
                CircleAvatar(
                  radius: 34,
                  backgroundColor: AppColors.primary.withValues(alpha: 0.1),
                  child: Text(
                    user.firstName.isEmpty
                        ? '👤'
                        : user.firstName[0].toUpperCase(),
                    style: const TextStyle(
                      fontSize: 26,
                      color: AppColors.primary,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                ),
                const SizedBox(height: 12),
                Text(
                  '${user.firstName} ${user.lastName}',
                  style: const TextStyle(
                    fontSize: 20,
                    fontWeight: FontWeight.bold,
                  ),
                ),
                Text(
                  user.email,
                  style: const TextStyle(color: AppColors.textMuted),
                ),
              ],
            ),
          ),
          const SizedBox(height: 20),
          Text(
            context.tr('Informations personnelles'),
            style: const TextStyle(fontSize: 17, fontWeight: FontWeight.bold),
          ),
          const SizedBox(height: 12),
          TextField(
            controller: _firstNameController,
            textCapitalization: TextCapitalization.words,
            decoration: InputDecoration(labelText: context.tr('Prénom')),
          ),
          const SizedBox(height: 12),
          TextField(
            controller: _lastNameController,
            textCapitalization: TextCapitalization.words,
            decoration: InputDecoration(labelText: context.tr('Nom')),
          ),
          const SizedBox(height: 12),
          TextField(
            controller: _phoneController,
            keyboardType: TextInputType.phone,
            decoration: InputDecoration(labelText: context.tr('Téléphone')),
          ),
          const SizedBox(height: 24),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                context.tr('Mes adresses'),
                style: const TextStyle(
                  fontSize: 17,
                  fontWeight: FontWeight.bold,
                ),
              ),
              TextButton.icon(
                onPressed: () => _editAddress(),
                icon: const Icon(Icons.add),
                label: Text(context.tr('Ajouter')),
              ),
            ],
          ),
          if (_addresses.isEmpty)
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 12),
              child: Text(
                context.tr(
                  'Aucune adresse enregistrée. Ajoutez-en une pour accélérer vos commandes.',
                ),
                style: const TextStyle(color: AppColors.textMuted),
              ),
            )
          else
            ..._addresses.asMap().entries.map((entry) {
              final address = entry.value;
              return Card(
                elevation: 0,
                margin: const EdgeInsets.only(bottom: 10),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(14),
                  side: const BorderSide(color: AppColors.border),
                ),
                child: ListTile(
                  leading: const CircleAvatar(
                    backgroundColor: AppColors.bgBody,
                    child: Icon(
                      Icons.location_on_outlined,
                      color: AppColors.primary,
                    ),
                  ),
                  title: Text(
                    address.label,
                    style: const TextStyle(fontWeight: FontWeight.bold),
                  ),
                  subtitle: Text(
                    '${address.street}, ${address.city}${address.zip?.isNotEmpty == true ? ' ${address.zip}' : ''}',
                  ),
                  trailing: PopupMenuButton<String>(
                    onSelected: (value) {
                      if (value == 'edit') {
                        _editAddress(address: address, index: entry.key);
                      } else {
                        setState(() => _addresses.removeAt(entry.key));
                      }
                    },
                    itemBuilder: (_) => [
                      PopupMenuItem(
                        value: 'edit',
                        child: Text(context.tr('Modifier')),
                      ),
                      PopupMenuItem(
                        value: 'delete',
                        child: Text(context.tr('Supprimer')),
                      ),
                    ],
                  ),
                ),
              );
            }),
          const SizedBox(height: 20),
          ElevatedButton.icon(
            onPressed: _saving ? null : _save,
            icon: _saving
                ? const SizedBox(
                    width: 18,
                    height: 18,
                    child: CircularProgressIndicator(
                      strokeWidth: 2,
                      color: Colors.white,
                    ),
                  )
                : const Icon(Icons.save_outlined),
            label: Text(
              _saving
                  ? context.tr('Enregistrement...')
                  : context.tr('Enregistrer les modifications'),
            ),
          ),
        ],
      ),
    );
  }
}
