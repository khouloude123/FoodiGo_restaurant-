class DriverProfile {
  final bool isOnline;
  final bool isAvailable;
  final DateTime? onlineSince;
  final DateTime? onlineDate;
  final int onlineSecondsToday;
  final double? latitude;
  final double? longitude;
  final String? vehicleType;
  final String? vehicleModel;
  final String? vehiclePlate;

  const DriverProfile({
    required this.isOnline,
    required this.isAvailable,
    required this.onlineSecondsToday,
    this.onlineSince,
    this.onlineDate,
    this.latitude,
    this.longitude,
    this.vehicleType,
    this.vehicleModel,
    this.vehiclePlate,
  });

  factory DriverProfile.fromJson(Map<String, dynamic> json) {
    final location = json['currentLocation'] is Map
        ? Map<String, dynamic>.from(json['currentLocation'] as Map)
        : const <String, dynamic>{};
    final vehicle = json['vehicleInfo'] is Map
        ? Map<String, dynamic>.from(json['vehicleInfo'] as Map)
        : const <String, dynamic>{};

    return DriverProfile(
      isOnline: json['isOnline'] == true,
      isAvailable: json['isAvailable'] != false,
      onlineSince: DateTime.tryParse('${json['onlineSince'] ?? ''}'),
      onlineDate: DateTime.tryParse('${json['onlineDate'] ?? ''}'),
      onlineSecondsToday: (json['onlineSecondsToday'] as num?)?.toInt() ?? 0,
      latitude: (location['lat'] as num?)?.toDouble(),
      longitude: (location['lng'] as num?)?.toDouble(),
      vehicleType: json['vehicleType']?.toString(),
      vehicleModel: vehicle['model']?.toString(),
      vehiclePlate: vehicle['plate']?.toString(),
    );
  }

  int get currentOnlineSeconds {
    final now = DateTime.now();
    final dayStart = DateTime(now.year, now.month, now.day);
    final localOnlineDate = onlineDate?.toLocal();
    final isToday =
        localOnlineDate != null &&
        localOnlineDate.year == now.year &&
        localOnlineDate.month == now.month &&
        localOnlineDate.day == now.day;
    final savedTodaySeconds = isToday ? onlineSecondsToday : 0;
    if (!isOnline || onlineSince == null) return savedTodaySeconds;
    final start = onlineSince!.isAfter(dayStart) ? onlineSince! : dayStart;
    return savedTodaySeconds + now.difference(start).inSeconds;
  }

  DriverProfile withAvailability(Map<String, dynamic> data) {
    return DriverProfile(
      isOnline: data['isOnline'] == true,
      isAvailable: isAvailable,
      onlineSince: DateTime.tryParse('${data['onlineSince'] ?? ''}'),
      onlineDate: DateTime.tryParse('${data['onlineDate'] ?? ''}'),
      onlineSecondsToday:
          (data['onlineSecondsToday'] as num?)?.toInt() ?? onlineSecondsToday,
      latitude: latitude,
      longitude: longitude,
      vehicleType: vehicleType,
      vehicleModel: vehicleModel,
      vehiclePlate: vehiclePlate,
    );
  }

  DriverProfile withLocation(double lat, double lng) {
    return DriverProfile(
      isOnline: isOnline,
      isAvailable: isAvailable,
      onlineSince: onlineSince,
      onlineDate: onlineDate,
      onlineSecondsToday: onlineSecondsToday,
      latitude: lat,
      longitude: lng,
      vehicleType: vehicleType,
      vehicleModel: vehicleModel,
      vehiclePlate: vehiclePlate,
    );
  }
}
