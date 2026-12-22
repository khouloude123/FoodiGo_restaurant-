class Restaurant {
  final String id;
  final String name;
  final String? logo;
  final String? description;
  final String? city;
  final bool isOpen;
  final double rating;
  final double deliveryFee;

  Restaurant({
    required this.id, required this.name, this.logo, this.description,
    this.city, required this.isOpen, required this.rating, required this.deliveryFee,
  });

  factory Restaurant.fromJson(Map<String, dynamic> json) {
    return Restaurant(
      id: json['_id'] ?? '',
      name: json['name'] ?? '',
      logo: json['logo'],
      description: json['description'],
      city: json['address']?['city'],
      isOpen: json['isOpen'] ?? false,
      rating: (json['rating'] ?? 0).toDouble(),
      deliveryFee: (json['deliveryFee'] ?? 0).toDouble(),
    );
  }
}
