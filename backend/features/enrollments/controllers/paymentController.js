const mongoose = require('mongoose');
const User = require('../../../models/User');
const TuitionSettings = require('../models/TuitionSettings');
const { createNotification } = require('../../../services/notificationService');
const { syncStudentEnrollmentPricing } = require('../../../Controllers/authController');

const settingsId = 'center-tuition';
const centerRecipient = 'center';
const validId = (value) => mongoose.isObjectIdOrHexString(value);
const validAmount = (value) => Number.isSafeInteger(value) && value > 0;
const readSettings = () => TuitionSettings.findById(settingsId).select('qrImage').lean();

const findStudent = async (req, res) => {
  if (!validId(req.params.enrollmentId)) {
    res.status(400).json({ message: 'Mã lớp học không hợp lệ.' });
    return null;
  }
  const student = await User.findById(req.user.id).select('role enrollments');
  if (student?.role !== 'student') {
    res.status(403).json({ message: 'Chỉ học viên của lớp mới có thể thanh toán học phí.' });
    return null;
  }
  if (!student.enrollments.id(req.params.enrollmentId)) {
    res.status(404).json({ message: 'Không tìm thấy lớp học trong tài khoản này.' });
    return null;
  }
  return student;
};

const findAdminEnrollment = async (req, res) => {
  const { studentId, enrollmentId } = req.params;
  if (!validId(studentId) || !validId(enrollmentId)) {
    res.status(400).json({ message: 'Mã học viên hoặc lớp học không hợp lệ.' });
    return null;
  }
  const student = await User.findOne({ _id: studentId, role: 'student', 'enrollments._id': enrollmentId })
    .select('enrollments').lean();
  const enrollment = student?.enrollments.find((item) => String(item._id) === enrollmentId.toLowerCase());
  if (!enrollment) res.status(404).json({ message: 'Không tìm thấy lớp học.' });
  return enrollment || null;
};

// Match the same enrollment for every condition before writing its financial fields.
const updateEnrollment = (studentId, conditions, fields) => User.updateOne(
  { _id: studentId, role: 'student', enrollments: { $elemMatch: conditions } },
  { $set: Object.fromEntries(Object.entries(fields).map(([key, value]) => [`enrollments.$.${key}`, value])) },
  { runValidators: true },
);

const notifyPaymentConfirmed = async (studentId, enrollment) => {
  try {
    await createNotification({
      recipientId: studentId,
      type: 'tuition_payment_confirmed',
      title: 'Trung tâm đã xác nhận học phí',
      message: `Trung tâm đã xác nhận học phí lớp ${enrollment.subject}. Bạn có thể mở lịch học và tài liệu của lớp.`,
      relatedEnrollmentId: String(enrollment._id),
      dedupeKey: `tuition-confirmed:${studentId}:${enrollment._id}`,
    });
  } catch (error) {
    console.error('Không thể gửi thông báo xác nhận học phí:', error.message);
  }
};

exports.getEnrollmentPaymentInstructions = async (req, res) => {
  try {
    const student = await findStudent(req, res);
    if (!student) return;
    if (student.enrollments.id(req.params.enrollmentId).status !== 'active') {
      return res.status(409).json({ message: 'Lớp cần được duyệt trước khi thanh toán.' });
    }
    await syncStudentEnrollmentPricing(student);
    const enrollment = student.enrollments.id(req.params.enrollmentId);
    const paymentStatus = enrollment.paymentStatus || 'unpaid';
    const settings = paymentStatus === 'unpaid' ? await readSettings() : null;
    res.json({ success: true, data: { enrollment: {
      _id: String(enrollment._id),
      subject: enrollment.subject,
      className: enrollment.className,
      tutorName: enrollment.tutorName,
      tuitionFee: enrollment.tuitionFee,
      paymentStatus,
      qrImage: settings?.qrImage || '',
    } } });
  } catch (error) {
    console.error('Không thể tải hướng dẫn học phí:', error.message);
    res.status(500).json({ message: 'Không thể tải thông tin thanh toán.' });
  }
};

