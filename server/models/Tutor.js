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
  name: { type: String, trim: true, default: '' },
  fullName: { type: String, trim: true, default: '' },
  email: { type: String, lowercase: true, trim: true, default: '' },
  avatar: { type: String, default: '' },
  subjects: { type: [String], default: [] },
  subjectsTaught: { type: [String], default: [] },
  grades: { type: [String], default: [] },
  areas: { type: [String], default: [] },
  teachingFormat: { type: String, enum: ['Online', 'Offline', 'Cả hai'], default: 'Cả hai' },
  teachingForm: { type: String, default: '' },
  'teaching form': { type: String, default: '' },
  hourlyRate: { type: Number, default: 0, min: 0 },
  price: { type: mongoose.Schema.Types.Mixed, default: 0 },
  pricePer25Min: { type: mongoose.Schema.Types.Mixed, default: 0 },
  rating: { type: mongoose.Schema.Types.Mixed, default: 5 },
  reviewCount: { type: Number, default: 0 },
  experienceYears: { type: Number, default: 0, min: 0 },
  bio: { type: String, default: '' },
  title: { type: String, default: '' },
  education: { type: String, default: '' },
  major: { type: String, default: '' },
  certificates: { type: [String], default: [] },
  phone: { type: String, trim: true, default: '' },
  contactEmail: { type: String, lowercase: true, trim: true, default: '' },
  availability: { type: [slotSchema], default: [] },
  busySlots: { type: [slotSchema], default: [] },
  teachingStyle: { type: String, default: '' },
  achievements: { type: [String], default: [] },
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
