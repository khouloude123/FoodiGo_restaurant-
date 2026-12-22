# Rapport d'audit - FoodiGo

Date: 2026-11-18

## Architecture actuelle

- Backend Node.js / Express / MongoDB dans `backend-api/`
- Dashboard Super Admin React / Vite dans `admin-dashboard/`
- Dashboard proprietaire restaurant React / Vite dans `restaurant-dashboard/`
- Dossiers Flutter client et livreur presents mais vides (fichiers `.gitkeep` seulement)
- Les applications presentes communiquent avec l'API sur `/api/v1`

## Technologies

- Express 4, Mongoose 8, JWT, bcryptjs, multer, helmet, CORS
- React 19, React Router 7, Axios, Vite
- MongoDB local ou distant via `MONGO_URI`
- Newman pour les collections Postman

## Fonctionnalites presentes

- Authentification JWT et controle des roles
- Gestion admin des clients, restaurants, livreurs, commandes et wallets
- Gestion restaurant des restaurants, categories, produits, commandes, promotions et wallet
- Avis, reclamations, favoris et notifications cote backend
- Paiement a la livraison et champs initiaux de paiement en ligne
- Upload local des images
- Pages Admin ajoutees pour paiements, commissions, transactions, notifications et parametres
- Page restaurant ajoutee pour notifications et details financiers
- Demandes de recharge disponibles pour le propriétaire, avec validation manuelle et crédit idempotent par l'admin
- Integration Paymee ajoutee avec verification serveur du paiement et protection contre les doubles sessions par commande
- Commission configurable cote admin, enregistree par commande lors du reglement

## Bugs initialement detectes

- `restaurant-dashboard/src/App.jsx` importe une page avis inexistante, ce qui bloque le build
- Les applications Flutter restent des squelettes sans code fonctionnel
- L'integration Paymee requiert encore des identifiants marchand et des URL de callback publics; aucun paiement réel n'a ete execute
- La passerelle Paymee n'a pas ete testee en sandbox dans cette session
- Les tests automatisés couvrent les calculs financiers, mais pas les parcours complets avec MongoDB et Paymee
- La documentation des nouvelles routes est dans `docs/API.md`

## Securite

- Les routes sensibles utilisent JWT, verification du role et verification du compte actif
- Le secret JWT doit etre remplace par une valeur robuste en production; le serveur refuse maintenant un secret faible
- CORS est restreint aux origines de `CORS_ORIGINS` en production; localhost est autorise en developpement
- L'environnement frontend doit etre limite aux origines autorisees
- Les paiements online sont revérifiés côté serveur; les remboursements restent manuels et aucun endpoint de remboursement n'est configure
- Les recharges dépendent d'une vérification manuelle et d'une référence saisie par un administrateur; aucun rapprochement automatique n'est en place
- Les opérations financières doivent encore être validées en intégration et avec le prestataire avant production

## Priorites

1. Configurer les secrets et callbacks Paymee, puis effectuer un test sandbox de paiement et de notification
2. Ajouter des tests d'integration pour les parcours commande, paiement, commission et livraison
3. Créer les applications Flutter client et livreur
4. Configurer Firebase si les notifications push sont requises
5. Ajouter un flux de remboursement et la reconciliation des paiements
