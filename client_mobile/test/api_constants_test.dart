import 'package:client_mobile/core/constants/api_constants.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('Android emulator uses the host-machine API address by default', () {
    debugDefaultTargetPlatformOverride = TargetPlatform.android;
    try {
      expect(ApiConstants.baseUrl, 'http://10.0.2.2:5000/api/v1');
    } finally {
      debugDefaultTargetPlatformOverride = null;
    }
  });

  test('Android emulator resolves local image paths to the host machine', () {
    debugDefaultTargetPlatformOverride = TargetPlatform.android;
    try {
      expect(
        ApiConstants.imageUrl('/uploads/restaurant.png'),
        'http://10.0.2.2:5000/uploads/restaurant.png',
      );
    } finally {
      debugDefaultTargetPlatformOverride = null;
    }
  });
}
