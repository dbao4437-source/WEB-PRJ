const mongoose = require('mongoose');

const tutorSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', unique: true, sparse: true },
  name: String,
  fullName: String,
  bio: String,
  subjects: [String],
  subjectsTaught: [String],
  title: String,
  achievements: [String],
  avatar: String,
  rating: mongoose.Schema.Types.Mixed,
  reviewCount: Number,
  price: mongoose.Schema.Types.Mixed,
  pricePerSession: mongoose.Schema.Types.Mixed,
  sessionsPerCourse: mongoose.Schema.Types.Mixed,
  pricePer25Min: mongoose.Schema.Types.Mixed,
  teachingForm: String,
  'teaching form': String,
}, {
  collection: 'tutor',
  strict: false,
  versionKey: false,
});

module.exports = mongoose.models.Tutor || mongoose.model('Tutor', tutorSchema);
