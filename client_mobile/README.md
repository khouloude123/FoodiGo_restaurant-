# FoodiGo Client (Flutter)

The client app supports account login, restaurant and menu discovery, search and
filters, favorites, cart checkout, order tracking, reviews, notifications, and
saved delivery addresses.

## Run locally

Install Flutter dependencies and start the backend API first:

```powershell
flutter pub get
flutter run
```

Android emulator builds use `10.0.2.2` to reach the host machine by default.
For iOS simulator or Flutter web, the default is `http://localhost:5000/api/v1`.
For a physical device, set `API_BASE_URL` to a backend address reachable from
that device, for example:

```powershell
flutter run --dart-define=API_BASE_URL=http://192.168.1.10:5000/api/v1
```

Replace the example address with the computer's LAN IP. Android debug/profile
builds allow local HTTP for development; production must use HTTPS.
Production must use HTTPS. Do not commit credentials or production secrets.

Password recovery sends a one-time code by e-mail. Configure `SMTP_HOST`,
`SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, and optionally `SMTP_FROM` in the
backend's local `.env` before using it.

New client accounts require e-mail activation before login. Configure
`API_PUBLIC_URL` in the backend for activation links; in local development it
defaults to the API host from the registration request.

## Payments

The checkout can use cash on delivery or Paymee online payment. Online payment
creates the order through the backend, opens the Paymee checkout page, then
requires server-side verification from the order tracking screen. Configure and
test Paymee sandbox credentials and callback URLs in the backend before using
this option. No live payment has been verified as part of this client change.

Notifications are loaded from the authenticated backend inbox when opened or
refreshed; they are not push notifications.

## Checks

```powershell
flutter analyze
flutter test
```
