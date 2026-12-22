import 'package:flutter/material.dart';

import '../../core/theme/app_theme.dart';

class DashboardStatCard extends StatelessWidget {
  final IconData icon;
  final String title;
  final String value;
  final String caption;
  final bool dark;

  const DashboardStatCard({
    super.key,
    required this.icon,
    required this.title,
    required this.value,
    required this.caption,
    this.dark = false,
  });

  @override
  Widget build(BuildContext context) {
    final foreground = dark ? Colors.white : AppColors.textMain;
    return Container(
      height: 104,
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: dark ? AppColors.cardDark : AppColors.surface,
        borderRadius: BorderRadius.circular(18),
        border: dark ? null : Border.all(color: AppColors.border),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.045),
            blurRadius: 12,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Stack(
        children: [
          Positioned.fill(
            child: CustomPaint(
              painter: _GoldCornerPainter(
                color: AppColors.primary.withValues(alpha: dark ? 0.35 : 0.17),
              ),
            ),
          ),
          Row(
            children: [
              Container(
                width: 43,
                height: 43,
                decoration: BoxDecoration(
                  color: AppColors.primary.withValues(alpha: 0.15),
                  borderRadius: BorderRadius.circular(14),
                ),
                child: Icon(icon, color: AppColors.primaryDark, size: 23),
              ),
              const SizedBox(width: 11),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Text(
                      value,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(
                        color: foreground,
                        fontSize: 20,
                        fontWeight: FontWeight.w900,
                        letterSpacing: -0.5,
                      ),
                    ),
                    const SizedBox(height: 1),
                    Text(
                      title,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(
                        color: foreground,
                        fontSize: 11,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    const SizedBox(height: 3),
                    Text(
                      caption,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(
                        color: dark ? Colors.white70 : AppColors.textMuted,
                        fontSize: 9,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class DashboardSection extends StatelessWidget {
  final String title;
  final IconData icon;
  final Widget child;
  final Widget? trailing;

  const DashboardSection({
    super.key,
    required this.title,
    required this.icon,
    required this.child,
    this.trailing,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: BoxDecoration(
        color: AppColors.surface,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: AppColors.border),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.035),
            blurRadius: 10,
            offset: const Offset(0, 3),
          ),
        ],
      ),
      child: Column(
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(15, 13, 14, 12),
            child: Row(
              children: [
                Icon(icon, color: AppColors.primaryDark, size: 19),
                const SizedBox(width: 9),
                Expanded(
                  child: Text(
                    title,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(
                      fontSize: 13,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                ),
                ?trailing,
              ],
            ),
          ),
          const Divider(height: 1, color: AppColors.border),
          child,
        ],
      ),
    );
  }
}

class PositionMapCard extends StatelessWidget {
  final bool isOnline;
  final double? latitude;
  final double? longitude;
  final String? locationError;
  final VoidCallback? onEnableLocation;
  final VoidCallback? onRefresh;

  const PositionMapCard({
    super.key,
    required this.isOnline,
    required this.latitude,
    required this.longitude,
    this.locationError,
    this.onEnableLocation,
    this.onRefresh,
  });

  @override
  Widget build(BuildContext context) {
    final hasLocation = latitude != null && longitude != null;
    return DashboardSection(
      title: 'Ma position en temps réel',
      icon: Icons.location_on_rounded,
      trailing: Container(
        padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 5),
        decoration: BoxDecoration(
          color: isOnline
              ? AppColors.success.withValues(alpha: 0.12)
              : AppColors.surfaceLight,
          borderRadius: BorderRadius.circular(12),
        ),
        child: Row(
          children: [
            Icon(
              Icons.circle,
              size: 8,
              color: isOnline ? AppColors.success : AppColors.textMuted,
            ),
            const SizedBox(width: 5),
            Text(
              isOnline ? 'LIVE' : 'HORS LIGNE',
              style: TextStyle(
                color: isOnline ? AppColors.success : AppColors.textMuted,
                fontSize: 9,
                fontWeight: FontWeight.w800,
              ),
            ),
          ],
        ),
      ),
      child: Column(
        children: [
          SizedBox(
            height: 245,
            child: Stack(
              fit: StackFit.expand,
              children: [
                CustomPaint(
                  painter: _CityMapPainter(
                    hasLocation: hasLocation,
                    latitude: latitude,
                    longitude: longitude,
                  ),
                ),
                Positioned(
                  left: 18,
                  bottom: 14,
                  child: _mapTag(
                    hasLocation
                        ? '${latitude!.toStringAsFixed(4)}, ${longitude!.toStringAsFixed(4)}'
                        : 'Position non disponible',
                    Icons.my_location_rounded,
                  ),
                ),
                Positioned(
                  right: 12,
                  bottom: 14,
                  child: Material(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(11),
                    child: Column(
                      children: [
                        IconButton(
                          tooltip: 'Actualiser la position',
                          visualDensity: VisualDensity.compact,
                          onPressed: onRefresh,
                          icon: const Icon(Icons.my_location_rounded, size: 18),
                        ),
                      ],
                    ),
                  ),
                ),
                if (!hasLocation)
                  Center(
                    child: Container(
                      margin: const EdgeInsets.symmetric(horizontal: 24),
                      padding: const EdgeInsets.symmetric(
                        horizontal: 13,
                        vertical: 10,
                      ),
                      decoration: BoxDecoration(
                        color: Colors.white.withValues(alpha: 0.95),
                        borderRadius: BorderRadius.circular(12),
                        boxShadow: [
                          BoxShadow(
                            color: Colors.black.withValues(alpha: 0.12),
                            blurRadius: 12,
                          ),
                        ],
                      ),
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Text(
                            locationError ??
                                (isOnline
                                    ? 'En attente de votre position GPS…'
                                    : 'Passez en ligne pour partager votre position'),
                            textAlign: TextAlign.center,
                            style: const TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                          if (!isOnline && onEnableLocation != null) ...[
                            const SizedBox(height: 7),
                            TextButton(
                              onPressed: onEnableLocation,
                              style: TextButton.styleFrom(
                                foregroundColor: AppColors.primaryDark,
                                visualDensity: VisualDensity.compact,
                              ),
                              child: const Text('Activer ma position'),
                            ),
                          ],
                        ],
                      ),
                    ),
                  ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _mapTag(String label, IconData icon) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 6),
      decoration: BoxDecoration(
        color: Colors.white.withValues(alpha: 0.94),
        borderRadius: BorderRadius.circular(12),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 14, color: AppColors.textMain),
          const SizedBox(width: 5),
          Text(
            label,
            style: const TextStyle(fontSize: 9, fontWeight: FontWeight.w700),
          ),
        ],
      ),
    );
  }
}

class _GoldCornerPainter extends CustomPainter {
  final Color color;

  const _GoldCornerPainter({required this.color});

  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()
      ..color = color
      ..style = PaintingStyle.stroke
      ..strokeWidth = 5
      ..strokeCap = StrokeCap.round;
    final path = Path()
      ..moveTo(size.width * 0.73, size.height + 5)
      ..quadraticBezierTo(
        size.width * 0.91,
        size.height * 0.63,
        size.width + 8,
        size.height * 0.25,
      );
    canvas.drawPath(path, paint);
  }

  @override
  bool shouldRepaint(covariant _GoldCornerPainter oldDelegate) =>
      oldDelegate.color != color;
}

class _CityMapPainter extends CustomPainter {
  final bool hasLocation;
  final double? latitude;
  final double? longitude;

  const _CityMapPainter({
    required this.hasLocation,
    required this.latitude,
    required this.longitude,
  });

  @override
  void paint(Canvas canvas, Size size) {
    final background = Paint()..color = const Color(0xFFEDE9DF);
    canvas.drawRect(Offset.zero & size, background);

    final parkPaint = Paint()..color = const Color(0xFFD8E5CC);
    canvas.drawRRect(
      RRect.fromRectAndRadius(
        Rect.fromLTWH(size.width * 0.08, size.height * 0.15, 72, 42),
        const Radius.circular(8),
      ),
      parkPaint,
    );
    canvas.drawRRect(
      RRect.fromRectAndRadius(
        Rect.fromLTWH(size.width * 0.65, size.height * 0.62, 88, 52),
        const Radius.circular(8),
      ),
      parkPaint,
    );

    final blockPaint = Paint()
      ..color = const Color(0xFFD9D3C7)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 0.8;
    for (var row = 0; row < 7; row++) {
      for (var column = 0; column < 10; column++) {
        final left = column * size.width / 8 - 7;
        final top = row * size.height / 5 - 8;
        final width = 25.0 + (row + column) % 4 * 5;
        final height = 13.0 + (row * 2 + column) % 3 * 5;
        canvas.drawRRect(
          RRect.fromRectAndRadius(
            Rect.fromLTWH(left, top, width, height),
            const Radius.circular(2),
          ),
          blockPaint,
        );
      }
    }

    final roadPaint = Paint()
      ..color = Colors.white
      ..style = PaintingStyle.stroke
      ..strokeWidth = 6;
    final roadCenterPaint = Paint()
      ..color = const Color(0xFFFFC85A)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.4;
    for (var index = -1; index < 5; index++) {
      final path = Path()
        ..moveTo(size.width * (index * 0.29), 0)
        ..cubicTo(
          size.width * (index * 0.31 + 0.14),
          size.height * 0.34,
          size.width * (index * 0.26 + 0.21),
          size.height * 0.61,
          size.width * (index * 0.28 + 0.31),
          size.height,
        );
      canvas.drawPath(path, roadPaint);
      canvas.drawPath(path, roadCenterPaint);
    }
    for (var index = 0; index < 4; index++) {
      final path = Path()
        ..moveTo(0, size.height * (0.18 + index * 0.25))
        ..cubicTo(
          size.width * 0.32,
          size.height * (0.13 + index * 0.25),
          size.width * 0.65,
          size.height * (0.25 + index * 0.21),
          size.width,
          size.height * (0.17 + index * 0.23),
        );
      canvas.drawPath(path, roadPaint);
      canvas.drawPath(path, roadCenterPaint);
    }

    if (hasLocation) {
      final x = (0.12 + ((longitude! - 7.5) / 4.1).clamp(0, 1) * 0.72)
          .toDouble();
      final y = (0.15 + ((37.5 - latitude!) / 7.3).clamp(0, 1) * 0.66)
          .toDouble();
      final current = Offset(size.width * x, size.height * y);
      canvas.drawCircle(
        current,
        24,
        Paint()..color = AppColors.primary.withValues(alpha: 0.24),
      );
      canvas.drawCircle(current, 15, Paint()..color = AppColors.primary);
      canvas.drawCircle(current, 12, Paint()..color = const Color(0xFF191919));
      canvas.drawCircle(current, 4, Paint()..color = Colors.white);
    }
  }

  @override
  bool shouldRepaint(covariant _CityMapPainter oldDelegate) =>
      oldDelegate.hasLocation != hasLocation ||
      oldDelegate.latitude != latitude ||
      oldDelegate.longitude != longitude;
}