exports.payEnrollmentTuition = async (req, res) => {
  try {
    const student = await findStudent(req, res);
    if (!student) return;
    const enrollment = student.enrollments.id(req.params.enrollmentId);
    if (enrollment.status !== 'active' || (enrollment.paymentStatus || 'unpaid') !== 'unpaid') {
      return res.status(409).json({ message: 'Lớp chưa được duyệt hoặc học phí đã được gửi xác nhận.' });
    }
    await syncStudentEnrollmentPricing(student);
    if (!validAmount(enrollment.tuitionFee)) {
      return res.status(400).json({ message: 'Lớp chưa có học phí hợp lệ.' });
    }
    if (!(await TuitionSettings.exists({ _id: settingsId }))) {
      return res.status(409).json({ message: 'Trung tâm chưa cài đặt mã QR nhận học phí.' });
    }
    const result = await updateEnrollment(student._id, {
      _id: enrollment._id,
      status: 'active',
      paymentStatus: { $in: ['unpaid', null] },
      tuitionFee: enrollment.tuitionFee,
    }, {
      paymentRecipient: centerRecipient,
      paymentStatus: 'pending_confirmation',
      paymentMode: 'manual',
      paymentSubmittedAt: new Date(),
    });
    if (!result.modifiedCount) {
      return res.status(409).json({ message: 'Thông tin lớp đã thay đổi. Vui lòng tải lại trang.' });
    }
    res.json({ success: true, data: { paymentStatus: 'pending_confirmation' } });
  } catch (error) {
    console.error('Không thể gửi xác nhận học phí:', error.message);
    res.status(500).json({ message: 'Không thể gửi xác nhận chuyển khoản.' });
  }
};

const isQrImage = (value) => {
  if (typeof value !== 'string' || value.length > 2800000) return false;
  const match = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
  if (!match || match[2].length % 4 !== 0) return false;
  const bytes = Buffer.from(match[2], 'base64');
  if (bytes.length < 12 || bytes.length > 2 * 1024 * 1024) return false;
  if (match[1] === 'png') return bytes.subarray(0, 8).toString('hex') === '89504e470d0a1a0a';
  if (match[1] === 'jpeg') return bytes.subarray(0, 3).toString('hex') === 'ffd8ff';
  return bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP';
};

exports.getTuitionQr = async (_req, res) => {
  try {
    const settings = await readSettings();
    res.json({ success: true, data: { qrImage: settings?.qrImage || '' } });
  } catch (error) {
    console.error('Không thể tải QR học phí:', error.message);
    res.status(500).json({ message: 'Không thể tải mã QR của trung tâm.' });
  }
};

exports.updateTuitionQr = async (req, res) => {
  try {
    const { qrImage } = req.body || {};
    if (!isQrImage(qrImage)) {
      return res.status(400).json({ message: 'Chọn ảnh QR PNG, JPG hoặc WebP tối đa 2 MB.' });
    }
    await TuitionSettings.updateOne(
      { _id: settingsId },
      { $set: { qrImage, updatedBy: req.user.id } },
      { upsert: true, runValidators: true },
    );
    res.json({ success: true });
  } catch (error) {
    console.error('Không thể lưu QR học phí:', error.message);
    res.status(500).json({ message: 'Không thể lưu mã QR của trung tâm.' });
  }
};

