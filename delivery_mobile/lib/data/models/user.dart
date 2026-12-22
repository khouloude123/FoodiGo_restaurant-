class User {
  final String id;
  final String firstName;
  final String lastName;
  final String email;
  final String role;
  final String? phone;

  User({required this.id, required this.firstName, required this.lastName, required this.email, required this.role, this.phone});

  factory User.fromJson(Map<String, dynamic> json) {
    return User(
      id: json['_id'] ?? '',
      firstName: json['firstName'] ?? '',
      lastName: json['lastName'] ?? '',
      email: json['email'] ?? '',
      role: json['role'] ?? '',
      phone: json['phone'],
    );
  }
}
