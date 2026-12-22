# FoodiGo — Cahier des charges fonctionnel

> **Périmètre du document :** état fonctionnel déduit du code du projet. Les
> éléments signalés comme limites ne sont pas présentés comme des fonctions
> déjà livrées.

## 1. Présentation du projet

FoodiGo est une plateforme de commande et de livraison de repas. Elle relie les
clients, les restaurants, les livreurs et l'administration au moyen d'une API
partagée.

Le projet comprend quatre applications :

| Application | Technologie | Utilisateur principal |
|---|---|---|
| `admin-dashboard/` | React / Vite | Super-administrateur |
| `restaurant-dashboard/` | React / Vite | Propriétaire de restaurant |
| `client_mobile/` | Flutter | Client |
| `delivery_mobile/` | Flutter | Livreur |

Le backend est une API REST Node.js/Express utilisant MongoDB et Mongoose. Ses
routes sont préfixées par `/api/v1`.

## 2. Objectifs

- Permettre au client de découvrir les restaurants et leurs menus, puis de
  passer et suivre des commandes.
- Permettre au propriétaire de gérer ses restaurants, produits et commandes.
- Permettre aux livreurs de recevoir des missions et de mettre à jour leur
  progression.
- Permettre à l'administration de gérer les comptes, restaurants, livreurs,
  commandes, finances et réclamations.
- Centraliser les données et le contrôle des rôles dans l'API commune.

## 3. Parties prenantes et rôles

| Rôle | Responsabilités principales | Création du compte |
|---|---|---|
| Client (`client`) | Profil, adresses, favoris, commandes et avis | Inscription publique |
| Propriétaire (`restaurant_owner`) | Restaurants, menus, commandes et finances restaurant | Compte provisionné par l'administration |
| Livreur (`delivery_driver`) | Disponibilité, missions, position et livraison | Compte créé par l'administration |
| Super-administrateur (`super_admin`) | Administration globale de la plateforme | Compte administratif |
| Paymee | Fournisseur externe de paiement | Service externe, pas un rôle utilisateur FoodiGo |

L'inscription publique crée uniquement des comptes client. L'accès aux
opérations protégées dépend du rôle et de l'état actif du compte.

## 4. Périmètre fonctionnel

### 4.1 Fonctions communes

- **COMM-01 — Authentification :** connexion par e-mail et mot de passe.
- **COMM-02 — Session :** l'API délivre un jeton d'accès; les applications
  mobiles le conservent pour leurs requêtes authentifiées.
- **COMM-03 — Profil :** consulter et modifier les informations du compte
  connecté; modifier son mot de passe.
- **COMM-04 — Récupération du compte :** demander et effectuer la réinitialisation
  du mot de passe; les routes d'activation/réémission sont également prévues.
- **COMM-05 — Autorisations :** réserver chaque groupe de routes au rôle
  correspondant et refuser les comptes inactifs ou bloqués.
- **COMM-06 — Notifications :** enregistrer les notifications dans la base,
  les consulter et marquer une notification ou toutes les notifications comme
  lues lorsque l'interface le permet.

### 4.2 Application client

| ID | Exigence fonctionnelle |
|---|---|
| CLI-01 | Parcourir les restaurants publics et consulter le détail et le menu d'un restaurant. |
| CLI-02 | Créer un compte client, se connecter, modifier son profil et gérer ses adresses enregistrées. |
| CLI-03 | Ajouter ou retirer des restaurants des favoris. |
| CLI-04 | Construire un panier en regroupant les produits par restaurant. |
| CLI-05 | Envoyer une commande pour chaque restaurant représenté dans le panier. |
| CLI-06 | Consulter la liste des commandes et le détail d'une commande appartenant au client. |
| CLI-07 | Actualiser périodiquement le statut d'une commande et consulter son historique disponible. |
| CLI-08 | Demander l'annulation d'une commande lorsque les règles backend l'autorisent. |
| CLI-09 | Déposer un avis sur une commande selon les règles de l'API. |
| CLI-10 | Consulter et gérer les notifications depuis les écrans prévus. |
| CLI-11 | Choisir la langue de l'interface parmi les choix implémentés. |

### 4.3 Application propriétaire de restaurant

