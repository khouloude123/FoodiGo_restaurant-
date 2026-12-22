// =====================================================
// FoodiGo — services/notificationService.js
// =====================================================

const Notification = require('../models/Notification');
const User = require('../models/User');
const Restaurant = require('../models/Restaurant');
const Driver = require('../models/Driver');
const { ROLES, NOTIFICATION_TYPE } = require('../utils/constants');

// Creer une notification pour un utilisateur
const createNotification = async ({ recipient, type, title, message, data = {} }) => {
  try {
    const notification = await Notification.create({
      recipient,
      type,
      title,
      message,
      data,
    });
    return notification;
  } catch (err) {
    console.error('⚠️  Notification failed:', err.message);
    return null;
  }
};

// Notifier tous les super_admins
const notifySuperAdmins = async ({ type, title, message, data = {} }) => {
  const admins = await User.find({ role: ROLES.SUPER_ADMIN, status: 'active' }).select('_id');
  for (const a of admins) {
    await createNotification({ recipient: a._id, type, title, message, data });
  }
};

// Notifier le proprietaire d un restaurant
const notifyRestaurantOwner = async (restaurantId, { type, title, message, data = {} }) => {
  const resto = await Restaurant.findById(restaurantId).select('owner');
  if (!resto) return;
  await createNotification({ recipient: resto.owner, type, title, message, data });
};

