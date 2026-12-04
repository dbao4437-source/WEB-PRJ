const mongoose = require('mongoose');
const Notification = require('../models/Notification');
const PushSubscription = require('../models/PushSubscription');
const { isWebPushConfigured } = require('../services/notificationService');

const getRecipientId = (req) => mongoose.isValidObjectId(req.user.id) ? req.user.id : null;

exports.listNotifications = async (req, res) => {
  try {
    const recipientId = getRecipientId(req);
    if (!recipientId) return res.status(401).json({ message: 'Phiên đăng nhập không hợp lệ' });
    const [items, unreadCount] = await Promise.all([
      Notification.find({ recipientId }).sort({ createdAt: -1 }).limit(30).lean(),
      Notification.countDocuments({ recipientId, readAt: null }),
    ]);
    res.json({ success: true, data: { items, unreadCount, webPushConfigured: isWebPushConfigured() } });
  } catch (error) {
    res.status(500).json({ message: 'Không thể tải thông báo', error: error.message });
  }
};

exports.getPushConfig = (req, res) => {
  if (!isWebPushConfigured()) {
    return res.status(503).json({ message: 'Thông báo trình duyệt hiện chưa khả dụng.' });
  }
  res.json({ success: true, data: { publicKey: process.env.VAPID_PUBLIC_KEY } });
};

exports.savePushSubscription = async (req, res) => {
  try {
    const recipientId = getRecipientId(req);
    if (!recipientId) return res.status(401).json({ message: 'Phiên đăng nhập không hợp lệ' });
    const { endpoint, keys, expirationTime } = req.body;
    if (typeof endpoint !== 'string' || !endpoint.startsWith('https://')
      || typeof keys?.p256dh !== 'string' || typeof keys?.auth !== 'string') {
      return res.status(400).json({ message: 'Không thể đăng ký thông báo cho trình duyệt này.' });
    }
    if (!isWebPushConfigured()) {
      return res.status(503).json({ message: 'Thông báo trình duyệt hiện chưa khả dụng.' });
    }

    const existingSubscription = await PushSubscription.findOne({ endpoint }).select('userId');
    if (existingSubscription && String(existingSubscription.userId) !== String(recipientId)) {
      return res.status(409).json({ message: 'Thiết bị này đã được liên kết với tài khoản khác' });
    }
    await PushSubscription.findOneAndUpdate(
      { endpoint, userId: recipientId },
      { $set: { userId: recipientId, keys, expirationTime: expirationTime ? new Date(expirationTime) : null } },
      { upsert: true, new: true, runValidators: true }
    );
    res.status(201).json({ success: true });
  } catch (error) {
    res.status(500).json({ message: 'Không thể lưu thiết bị nhận thông báo', error: error.message });
  }
};

exports.deletePushSubscription = async (req, res) => {
  try {
    const recipientId = getRecipientId(req);
    if (!recipientId) return res.status(401).json({ message: 'Phiên đăng nhập không hợp lệ' });
    const { endpoint } = req.body;
    if (typeof endpoint !== 'string') return res.status(400).json({ message: 'Thiếu địa chỉ thiết bị nhận thông báo' });
    await PushSubscription.deleteOne({ userId: recipientId, endpoint });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ message: 'Không thể tắt thông báo trình duyệt', error: error.message });
  }
};

exports.markNotificationRead = async (req, res) => {
  try {
    const recipientId = getRecipientId(req);
    if (!recipientId) return res.status(401).json({ message: 'Phiên đăng nhập không hợp lệ' });
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Mã thông báo không hợp lệ' });
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, recipientId },
      { $set: { readAt: new Date() } },
      { new: true }
    );
    if (!notification) return res.status(404).json({ message: 'Không tìm thấy thông báo' });
    res.json({ success: true, data: notification });
  } catch (error) {
    res.status(500).json({ message: 'Không thể cập nhật thông báo', error: error.message });
  }
};

exports.markAllNotificationsRead = async (req, res) => {
  try {
    const recipientId = getRecipientId(req);
    if (!recipientId) return res.status(401).json({ message: 'Phiên đăng nhập không hợp lệ' });
    await Notification.updateMany({ recipientId, readAt: null }, { $set: { readAt: new Date() } });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ message: 'Không thể đánh dấu đã đọc', error: error.message });
  }
};
