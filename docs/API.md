# API - endpoints financiers et notifications

Toutes les routes sont sous `/api/v1`. Les routes protégées attendent
`Authorization: Bearer <JWT>`.

## Authentification client

| Méthode | Route | Fonction |
|---|---|---|
| POST | `/auth/register` | Créer un compte client immédiatement actif |
| POST | `/auth/login` | Se connecter |
| POST | `/auth/resend-activation` | Renvoyer le lien aux anciens comptes en attente |
| GET | `/auth/activate/:token` | Activer un ancien compte avec son lien |
| POST | `/auth/forgot-password` | Envoyer un code de récupération à l'adresse e-mail |
| POST | `/auth/reset-password` | Réinitialiser le mot de passe avec l'e-mail, le code et le nouveau mot de passe |

Les nouveaux comptes clients sont activés dès leur création et peuvent se
connecter sans vérification par e-mail. Les anciens comptes en attente peuvent
toujours utiliser leur lien d'activation, qui expire après 24 heures. Le code
de récupération expire après 10 minutes et est limité à 5 tentatives.

SMTP n'est requis que pour les e-mails de récupération de mot de passe et pour
les anciens comptes non activés. Pour ces anciens comptes, en développement
uniquement et sans SMTP, le renvoi retourne
`data.developmentActivationToken`; cette réponse n'est jamais incluse en
production.

Pour la récupération du mot de passe, le backend retourne
`data.developmentResetCode` uniquement en développement, uniquement si le
compte existe et si SMTP n'est pas configuré. Le code conserve sa durée de vie,
sa limite de tentatives et son stockage haché. En production, SMTP reste
obligatoire et le code n'est jamais retourné dans la réponse API.

## Admin (role `super_admin`)

| Méthode | Route | Fonction |
|---|---|---|
| GET | `/admin/payments?status=pending&page=1&limit=25` | Paiements des commandes et totaux payés |
| GET | `/admin/commissions?page=1&limit=25` | Commissions réglées et agrégats |
| GET | `/admin/transactions?page=1&limit=25` | Mouvements paginés des wallets restaurant |
| GET | `/admin/settings` | Paramètres de la plateforme |
| PUT | `/admin/settings` | Modifier `platformName`, `supportEmail`, `commissionRate` |
| GET | `/admin/recharges?status=pending` | Voir les demandes de recharge |
| PATCH | `/admin/recharges/:id/approve` | Confirmer le paiement reçu et créditer le wallet |
| PATCH | `/admin/recharges/:id/reject` | Refuser une demande en attente avec motif |
| POST | `/admin/notifications` | Envoyer une notification aux comptes actifs d’un groupe (`role`, `title`, `message`) |

Les rôles destinataires autorisés sont `client`, `restaurant_owner` et
`delivery_driver`. Le titre est limité à 120 caractères et le message à 1000.

Le taux de commission est appliqué au sous-total des commandes nouvellement
réglées. Le taux et les montants sont enregistrés pour chaque règlement.

Une recharge ne crédite pas le wallet à la soumission. L'administrateur doit
confirmer la réception du paiement et fournir une référence; cette confirmation
manuelle est enregistrée avec l'identité de l'admin. L'écriture wallet est
idempotente par demande afin qu'une reprise après erreur ne double pas le crédit.

## Restaurant owner (role `restaurant_owner`)

| Méthode | Route | Fonction |
|---|---|---|
| GET | `/owner/orders` | Consulter les commandes du restaurant |
| PATCH | `/owner/orders/:id/accept` | Accepter une commande en attente |
| PATCH | `/owner/orders/:id/reject` | Refuser une commande non payée |
| PATCH | `/owner/orders/:id/preparing` | Signaler le début de préparation |
| PATCH | `/owner/orders/:id/ready` | Signaler que la commande est prête |
| GET | `/owner/finance` | Soldes, transactions wallet et règlements/commissions |
| GET | `/owner/wallet/recharges` | Historique des demandes de recharge |
| POST | `/owner/wallet/recharges` | Soumettre une demande (`restaurantId`, `amount`, `note?`) |
| GET | `/notifications` | Notifications du compte |
| PATCH | `/notifications/:id/read` | Marquer une notification comme lue |
| PATCH | `/notifications/read-all` | Tout marquer comme lu |