exports.reviewTuitionTransfer = async (req, res) => {
  try {
    const { decision } = req.body || {};
    if (!['confirm', 'retry'].includes(decision)) {
      return res.status(400).json({ message: 'Chọn cách xử lý khoản chuyển.' });
    }
    const enrollment = await findAdminEnrollment(req, res);
    if (!enrollment) return;
    if (enrollment.status !== 'active' || enrollment.paymentStatus !== 'pending_confirmation') {
      return res.status(409).json({ message: 'Khoản chuyển không còn chờ xác nhận.' });
    }
    if (decision === 'confirm' && !validAmount(enrollment.tuitionFee)) {
      return res.status(400).json({ message: 'Lớp chưa có học phí hợp lệ.' });
    }
    const result = await updateEnrollment(req.params.studentId, {
      _id: enrollment._id,
      status: 'active',
      paymentStatus: 'pending_confirmation',
      paymentSubmittedAt: enrollment.paymentSubmittedAt ?? null,
      paymentRecipient: enrollment.paymentRecipient ?? null,
      tuitionFee: enrollment.tuitionFee,
    }, decision === 'confirm' ? {
      paymentStatus: 'paid',
      paidAt: new Date(),
      paymentConfirmedBy: req.user.id,
    } : {
      paymentStatus: 'unpaid',
      paymentSubmittedAt: null,
    });
    if (!result.modifiedCount) {
      return res.status(409).json({ message: 'Khoản chuyển vừa thay đổi. Vui lòng tải lại dữ liệu.' });
    }
    if (decision === 'confirm') await notifyPaymentConfirmed(req.params.studentId, enrollment);
    res.json({ success: true });
  } catch (error) {
    console.error('Không thể duyệt học phí:', error.message);
    res.status(500).json({ message: 'Không thể xử lý khoản chuyển học phí.' });
  }
};

exports.recordTutorPayout = async (req, res) => {
  try {
    const { amount, reference } = req.body || {};
    if (!validAmount(amount) || typeof reference !== 'string' || !reference.trim() || reference.trim().length > 120) {
      return res.status(400).json({ message: 'Nhập số tiền VND nguyên dương và mã giao dịch tối đa 120 ký tự.' });
    }
    const enrollment = await findAdminEnrollment(req, res);
    if (!enrollment) return;
    if (enrollment.paymentStatus !== 'paid' || enrollment.paymentRecipient !== centerRecipient
      || enrollment.paymentMode === 'test' || enrollment.tutorPayout) {
      return res.status(409).json({ message: 'Lớp chưa đủ điều kiện ghi trả lương hoặc đã được ghi nhận.' });
    }
    const sessions = enrollment.sessions || [];
    const completedDates = new Set(sessions.filter((session) => session.completedAt && session.lessonDate)
      .map((session) => session.lessonDate));
    if (!Number.isInteger(enrollment.totalSessions) || enrollment.totalSessions <= 0) {
      return res.status(409).json({ message: 'Lớp chưa có số buổi cần hoàn thành.' });
    }
    if (completedDates.size < enrollment.totalSessions) {
      return res.status(409).json({ message: `Gia sư mới hoàn thành ${completedDates.size}/${enrollment.totalSessions} buổi. Chỉ trả lương sau khi dạy đủ buổi.` });
    }
    if (!validAmount(enrollment.tuitionFee) || amount > enrollment.tuitionFee) {
      return res.status(400).json({ message: 'Tiền trả gia sư không được vượt học phí đã thu của lớp.' });
    }
    const result = await updateEnrollment(req.params.studentId, {
      _id: enrollment._id,
      paymentStatus: 'paid',
      paymentRecipient: centerRecipient,
      paymentMode: { $ne: 'test' },
      tuitionFee: enrollment.tuitionFee,
      totalSessions: enrollment.totalSessions,
      sessions: { $size: sessions.length },
      tutorPayout: null,
    }, {
      tutorPayout: { amount, reference: reference.trim(), paidAt: new Date(), recordedBy: req.user.id },
    });
    if (!result.modifiedCount) {
      return res.status(409).json({ message: 'Khoản trả lương vừa thay đổi. Vui lòng tải lại dữ liệu.' });
    }
    res.json({ success: true });
  } catch (error) {
    console.error('Không thể ghi trả lương:', error.message);
    res.status(500).json({ message: 'Không thể ghi nhận trả lương gia sư.' });
  }
};
