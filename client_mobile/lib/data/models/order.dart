class Product {
  final String id;
  final String name;
  final String? description;
  final double price;
  final String? image;
  final String categoryName;

  Product({
    required this.id, required this.name, this.description,
    required this.price, this.image, required this.categoryName,
  });

  factory Product.fromJson(Map<String, dynamic> json, String categoryName) {
    return Product(
      id: json['_id'] ?? '',
      name: json['name'] ?? '',
      description: json['description'],
      price: (json['price'] ?? 0).toDouble(),
      image: json['image'],
      categoryName: categoryName,
    );
  }
}

class CartItem {
  final Product product;
  int quantity;

  CartItem({required this.product, this.quantity = 1});

  double get subtotal => product.price * quantity;
}

class Order {
  final String id;
  final String orderNumber;
  final double total;
  final String status;
  final DateTime createdAt;
  final String? restaurantName;
  final String paymentMethod;
  final String paymentStatus;

  Order({
    required this.id, required this.orderNumber, required this.total,
    required this.status, required this.createdAt, this.restaurantName,
    this.paymentMethod = 'cash_on_delivery',
    this.paymentStatus = 'pending',
  });

  factory Order.fromJson(Map<String, dynamic> json) {
    return Order(
      id: json['_id'] ?? '',
      orderNumber: json['orderNumber'] ?? '',
      total: (json['total'] ?? 0).toDouble(),
      status: json['status'] ?? 'pending',
      createdAt: DateTime.tryParse(json['createdAt'] ?? '') ?? DateTime.now(),
      restaurantName: json['restaurant']?['name'],
      paymentMethod: json['paymentMethod'] ?? 'cash_on_delivery',
      paymentStatus: json['paymentStatus'] ?? 'pending',
    );
  }
}