// Evenements de commande standardises
const notifyOrderEvent = async (event, order) => {
  switch (event) {
    case 'new_order':
      await Promise.all([
        notifyRestaurantOwner(order.restaurant, {
          type: NOTIFICATION_TYPE.NEW_ORDER,
          title: 'Nouvelle commande',
          message: `Nouvelle commande ${order.orderNumber} - ${order.total} DT`,
          data: { orderId: order._id },
        }),
        notifySuperAdmins({
          type: NOTIFICATION_TYPE.NEW_ORDER,
          title: 'Nouvelle commande',
          message: `Nouvelle commande ${order.orderNumber} - ${order.total} DT`,
          data: { orderId: order._id },
        }),
      ]);
      break;

    case 'order_accepted':
      await createNotification({
        recipient: order.client,
        type: NOTIFICATION_TYPE.ORDER_ACCEPTED,
        title: 'Commande acceptee',
        message: `Votre commande ${order.orderNumber} a ete acceptee`,
        data: { orderId: order._id },
      });
      break;

    case 'order_rejected':
      await createNotification({
        recipient: order.client,
        type: NOTIFICATION_TYPE.ORDER_REJECTED,
        title: 'Commande refusee',
        message: `Votre commande ${order.orderNumber} a ete refusee`,
        data: { orderId: order._id },
      });
      break;

    case 'order_ready':
      await Promise.all([
        notifySuperAdmins({
          type: NOTIFICATION_TYPE.ORDER_READY,
          title: 'Commande prete',
          message: `La commande ${order.orderNumber} est prete pour le livreur`,
          data: { orderId: order._id },
        }),
        (async () => {
          let driverUserId = order._driverUserId ?? order.driver?.user;
          if (!driverUserId && order.driver) {
            const driver = await Driver.findById(order.driver).select('user');
            driverUserId = driver?.user;
          }
          if (driverUserId) {
            await createNotification({
              recipient: driverUserId,
              type: NOTIFICATION_TYPE.ORDER_READY,
              title: 'Commande prête à récupérer',
              message: `La commande ${order.orderNumber} est prête. Vous pouvez la récupérer au restaurant.`,
              data: { orderId: order._id },
            });
          }
        })(),
      ]);
      break;

    case 'driver_offer':
      if (order._driverUserId) {
        const restaurant =
          order.restaurant && typeof order.restaurant === 'object'
            ? order.restaurant
            : {};
        const client =
          order.client && typeof order.client === 'object' ? order.client : {};
        const address = order.deliveryAddress || {};
        const deliveryAddress = [address.street, address.city]
          .filter(Boolean)
          .join(', ');
        const clientName = [client.firstName, client.lastName]
          .filter(Boolean)
          .join(' ');
        await createNotification({
          recipient: order._driverUserId,
          type: NOTIFICATION_TYPE.DRIVER_OFFER,
          title: 'Nouvelle mission à accepter',
          message: [
            `Nouvelle commande ${order.orderNumber}`,
            restaurant.name ? `Restaurant : ${restaurant.name}` : null,
            clientName ? `Client : ${clientName}` : null,
            deliveryAddress ? `Livraison : ${deliveryAddress}` : null,
            `Frais : ${Number(order.deliveryFee || 0).toFixed(2)} TND`,
            'Acceptez ou refusez dans les 30 secondes.',
          ]
            .filter(Boolean)
            .join(' · '),
          data: {
            orderId: order._id,
            expiresAt: order._driverOfferExpiresAt,
            orderNumber: order.orderNumber,
            restaurantName: restaurant.name || null,
            restaurantAddress: restaurant.address || null,
            clientName: clientName || null,
            clientPhone: client.phone || null,
            deliveryAddress: address,
            total: order.total,
            deliveryFee: order.deliveryFee,
          },
        });
      }
      break;

    case 'no_driver_available': {
      const restaurantId = order.restaurant?._id ?? order.restaurant;
      await Promise.all([
        notifyRestaurantOwner(restaurantId, {
          type: NOTIFICATION_TYPE.NO_DRIVER_AVAILABLE,
          title: 'Aucun livreur disponible',
          message: `La commande ${order.orderNumber} est en attente d'un livreur; la recherche reprendra dès qu'un livreur sera disponible.`,
          data: { orderId: order._id },
        }),
        notifySuperAdmins({
          type: NOTIFICATION_TYPE.NO_DRIVER_AVAILABLE,
          title: 'Aucun livreur disponible',
          message: `La commande ${order.orderNumber} attend un livreur.`,
          data: { orderId: order._id },
        }),
      ]);
      break;
    }

    case 'driver_assigned':
      if (order.driver) {
        // Notifier le user du driver (via populate cote appelant)
        const driverUserId = order._driverUserId;
        if (driverUserId) {
          await createNotification({
            recipient: driverUserId,
            type: NOTIFICATION_TYPE.DRIVER_ASSIGNED,
            title: 'Nouvelle livraison',
            message: `Commande ${order.orderNumber} vous a ete assignee`,
            data: { orderId: order._id },
          });
        }
      }
      await createNotification({
        recipient: order.client,
        type: NOTIFICATION_TYPE.DRIVER_ASSIGNED,
        title: 'Commande confirmee',
        message: `Votre commande ${order.orderNumber} est confirmee. Un livreur a accepte de la livrer.`,
        data: { orderId: order._id },
      });
      break;

    case 'driver_offer_accepted':
      await createNotification({
        recipient: order.client,
        type: NOTIFICATION_TYPE.DRIVER_ASSIGNED,
        title: 'Commande confirmée',
        message: `Votre commande ${order.orderNumber} est confirmée. Un livreur a accepté de la livrer.`,
        data: { orderId: order._id },
      });
      break;

    case 'order_picked_up':
      await createNotification({
        recipient: order.client,
        type: NOTIFICATION_TYPE.ORDER_PICKED_UP,
        title: 'Commande recuperee',
        message: `Le livreur a recupere votre commande ${order.orderNumber}`,
        data: { orderId: order._id },
      });
      break;

    case 'order_on_the_way':
      await createNotification({
        recipient: order.client,
        type: NOTIFICATION_TYPE.ORDER_ON_THE_WAY,
        title: 'Commande en route',
        message: `Votre commande ${order.orderNumber} est en route`,
        data: { orderId: order._id },
      });
      break;

    case 'order_delivered':
      await createNotification({
        recipient: order.client,
        type: NOTIFICATION_TYPE.ORDER_DELIVERED,
        title: 'Commande livree',
        message: `Votre commande ${order.orderNumber} a ete livree. Bon appetit !`,
        data: { orderId: order._id },
      });
      await notifyRestaurantOwner(order.restaurant, {
        type: NOTIFICATION_TYPE.ORDER_DELIVERED,
        title: 'Commande livree',
        message: `Commande ${order.orderNumber} livree`,
        data: { orderId: order._id },
      });
      break;

    default:
      break;
  }
};

module.exports = {
  createNotification,
  notifySuperAdmins,
  notifyRestaurantOwner,
  notifyOrderEvent,
};
