const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  fullName: {
    type: String,
    required: [true, 'Vui lòng nhập họ và tên'],
    trim: true
  },
  email: {
    type: String,
    required: [true, 'Vui lòng nhập email'],
    unique: true, // Email không được trùng lặp
    lowercase: true,
    trim: true
  },
  password: {
    type: String,
    required: [true, 'Vui lòng nhập mật khẩu'],
    minlength: 6
  },
  phone: {
    type: String,
    default: ''
  },
  tutorProfileId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tutor', default: null },
  gender: { type: String, default: '' },
  birthYear: { type: Number, default: null },
  region: { type: String, default: '' },
  city: { type: String, default: '' },
  educationLevel: { type: String, default: '' },
  institution: { type: String, default: '' },
  major: { type: String, default: '' },
  grade: { type: String, default: '' },
  parentName: { type: String, default: '' },
  parentPhone: { type: String, default: '' },
  enrollments: [{
    tutorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tutor', required: true },
    tutorName: { type: String, required: true },
    subject: { type: String, required: true, trim: true },
    className: { type: String, required: true, trim: true },
    dayOfWeek: { type: Number, min: 0, max: 6 },
    startTime: { type: String, default: '' },
    startDate: { type: String, default: '' },
    endDate: { type: String, default: '' },
    timeZone: { type: String, default: 'Asia/Ho_Chi_Minh' },
    durationMinutes: { type: Number, default: 90 },
    meetingLink: { type: String, default: '' },
    curriculumLink: { type: String, default: '' },
    attendanceStatus: { type: String, enum: ['pending', 'attended'], default: 'pending' },
    attendedAt: { type: Date, default: null },
    status: { type: String, default: 'active' },
    sessions: [{
      lessonDate: { type: String, required: true },
      completedAt: { type: Date, default: null },
      completedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      rating: { type: Number, min: 1, max: 5 },
      feedback: { type: String, trim: true, maxlength: 1000, default: '' },
      ratedAt: { type: Date, default: null },
    }],
    enrolledAt: { type: Date, default: Date.now }
  }],
  role: { // vai trò : gia sư - học sinh - admin
    type: String,
    enum: ['student', 'tutor', 'admin'], // Chỉ nhận 1 trong 3 vai trò
    default: 'student'
  },
  avatar: {
    type: String,
    default: ''
  },
  bio: {  // tiểu sử 
    type: String,
    default: ''
  },
  title: { type: String, default: '' },
  achievements: [{ type: String }],
  rating: { type: Number, default: 5 },
  reviewCount: { type: Number, default: 0 },
  subjectsTaught: [{
    type: String // Danh sách các môn dạy (dành cho gia sư)
  }],
  hourlyRate: {
    type: Number,
    default: 0 // Học phí theo giờ (dành cho gia sư)
  },
  pricePer25Min: { type: Number, min: 0, default: 0 },
  status: {
    type: String,
    enum: ['active', 'blocked'],
    default: 'active'
  }
}, {
  timestamps: true // Tự động thêm createdAt và updatedAt
});

module.exports = mongoose.model('User', userSchema);
