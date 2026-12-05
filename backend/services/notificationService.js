const webPush = require('web-push');
const Notification = require('../models/Notification');
const PushSubscription = require('../models/PushSubscription');

const isWebPushConfigured = () => Boolean(process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY);

const sendBrowserPush = async (recipientId) => {
  if (!isWebPushConfigured()) return;

  const subscriptions = await PushSubscription.find({ userId: recipientId });
  if (subscriptions.length === 0) return;

  webPush.setVapidDetails(
    process.env.VAPID_SUBJECT || 'mailto:admin@example.com',
    process.env.VAPID_PUBLIC_KEY,
    process.env.VAPID_PRIVATE_KEY
  );
  const payload = JSON.stringify({
    title: 'NHB Education',
    body: 'Bạn có thông báo mới. Mở NHB Education để xem.',
    url: '/',
  });

  await Promise.all(subscriptions.map(async (subscription) => {
    try {
      await webPush.sendNotification(subscription.toJSON(), payload);
    } catch (error) {
      if (error.statusCode === 404 || error.statusCode === 410) {
        await PushSubscription.deleteOne({ _id: subscription._id });
      } else {
        console.error('Không gửi được Web Push:', error.message);
      }
    }
  }));
};

const createNotification = async (details) => {
  let notification;
  try {
    notification = await Notification.create(details);
  } catch (error) {
    if (error.code === 11000) return null;
    throw error;
  }

  try {
    await sendBrowserPush(details.recipientId);
  } catch (error) {
    console.error('Thông báo đã lưu nhưng Web Push không gửi được:', error.message);
  }
  return notification;
};

module.exports = { createNotification, isWebPushConfigured };
