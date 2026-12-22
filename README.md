# 🍔 FoodiGo

Plateforme de gestion de restaurants, commandes et livraisons.

## Structure
- `backend-api/` — API REST (Node.js, Express, MongoDB)
- `admin-dashboard/` — Dashboard Super Admin (React, Vite)
- `restaurant-dashboard/` — Dashboard Restaurant (React, Vite)
- `client-mobile/` — App Client (Flutter)
- `delivery-mobile/` — App Livreur (Flutter)
- `docs/` — Documentation

## Demarrage

### Backend
```bash
cd backend-api
copy .env.example .env
npm install
npm start
```
Configurez `MONGO_URI` et `JWT_SECRET` dans `.env`.

### Dashboard admin
```bash
cd admin-dashboard
npm install
npm run dev
```

### Dashboard restaurant
```bash
cd restaurant-dashboard
npm install
npm run dev
```

Les dashboards utilisent `VITE_API_URL` lorsqu'il est defini, sinon `http://localhost:5000/api/v1`.

### Applications Flutter

L'application livreur utilise `10.0.2.2` par défaut sur l'émulateur Android et
`localhost` sur le web et les plateformes desktop. Pour un téléphone physique,
indiquez l'adresse IP locale de l'ordinateur qui exécute le backend :

```bash
cd delivery_mobile
flutter run --dart-define=API_BASE_URL=http://<IP_LOCALE_PC>:5000/api/v1
```

En production, configurez `API_BASE_URL` avec l'URL HTTPS de l'API.

## Paiement et configuration de production

Le backend propose l'intégration Paymee en mode sandbox par défaut. Configurez
les variables `PAYMEE_*` dans `backend-api/.env`; le fournisseur ne sera pas
appelé tant que les identifiants et URL de callback ne sont pas configurés.
Consultez [docs/API.md](./docs/API.md) pour les endpoints et leur configuration.

En production, définissez un `JWT_SECRET` aléatoire d'au moins 32 caractères et
`CORS_ORIGINS` avec les origines exactes des applications web.

## Tests

```bash
cd backend-api
npm test
```

## Rôles
`super_admin` · `restaurant_owner` · `client` · `delivery_driver`
