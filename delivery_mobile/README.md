# GoFast - espace livreur

Application Flutter livreur FoodiGo, avec un tableau de bord adapte au design
GoFast : missions, position GPS, gains calcules a partir des frais de livraison,
historique, notifications, profil et disponibilite.

## Demarrer

Lancer d'abord l'API depuis `backend-api` :

```powershell
npm install
npm start
```

Puis lancer l'application web :

```powershell
cd delivery_mobile
flutter pub get
flutter run -d chrome
```

Pour l'emulateur Android, configurer l'adresse de l'API sur l'hote de
l'emulateur :

```powershell
flutter run --dart-define=API_BASE_URL=http://10.0.2.2:5000/api/v1
```

Sur un appareil physique, remplacer `10.0.2.2` par l'adresse IP locale du
serveur backend. Utiliser HTTPS en production.

Le livreur doit autoriser la localisation pour passer en ligne. Sa position
n'est envoyee qu'a l'API FoodiGo pendant qu'il est en ligne.

## Donnees affichees

- Les missions et leur progression viennent de l'API livreur.
- Une commande apparaît au livreur dès sa création (après paiement confirmé
  pour le paiement en ligne). Son acceptation lui attribue la mission; le retrait
  reste possible quand le restaurant a préparé la commande.
- L'historique et les statistiques quotidiennes utilisent les dates et frais de
  livraison des commandes.
- Le serveur ne fournit pas encore de note ou de revenus nets du livreur; la
  note reste donc indisponible et les montants sont identifies comme frais de
  livraison.
- Les endpoints livreur ajoutes sont documentes dans [`docs/API.md`](../docs/API.md).
