const User = require('../models/User');
const Notification = require('../models/Notification');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const { ROLES, USER_STATUS, NOTIFICATION_TYPE } = require('../utils/constants');

const RECIPIENT_ROLES = [ROLES.CLIENT, ROLES.RESTAURANT_OWNER, ROLES.DELIVERY_DRIVER];

const sendGroupNotification = asyncHandler(async (req, res) => {
  const { role } = req.body;
  const title = typeof req.body.title === 'string' ? req.body.title.trim() : '';
  const message = typeof req.body.message === 'string' ? req.body.message.trim() : '';

  if (!RECIPIENT_ROLES.includes(role)) {
    throw new ApiError(400, 'Groupe de destinataires invalide', 'INVALID_RECIPIENT_ROLE');
  }
  if (!title || title.length > 120) {
    throw new ApiError(400, 'Le titre est requis et ne doit pas dépasser 120 caractères', 'INVALID_TITLE');
  }
  if (!message || message.length > 1000) {
    throw new ApiError(400, 'Le message est requis et ne doit pas dépasser 1000 caractères', 'INVALID_MESSAGE');
  }

  const recipients = await User.find({ role, status: USER_STATUS.ACTIVE }).select('_id');
  if (recipients.length === 0) {
    throw new ApiError(404, 'Aucun utilisateur actif dans ce groupe', 'NO_ACTIVE_RECIPIENTS');
  }

  const notifications = recipients.map((recipient) => ({
    recipient: recipient._id,
    type: NOTIFICATION_TYPE.ADMIN_MESSAGE,
    title,
    message,
  }));
  await Notification.insertMany(notifications);

  res.status(201).json({
    success: true,
    message: 'Notification envoyée',
    data: { recipientCount: recipients.length, role },
  });
});

module.exports = { sendGroupNotification };
