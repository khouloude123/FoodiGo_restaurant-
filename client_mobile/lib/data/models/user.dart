class UserAddress {
  final String id;
  final String label;
  final String street;
  final String city;
  final String? zip;
  final String? phone;

  const UserAddress({
    this.id = '',
    this.label = 'Domicile',
    required this.street,
    required this.city,
    this.zip,
    this.phone,
  });

  factory UserAddress.fromJson(Map<String, dynamic> json) => UserAddress(
    id: json['_id']?.toString() ?? '',
    label: json['label']?.toString() ?? 'Domicile',
    street: json['street']?.toString() ?? '',
    city: json['city']?.toString() ?? '',
    zip: json['zip']?.toString(),
    phone: json['phone']?.toString(),
  );

  Map<String, dynamic> toJson() => {
    if (id.isNotEmpty) '_id': id,
    'label': label,
    'street': street,
    'city': city,
    if (zip != null && zip!.isNotEmpty) 'zip': zip,
    if (phone != null && phone!.isNotEmpty) 'phone': phone,
  };
}

class User {
  final String id;
  final String firstName;
  final String lastName;
  final String email;
  final String role;
  final String? phone;
  final List<UserAddress> addresses;

  User({
    required this.id,
    required this.firstName,
    required this.lastName,
    required this.email,
    required this.role,
    this.phone,
    this.addresses = const [],
  });

  factory User.fromJson(Map<String, dynamic> json) {
    return User(
      id: json['_id'] ?? '',
      firstName: json['firstName'] ?? '',
      lastName: json['lastName'] ?? '',
      email: json['email'] ?? '',
      role: json['role'] ?? '',
      phone: json['phone'],
      addresses: (json['addresses'] as List<dynamic>? ?? [])
          .whereType<Map<String, dynamic>>()
          .map(UserAddress.fromJson)
          .toList(),
    );
  }
}