| ID | Exigence fonctionnelle |
|---|---|
| RES-01 | Se connecter avec un compte propriétaire actif et consulter le tableau de bord. |
| RES-02 | Consulter, créer et modifier les restaurants associés au propriétaire. |
| RES-03 | Modifier le profil, les horaires et l'état ouvert/fermé du restaurant. |
| RES-04 | Créer, modifier et supprimer les catégories et les produits du restaurant. |
| RES-05 | Modifier la disponibilité d'un produit. |
| RES-06 | Consulter les commandes associées aux restaurants du propriétaire. |
| RES-07 | Accepter ou refuser une commande lorsque sa transition est autorisée. |
| RES-08 | Faire progresser une commande acceptée vers `preparing`, puis `ready`. |
| RES-09 | Créer, modifier et supprimer des promotions. |
| RES-10 | Consulter les avis et les notifications disponibles. |
| RES-11 | Consulter les informations financières, le wallet et ses transactions. |
| RES-12 | Créer une demande de recharge ou de retrait et consulter ses demandes. |

### 4.4 Application livreur

| ID | Exigence fonctionnelle |
|---|---|
| LIV-01 | Se connecter avec un compte livreur actif. |
| LIV-02 | Passer en ligne ou hors ligne et consulter son profil de livreur. |
| LIV-03 | Envoyer les coordonnées GPS pendant l'activité en ligne lorsque les permissions sont accordées. |
| LIV-04 | Consulter les missions proposées et ses livraisons. |
| LIV-05 | Recevoir les offres à partir de l'acceptation restaurant, puis accepter une offre active et non expirée ou la refuser. |
| LIV-06 | Mettre à jour la livraison : retrait au restaurant (uniquement quand la commande est prête), départ vers le client, livraison terminée. |
| LIV-07 | Consulter les notifications, l'historique de toutes les offres (acceptées, refusées ou expirées) et les indicateurs de gains affichés. |

### 4.5 Application d'administration

| ID | Exigence fonctionnelle |
|---|---|
| ADM-01 | Se connecter comme super-administrateur et consulter les indicateurs généraux. |
| ADM-02 | Consulter les clients et modifier leur état. |
| ADM-03 | Créer, modifier, consulter, supprimer, approuver, refuser ou bloquer des restaurants selon les opérations disponibles. |
| ADM-04 | Consulter les propriétaires de restaurants et gérer leurs rattachements aux restaurants. |
| ADM-05 | Créer, modifier, consulter, supprimer et désactiver des livreurs. |
| ADM-06 | Consulter les commandes et leur détail. |
| ADM-07 | Affecter manuellement un livreur actif et disponible à une commande `ready`. |
| ADM-08 | Consulter les réclamations et modifier leur état ou leur réponse. |
| ADM-09 | Consulter wallets, paiements, commissions, transactions et demandes de recharge. |
| ADM-10 | Approuver ou rejeter une demande de recharge. |
| ADM-11 | Consulter et mettre à jour les paramètres de la plateforme. |
| ADM-12 | Envoyer une notification de groupe. |

## 5. Règles de gestion constatées

1. Une commande est liée à **un seul restaurant**. Un panier multi-restaurant
   est envoyé sous forme de commandes indépendantes.
2. Le backend recharge les produits depuis la base et recalcule les prix et les
   montants lors de la création d'une commande; le montant reçu du client
   n'est pas la source de vérité.
3. La commande est créée avec le paiement à la livraison par défaut si
   `paymentMethod` n'est pas transmis.
4. Le traitement restaurant suit les états autorisés par le backend; dès
   l'acceptation, la commande peut être proposée automatiquement aux livreurs
   pendant les états `accepted`, `preparing` et `ready`.
5. L'attribution automatique sélectionne des livreurs éligibles et crée une
   offre temporaire, notifiée dans l'application. Une offre expire après
   30 secondes; le processus peut retenter l'attribution lorsqu'aucun livreur
   n'est disponible. Le retrait reste bloqué tant que la commande n'est pas
   `ready`; le livreur affecté reçoit alors une notification.
6. L'affectation manuelle par l'administration exige une commande prête et un
   livreur actif et disponible; la réservation du livreur et l'affectation
   utilisent des mises à jour contrôlées pour éviter les conflits.
