const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  recipientId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  type: {
    type: String,
<<<<<<< HEAD
    enum: ['lesson_reminder', 'enrollment_accepted', 'enrollment_rejected', 'lesson_completed', 'lesson_reviewed', 'tuition_payment_confirmed', 'lesson_cancellation_requested'],
=======
    enum: ['lesson_reminder', 'enrollment_accepted', 'enrollment_rejected', 'lesson_completed', 'lesson_reviewed', 'tuition_payment_confirmed'],
>>>>>>> 5e8aa018bc8bbe54dc3c98a7fa61a1ae45977d10
    required: true,
  },
  title: { type: String, required: true, trim: true },
  message: { type: String, required: true, trim: true },
  relatedEnrollmentId: { type: String, default: '' },
  lessonDate: { type: String, default: '' },
  dedupeKey: { type: String, unique: true, sparse: true },
  readAt: { type: Date, default: null },
}, { timestamps: true });

notificationSchema.index({ recipientId: 1, createdAt: -1 });

module.exports = mongoose.models.Notification || mongoose.model('Notification', notificationSchema);
