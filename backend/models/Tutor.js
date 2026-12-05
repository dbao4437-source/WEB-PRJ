const mongoose = require('mongoose');

const slotSchema = new mongoose.Schema({
  day: { type: String, required: true, trim: true },
  shift: { type: String, required: true, trim: true },
}, { _id: false });

const reviewSchema = new mongoose.Schema({
  studentName: { type: String, required: true, trim: true },
  rating: { type: Number, required: true, min: 1, max: 5 },
  comment: { type: String, required: true, trim: true },
  date: { type: String, default: '' },
}, { _id: false });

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
  email: { type: String, lowercase: true, trim: true, default: '' },
  grades: { type: [String], default: [] },
  areas: { type: [String], default: [] },
  teachingFormat: { type: String, enum: ['Online', 'Offline', 'Cả hai'], default: 'Cả hai' },
  hourlyRate: { type: Number, default: 0, min: 0 },
  experienceYears: { type: Number, default: 0, min: 0 },
  education: { type: String, default: '' },
  major: { type: String, default: '' },
  certificates: { type: [String], default: [] },
  phone: { type: String, trim: true, default: '' },
  contactEmail: { type: String, lowercase: true, trim: true, default: '' },
  availability: { type: [slotSchema], default: [] },
  busySlots: { type: [slotSchema], default: [] },
  teachingStyle: { type: String, default: '' },
  stats: {
    studentsCount: { type: Number, default: 0 },
    lessonsCount: { type: Number, default: 0 },
    responseTime: { type: String, default: 'Chưa cập nhật' },
  },
  reviews: { type: [reviewSchema], default: [] },
}, {
  collection: 'tutor',
  strict: false,
  timestamps: true,
  versionKey: false,
});

module.exports = mongoose.models.Tutor || mongoose.model('Tutor', tutorSchema);
