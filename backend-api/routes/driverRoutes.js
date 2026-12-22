const express = require('express');
const router = express.Router();

const {
  getMe,
  getMyDeliveries,
  getAvailableMissions,
  getMissionHistory,
  acceptMission,
  rejectMission,
  updateAvailability,
  updateLocation,
  getDeliveryById,
  pickUpDelivery,
  onTheWayDelivery,
  deliveredDelivery,
} = require('../controllers/driverDeliveryController');

const { protect, authorize, checkActive } = require('../middlewares/authMiddleware');
const { ROLES } = require('../utils/constants');

router.use(protect, checkActive, authorize(ROLES.DELIVERY_DRIVER));

router.get('/me', getMe);
router.get('/missions/available', getAvailableMissions);
router.get('/missions/history', getMissionHistory);
router.post('/missions/:id/accept', acceptMission);
router.post('/missions/:id/reject', rejectMission);
router.patch('/availability', updateAvailability);
router.patch('/location', updateLocation);
router.get('/deliveries', getMyDeliveries);
router.get('/deliveries/:id', getDeliveryById);
router.patch('/deliveries/:id/pick-up', pickUpDelivery);
router.patch('/deliveries/:id/on-the-way', onTheWayDelivery);
router.patch('/deliveries/:id/delivered', deliveredDelivery);

module.exports = router;
