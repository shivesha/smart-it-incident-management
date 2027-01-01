const Notification = require('../models/Notification');
const User = require('../models/User');
const { emitToUser } = require('../config/socket');

const createNotification = async ({ userId, incident = null, incidentCode = '', message, type }) => {
  if (!userId) return null;

  const notification = await Notification.create({
    user: userId,
    incident: incident?._id || incident || null,
    incidentCode: incidentCode || incident?.incidentId || '',
    message,
    type,
  });

  emitToUser(userId, 'notification:new', {
    notification: notification.toJSON(),
  });

  return notification;
};

const notifyAdmins = async ({ incident, message, type, excludeUserId = null }) => {
  const query = { role: 'admin', isActive: true };
  if (excludeUserId) {
    query._id = { $ne: excludeUserId };
  }
  const admins = await User.find(query).select('_id');

  const results = await Promise.all(
    admins.map((admin) =>
      createNotification({
        userId: admin._id,
        incident,
        incidentCode: incident?.incidentId || '',
        message,
        type,
      })
    )
  );
  return results;
};

module.exports = {
  createNotification,
  notifyAdmins,
};
