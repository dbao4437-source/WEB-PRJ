const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const {
  listNotifications,
  getPushConfig,
  savePushSubscription,
  deletePushSubscription,
  markNotificationRead,
  markAllNotificationsRead,
} = require('../Controllers/notificationController');

const router = express.Router();

router.use(authMiddleware);
router.get('/', listNotifications);
router.get('/push-config', getPushConfig);
router.post('/subscriptions', savePushSubscription);
router.delete('/subscriptions', deletePushSubscription);
router.put('/read-all', markAllNotificationsRead);
router.put('/:id/read', markNotificationRead);

module.exports = router;