7. Le livreur met à jour les étapes de livraison via l'API. Le backend vérifie
   l'affectation, l'ordre des transitions et les conditions de paiement avant
   de finaliser une commande.
8. L'annulation client peut être refusée si la commande est déjà payée ou si
   un paiement en ligne est en cours de vérification.
9. Les sous-documents (adresses, lignes de commande, historiques et
   transactions wallet) sont intégrés dans leurs documents MongoDB. Les
   `ObjectId` référencés ne constituent pas des clés étrangères SQL.
10. Les rôles sont des valeurs de rôle sur le compte; le modèle ne définit pas
    une hiérarchie d'héritage entre les utilisateurs.

## 6. Paiement et livraison — limites à connaître

- Le backend intègre la création et la vérification d'un paiement Paymee, y
  compris la revérification du résultat auprès du fournisseur.
- Le panier client actuel ne présente pas de choix de paiement en ligne et ne
  transmet pas `paymentMethod`; le parcours Paymee concerne donc une commande
  déjà créée avec le mode `online`.
- Le client actualise le statut de la commande, mais l'API de suivi client ne
  fournit pas la position GPS du livreur. Le suivi cartographique client en
  temps réel n'est donc pas inclus dans le périmètre livré.
- Les notifications sont persistées et consultables dans les applications;
  aucune notification push système n'est configurée dans le code examiné.
- L'application livreur affiche des gains calculés à partir des frais de
  livraison des commandes terminées. Aucun wallet ou paiement de salaire
  livreur n'est modélisé dans le backend.
- La soumission des réclamations existe côté API; aucune interface client de
  réclamation n'est actuellement reliée.

## 7. Données principales

Les principales collections MongoDB liées au périmètre sont `User`,
`Restaurant`, `Category`, `Product`, `Order`, `Driver`, `DriverOffer`,
`Payment`, `Favorite`, `Review`, `Claim`, `Promotion`, `Notification`,
`Wallet`, `RechargeRequest`, `Commission` et `PlatformSettings`.

Les montants, états et relations détaillés figurent dans les modèles backend.
Les comptes réels, secrets d'environnement et données d'une base de production
ne sont pas inclus dans ce document.

## 8. Exigences de qualité et sécurité observables

- L'API est versionnée sous `/api/v1`.
- Les routes privées appliquent authentification, contrôle d'état du compte et
  autorisation par rôle.
- Les mots de passe sont hachés côté serveur et exclus des réponses JSON
  utilisateur.
- Les données de commande et de livraison sont limitées par propriétaire,
  client ou livreur connecté selon la route.
- La validation des entrées est appliquée aux routes qui en déclarent une;
  les règles métier sensibles (prix, transitions, affectation et paiement)
  sont revérifiées côté serveur.
- Les exigences de disponibilité, temps de réponse, sauvegarde, chiffrement en
  transit et rétention des données doivent être fixées et vérifiées pour le
  déploiement; elles ne peuvent pas être confirmées à partir du seul code
  source.

## 9. Critères d'acceptation principaux

- Un visiteur peut créer un compte client; un compte client ne peut pas
  accéder aux routes réservées aux autres rôles.
- Une commande contenant des produits d'un restaurant différent ou indisponible
  est rejetée; les prix retournés sont recalculés par le serveur.
- Un panier réparti sur plusieurs restaurants produit une commande distincte
  pour chaque restaurant.
- Un propriétaire ne consulte et ne modifie que les restaurants et commandes
  associés à son compte.
- Une offre automatique peut être créée dès que le restaurant accepte la
  commande; un livreur déjà occupé ne peut pas être réservé une seconde fois.
- Un livreur peut accepter la mission avant la fin de préparation, mais le
  retrait n'est possible qu'après le passage de la commande à `ready`.
- Un livreur affecté peut faire progresser la commande dans l'ordre autorisé;
  la finalisation déclenche les règles de paiement et de règlement applicables.
- Une commande Paymee n'est marquée payée qu'après vérification serveur du
  statut et du montant auprès du fournisseur.
- Le suivi client montre les statuts disponibles et n'affiche pas une position
  GPS que l'API ne fournit pas.

## 10. Documents connexes

- [Diagrammes UML par application](./diagrams/README.md)
- [Documentation API existante](./API.md)
