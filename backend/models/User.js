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
    daysOfWeek: [{ type: Number, min: 0, max: 6 }],
    startTime: { type: String, default: '' },
    startDate: { type: String, default: '' },
    endDate: { type: String, default: '' },
    timeZone: { type: String, default: 'Asia/Ho_Chi_Minh' },
    durationMinutes: { type: Number, default: 90 },
    feePerSession: { type: Number, min: 0, default: 0 },
    totalSessions: { type: Number, min: 0, default: 0 },
    tuitionFee: { type: Number, min: 0, default: 0 },
    paymentStatus: { type: String, enum: ['unpaid', 'pending_confirmation', 'paid'], default: 'unpaid' },
    paymentSubmittedAt: { type: Date, default: null },
    paymentMode: { type: String, enum: ['test', 'manual', 'gateway'], default: 'manual' },
    paymentRecipient: { type: String, enum: ['center'], default: undefined },
    paidAt: { type: Date, default: null },
    paymentConfirmedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    tutorPayout: {
      type: new mongoose.Schema({
        amount: { type: Number, required: true, min: 1 },
        reference: { type: String, required: true, trim: true, maxlength: 120 },
        paidAt: { type: Date, required: true },
        recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
      }, { _id: false }),
      default: undefined,
    },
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
<<<<<<< HEAD
    cancellationRequests: [{
      lessonDate: { type: String, required: true },
      reason: { type: String, required: true, trim: true, maxlength: 500 },
      proposedSchedules: [{
        date: { type: String, required: true },
        time: { type: String, required: true },
      }],
      status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
      submittedAt: { type: Date, default: Date.now },
    }],
=======
>>>>>>> 5e8aa018bc8bbe54dc3c98a7fa61a1ae45977d10
    materials: [{
      name: { type: String, required: true, trim: true, maxlength: 180 },
      extension: { type: String, required: true, enum: ['.pdf', '.doc', '.docx', '.ppt', '.pptx', '.xls', '.xlsx', '.txt', '.png', '.jpg', '.jpeg', '.webp'] },
      mimeType: { type: String, required: true, maxlength: 120 },
      size: { type: Number, required: true, min: 1, max: 2097152 },
      uploadedAt: { type: Date, default: Date.now },
      uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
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
  pricePerSession: { type: Number, min: 0, default: 0 },
  sessionsPerCourse: { type: Number, min: 0, default: 0 },
  pricePer25Min: { type: Number, min: 0, default: 0 },
  bankName: { type: String, select: false },
  bankAccountName: { type: String, select: false },
  bankAccountNumber: { type: String, select: false },
  bankQrImage: { type: String, select: false },
  status: {
    type: String,
    enum: ['active', 'blocked'],
    default: 'active'
  }
}, {
  timestamps: true // Tự động thêm createdAt và updatedAt
});

module.exports = mongoose.model('User', userSchema);