À la création d'une commande, une notification est enregistrée pour le
restaurant concerné et les super-administrateurs. La page Notifications admin
et celle du restaurant se rafraîchissent automatiquement toutes les
30 secondes.

Le restaurant accepte ou refuse une commande en attente depuis sa page
Commandes. Le refus est bloqué si la commande est déjà payée ou si un paiement
en ligne est en cours. Après acceptation par le restaurant, le client reçoit
une notification et la commande devient éligible aux offres des livreurs. La
liste des commandes se rafraîchit automatiquement toutes les 30 secondes.

## Delivery driver (role `delivery_driver`)

| Méthode | Route | Fonction |
|---|---|---|
| GET | `/driver/me` | Profil livreur, disponibilité et dernière position |
| GET | `/driver/deliveries?includeCompleted=true` | Livraisons attribuées, y compris l’historique |
| GET | `/driver/missions/available` | Offre active destinée à ce livreur, après préparation de la commande |
| POST | `/driver/missions/:id/accept` | Accepter atomiquement l’offre active si le livreur est en ligne et disponible |
| POST | `/driver/missions/:id/reject` | Refuser l’offre et la transmettre au prochain livreur |
| PATCH | `/driver/availability` | Basculer le statut avec `{ "isOnline": true/false }` |
| PATCH | `/driver/location` | Enregistrer la position avec `{ "lat": 36.8, "lng": 10.1 }` |
| PATCH | `/driver/deliveries/:id/pick-up` | Confirmer le retrait au restaurant |
| PATCH | `/driver/deliveries/:id/on-the-way` | Signaler le départ vers le client |
| PATCH | `/driver/deliveries/:id/delivered` | Confirmer la livraison |

La position GPS n’est acceptée que lorsque le livreur est en ligne. L’application
ne la publie qu’après autorisation de localisation et pendant une session en
ligne. Le restaurant doit accepter la commande puis la marquer prête. Le serveur
propose alors la mission à un livreur disponible à la fois, en choisissant le
plus proche du restaurant d’après les positions GPS; si une position manque, il
utilise l’ancienneté de connexion comme départage. Le livreur dispose de
30 secondes pour répondre. Un refus, une expiration ou le passage hors ligne
transmet l’offre au suivant. Après épuisement des livreurs disponibles, la
commande reste en attente, l’administration et le restaurant sont notifiés, et
la recherche reprend à l’arrivée d’un livreur disponible ou au cycle suivant.

Chaque offre, acceptation, refus et expiration est conservé dans `DriverOffer`;
les cycles de recherche sans livreur sont ajoutés à l’historique de commande.
L’acceptation réserve le livreur sans remplacer le statut de préparation du
restaurant et confirme la livraison au client. Les commandes en paiement en
ligne ne sont proposées qu’après confirmation du paiement. L’application
actualise les offres et notifications intégrées toutes les 5 secondes; aucune
notification push système n’est configurée. L’attribution est protégée contre
les doubles acceptations.

## Client / paiement Paymee

| Méthode | Route | Fonction |
|---|---|---|
| POST | `/payments/orders/:orderId/paymee` | Créer ou reprendre une session Paymee pour sa commande |
| GET | `/payments/:paymentId/verify` | Vérifier le paiement côté serveur |
| POST | `/payments/paymee/webhook` | Callback Paymee, toujours revérifié côté serveur |

Le callback Paymee n'est jamais considéré comme une preuve de paiement à lui
seul. Le serveur vérifie le token auprès de Paymee avant de marquer la commande
payée. Les réponses d'état sont `paid`, `pending` ou `processing`.

## Configuration Paymee

Configurer les variables `PAYMEE_API_TOKEN`, `PAYMEE_VENDOR_ID`,
`PAYMEE_API_BASE_URL`, `PAYMEE_RETURN_URL`, `PAYMEE_CANCEL_URL` et
`PAYMEE_WEBHOOK_URL` dans l'environnement du backend. Le défaut d'URL est le
bac à sable Paymee. Les identifiants marchands ne doivent jamais être commités.

Configurer également `CORS_ORIGINS` avec les origines exactes des dashboards en
production. L'environnement de développement autorise localhost.
