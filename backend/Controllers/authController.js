const User = require('../models/User');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Tutor = require('../models/Tutor');
const AdminAuditLog = require('../models/AdminAuditLog');
const sessionSecret = require('../services/sessionSecret');
const { findScheduleConflict } = require('../features/enrollments/services/scheduleConflictService');

const recordAdminActivity = async ({ actorId, action, targetType, targetId, targetLabel, details }) => {
  try {
    const actor = await User.findById(actorId).select('fullName').lean();
    await AdminAuditLog.create({ actorId, actorName: actor?.fullName || 'Admin', action, targetType, targetId: String(targetId), targetLabel, details });
  } catch (error) {
    console.error('Could not save admin audit entry:', error.message);
  }
};

exports.getAdminDashboard = async (_req, res) => {
  try {
    const [totalUsers, students, tutors, blockedUsers, pendingRows, latestUsers, studentRecords, tutorUsers, tutorProfiles, auditLogs] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: 'student' }),
      User.countDocuments({ role: 'tutor' }),
      User.countDocuments({ status: 'blocked' }),
      User.aggregate([
        { $unwind: '$enrollments' },
        { $match: { 'enrollments.status': 'pending' } },
        { $count: 'total' },
      ]),
      User.find().select('fullName email phone role status createdAt updatedAt').sort({ createdAt: -1 }).limit(50).lean(),
      User.find({ role: 'student' })
        .select('fullName grade enrollments').lean(),
<<<<<<< HEAD
      User.find({ role: 'tutor' }).select('fullName email phone status title bio subjectsTaught educationLevel institution major tutorProfileId rating reviewCount pricePerSession pricePer25Min').lean(),
      Tutor.find().select('userId email pricePerSession pricePer25Min price').lean(),
=======
      User.find({ role: 'tutor' }).select('fullName email phone status title bio subjectsTaught educationLevel institution major tutorProfileId rating reviewCount pricePerSession sessionsPerCourse pricePer25Min').lean(),
      Tutor.find().select('userId email pricePerSession sessionsPerCourse pricePer25Min price').lean(),
>>>>>>> 5e8aa018bc8bbe54dc3c98a7fa61a1ae45977d10
      AdminAuditLog.find().sort({ createdAt: -1 }).limit(40).lean(),
    ]);

    const classRows = studentRecords.flatMap((student) => (student.enrollments || []).map((enrollment) => ({
      _id: String(enrollment._id),
      studentId: String(student._id),
      studentName: student.fullName,
      grade: student.grade || '',
      className: enrollment.className || student.grade || '',
      subject: enrollment.subject,
      tutorId: String(enrollment.tutorId),
      tutorName: enrollment.tutorName || 'Chưa có gia sư',
      dayOfWeek: enrollment.dayOfWeek,
      daysOfWeek: enrollment.daysOfWeek?.length ? enrollment.daysOfWeek : [enrollment.dayOfWeek].filter(Number.isInteger),
      startTime: enrollment.startTime || '',
      startDate: enrollment.startDate || '',
      endDate: enrollment.endDate || '',
      durationMinutes: enrollment.durationMinutes || 90,
      feePerSession: enrollment.feePerSession || 0,
      totalSessions: enrollment.totalSessions || 0,
      tuitionFee: enrollment.tuitionFee || 0,
      paymentStatus: enrollment.paymentStatus || 'unpaid',
      paymentMode: enrollment.paymentMode || 'manual',
      paymentRecipient: enrollment.paymentRecipient || null,
      paymentSubmittedAt: enrollment.paymentSubmittedAt || null,
      paidAt: enrollment.paidAt || null,
      tutorPayout: enrollment.tutorPayout ? {
        amount: enrollment.tutorPayout.amount,
        reference: enrollment.tutorPayout.reference,
        paidAt: enrollment.tutorPayout.paidAt,
      } : null,
      status: enrollment.status || 'active',
      meetingLink: enrollment.meetingLink || '',
      curriculumLink: enrollment.curriculumLink || '',
      sessions: enrollment.sessions || [],
<<<<<<< HEAD
      cancellationRequests: enrollment.cancellationRequests || [],
=======
>>>>>>> 5e8aa018bc8bbe54dc3c98a7fa61a1ae45977d10
    })));

    const centerReceipts = classRows.filter((item) => item.paymentRecipient === 'center'
      && item.paymentStatus === 'paid' && item.paymentMode !== 'test');
    const totalRevenue = centerReceipts.reduce((sum, item) => sum + item.tuitionFee, 0);
    const totalTutorPayout = centerReceipts.reduce((sum, item) => sum + (item.tutorPayout?.amount || 0), 0);
    const tutorIdByUserId = new Map(tutorProfiles.filter((profile) => profile.userId).map((profile) => [String(profile.userId), String(profile._id)]));
    const tutorIdByEmail = new Map(tutorProfiles.filter((profile) => profile.email).map((profile) => [String(profile.email).toLowerCase(), String(profile._id)]));
    const tutorProfilesById = new Map(tutorProfiles.map((profile) => [String(profile._id), profile]));
    const tutorDirectory = tutorUsers.map((tutor) => {
      const tutorId = String(tutor.tutorProfileId || tutorIdByUserId.get(String(tutor._id)) || tutorIdByEmail.get(String(tutor.email).toLowerCase()) || '');
      const tutorClasses = classRows.filter((item) => item.tutorId === tutorId);
      const profile = tutorProfilesById.get(tutorId);
      return {
        _id: String(tutor._id), fullName: tutor.fullName, email: tutor.email, phone: tutor.phone || '',
        status: tutor.status || 'active', title: tutor.title || '', bio: tutor.bio || '',
        subjects: tutor.subjectsTaught || [], educationLevel: tutor.educationLevel || '',
        institution: tutor.institution || '', major: tutor.major || '', rating: tutor.rating || 0,
        reviewCount: tutor.reviewCount || 0, classCount: tutorClasses.filter((item) => item.status === 'active').length,
        pendingCount: tutorClasses.filter((item) => item.status === 'pending').length,
        pricePerSession: Number(profile?.pricePerSession || tutor.pricePerSession)
          || Math.round(Number(profile?.pricePer25Min || tutor.pricePer25Min || profile?.price || 0) * 90 / 25),
<<<<<<< HEAD
=======
        sessionsPerCourse: Number(profile?.sessionsPerCourse || tutor.sessionsPerCourse || 0),
>>>>>>> 5e8aa018bc8bbe54dc3c98a7fa61a1ae45977d10
      };
    });
    const alerts = classRows.flatMap((item) => {
      const rows = [];
      if (item.status === 'pending') rows.push({ id: `pending-${item._id}`, enrollmentId: item._id, type: 'pending', title: 'Yêu cầu đăng ký cần xử lý', detail: `${item.studentName} · ${item.subject} · ${item.tutorName}`, studentId: item.studentId });
      if (item.status === 'active' && !item.meetingLink) rows.push({ id: `link-${item._id}`, enrollmentId: item._id, type: 'missing-link', title: 'Lớp chưa có link phòng học', detail: `${item.studentName} · ${item.subject} · ${item.tutorName}`, studentId: item.studentId });
      if (item.status === 'active' && (item.dayOfWeek === undefined || !item.startTime || !item.startDate || !item.endDate)) rows.push({ id: `schedule-${item._id}`, enrollmentId: item._id, type: 'missing-schedule', title: 'Lớp thiếu lịch học', detail: `${item.studentName} · ${item.subject} · ${item.tutorName}`, studentId: item.studentId });
      return rows;
    });

    res.json({
      success: true,
      data: {
        stats: {
          totalUsers, students, tutors, blockedUsers,
          pendingEnrollments: pendingRows[0]?.total || 0,
          totalEnrollments: classRows.length,
          paidCount: centerReceipts.length,
          unpaidCount: classRows.filter((item) => item.paymentStatus === 'unpaid' && item.status !== 'rejected').length,
          awaitingPaymentConfirmationCount: classRows.filter((item) => item.paymentStatus === 'pending_confirmation').length,
          totalRevenue,
          totalTutorPayout,
          tuitionAfterPayouts: totalRevenue - totalTutorPayout,
          testRevenue: classRows.filter((item) => item.paymentStatus === 'paid' && item.paymentMode === 'test').reduce((sum, item) => sum + item.tuitionFee, 0),
          testPaymentCount: classRows.filter((item) => item.paymentStatus === 'paid' && item.paymentMode === 'test').length,
          statusBreakdown: ['pending', 'active', 'rejected'].map((status) => ({ status, count: classRows.filter((item) => item.status === status).length })),
          monthlyRevenue: Array.from({ length: 12 }, (_, index) => {
            const month = index + 1;
            const revenue = centerReceipts.filter((item) => item.paidAt
              && new Date(item.paidAt).getFullYear() === new Date().getFullYear()
              && new Date(item.paidAt).getMonth() + 1 === month)
              .reduce((sum, item) => sum + item.tuitionFee, 0);
            return { month, revenue };
          }),
        },
        users: latestUsers,
        enrollments: classRows,
        studentDirectory: studentRecords.map((student) => ({
          _id: String(student._id),
          fullName: student.fullName,
          grade: student.grade || '',
          classCount: (student.enrollments || []).length,
        })),
        tutors: tutorDirectory,
        alerts,
        auditLogs,
      },
    });
  } catch (error) {
    res.status(500).json({ message: 'Không thể tải dữ liệu quản trị.', error: error.message });
  }
};

<<<<<<< HEAD
exports.searchAdminAuditLogs = async (req, res) => {
  try {
    const searchTerm = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    if (searchTerm.length > 100) {
      return res.status(400).json({ message: 'Từ khóa tìm kiếm không được vượt quá 100 ký tự.' });
    }

    if (!searchTerm) {
      const entries = await AdminAuditLog.find().sort({ createdAt: -1 }).limit(40).lean();
      return res.json({ success: true, data: { entries, total: entries.length } });
    }

    const searchPattern = new RegExp(searchTerm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    const students = await User.find({
      role: 'student',
      $or: [
        { fullName: searchPattern },
        { 'enrollments.className': searchPattern },
        { 'enrollments.subject': searchPattern },
      ],
    }).select('fullName enrollments._id enrollments.className enrollments.subject').lean();
    const relatedTargetIds = new Set();

    for (const student of students) {
      const nameMatches = searchPattern.test(student.fullName || '');
      if (nameMatches) relatedTargetIds.add(String(student._id));
      for (const enrollment of student.enrollments || []) {
        const classMatches = searchPattern.test(enrollment.className || '')
          || searchPattern.test(enrollment.subject || '');
        if (nameMatches || classMatches) relatedTargetIds.add(String(enrollment._id));
        if (classMatches) relatedTargetIds.add(String(student._id));
      }
    }

    const filters = [
      { targetLabel: searchPattern },
      { details: searchPattern },
    ];
    if (relatedTargetIds.size) {
      filters.push({ targetId: { $in: [...relatedTargetIds] } });
    }

    const entries = await AdminAuditLog.find({ $or: filters }).sort({ createdAt: -1 }).lean();
    res.json({ success: true, data: { entries, total: entries.length } });
  } catch (error) {
    console.error('Không thể tìm lịch sử thao tác quản trị:', error.message);
    res.status(500).json({ message: 'Không thể tìm lịch sử thao tác.' });
  }
};

=======
>>>>>>> 5e8aa018bc8bbe54dc3c98a7fa61a1ae45977d10
exports.updateAdminMeetingLink = async (req, res) => {
  try {
    const { studentId, enrollmentId } = req.params;
    const { meetingLink } = req.body;
    if (!mongoose.isValidObjectId(studentId) || !mongoose.isValidObjectId(enrollmentId)) {
      return res.status(400).json({ message: 'Mã học viên hoặc lớp học không hợp lệ' });
    }
    if (typeof meetingLink !== 'string' || meetingLink.trim().length > 1000) {
      return res.status(400).json({ message: 'Link phòng học không hợp lệ (tối đa 1000 ký tự)' });
    }
    const cleanLink = meetingLink.trim();
    if (cleanLink) {
      try {
        const parsed = new URL(cleanLink);
        if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error('Invalid protocol');
      } catch {
        return res.status(400).json({ message: 'Vui lòng nhập link phòng học bắt đầu bằng http:// hoặc https://' });
      }
    }

    const student = await User.findOne({ _id: studentId, role: 'student' });
    if (!student) return res.status(404).json({ message: 'Không tìm thấy học viên' });
    const enrollment = student.enrollments.id(enrollmentId);
    if (!enrollment) return res.status(404).json({ message: 'Không tìm thấy lớp học' });
    enrollment.meetingLink = cleanLink;
    await student.save();
    await recordAdminActivity({
      actorId: req.user.id, action: cleanLink ? 'meeting_link_updated' : 'meeting_link_removed',
      targetType: 'enrollment', targetId: enrollmentId, targetLabel: `${student.fullName} · ${enrollment.subject}`,
      details: cleanLink ? 'Đã cập nhật link phòng học.' : 'Đã xóa link phòng học.',
    });
    res.json({
      success: true,
      message: cleanLink ? 'Đã cập nhật link phòng học' : 'Đã xóa link phòng học',
      data: { studentId, enrollmentId, meetingLink: enrollment.meetingLink },
    });
  } catch (error) {
    res.status(500).json({ message: 'Không thể cập nhật link phòng học', error: error.message });
  }
};

exports.updateAdminEnrollmentStatus = async (req, res) => {
  try {
    const { studentId, enrollmentId } = req.params;
    const { status } = req.body;
    if (!mongoose.isValidObjectId(studentId) || !mongoose.isValidObjectId(enrollmentId)) {
      return res.status(400).json({ message: 'Mã học viên hoặc lớp học không hợp lệ' });
    }
    if (!['active', 'rejected'].includes(status)) {
      return res.status(400).json({ message: 'Trạng thái duyệt không hợp lệ' });
    }
    const student = await User.findOne({ _id: studentId, role: 'student' });
    if (!student) return res.status(404).json({ message: 'Không tìm thấy học viên' });
    const enrollment = student.enrollments.id(enrollmentId);
    if (!enrollment) return res.status(404).json({ message: 'Không tìm thấy yêu cầu đăng ký' });
    if (enrollment.status !== 'pending') return res.status(409).json({ message: 'Yêu cầu này đã được xử lý' });

    if (status === 'active') {
      const scheduleConflict = await findScheduleConflict({
        tutorId: enrollment.tutorId,
        studentId: student._id,
        excludeEnrollmentId: enrollment._id,
        schedule: enrollment,
      });
      if (scheduleConflict) {
        return res.status(409).json({ message: scheduleConflict.message, conflict: scheduleConflict });
      }
    }
    enrollment.status = status;
    await student.save();
    const accepted = status === 'active';
    const title = accepted ? 'Yêu cầu học đã được trung tâm duyệt' : 'Yêu cầu học chưa được chấp thuận';
    const message = accepted
      ? `Trung tâm đã duyệt lớp ${enrollment.subject} với gia sư ${enrollment.tutorName}.`
      : `Trung tâm chưa chấp thuận yêu cầu học môn ${enrollment.subject}.`;
    const tutorProfile = await Tutor.findById(enrollment.tutorId).select('userId').lean();
    const notifications = [createNotification({
      recipientId: student._id, type: accepted ? 'enrollment_accepted' : 'enrollment_rejected',
      title, message, relatedEnrollmentId: String(enrollment._id),
      dedupeKey: `admin-enrollment-${status}:${student._id}:${enrollment._id}`,
    })];
    if (tutorProfile?.userId) notifications.push(createNotification({
      recipientId: tutorProfile.userId, type: accepted ? 'enrollment_accepted' : 'enrollment_rejected',
      title: accepted ? 'Trung tâm đã duyệt lớp mới' : 'Trung tâm đã từ chối yêu cầu lớp',
      message: `${student.fullName} · ${enrollment.subject}.`, relatedEnrollmentId: String(enrollment._id),
      dedupeKey: `admin-enrollment-${status}:tutor:${tutorProfile.userId}:${enrollment._id}`,
    }));
    await Promise.all(notifications);
    await recordAdminActivity({
      actorId: req.user.id, action: accepted ? 'enrollment_approved' : 'enrollment_rejected',
      targetType: 'enrollment', targetId: enrollmentId, targetLabel: `${student.fullName} · ${enrollment.subject}`,
      details: accepted ? 'Admin đã duyệt yêu cầu đăng ký.' : 'Admin đã từ chối yêu cầu đăng ký.',
    });
    res.json({ success: true, data: { enrollmentId: String(enrollment._id), status: enrollment.status } });
  } catch (error) {
    res.status(500).json({ message: 'Không thể duyệt yêu cầu đăng ký', error: error.message });
  }
};
const { createNotification } = require('../services/notificationService');

const isValidCalendarDate = (value) => /^\d{4}-\d{2}-\d{2}$/.test(value || '')
  && !Number.isNaN(Date.parse(`${value}T00:00:00Z`))
  && new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value;

const countWeeklySessions = (startDate, endDate, dayOfWeek) => {
  const start = Date.parse(`${startDate}T00:00:00Z`);
  const end = Date.parse(`${endDate}T00:00:00Z`);
  const offset = (dayOfWeek - new Date(start).getUTCDay() + 7) % 7;
  const firstSession = start + offset * 86400000;
  return firstSession > end ? 0 : Math.floor((end - firstSession) / 604800000) + 1;
};

<<<<<<< HEAD
=======
const getCourseEndDate = (startDate, daysOfWeek, totalSessions) => {
  let date = new Date(`${startDate}T00:00:00Z`);
  let count = 0;
  for (let offset = 0; offset < 4000; offset += 1) {
    if (daysOfWeek.includes(date.getUTCDay())) count += 1;
    if (count >= totalSessions) return date.toISOString().slice(0, 10);
    date.setUTCDate(date.getUTCDate() + 1);
  }
  return '';
};

>>>>>>> 5e8aa018bc8bbe54dc3c98a7fa61a1ae45977d10
const syncStudentEnrollmentPricing = async (student) => {
  if (!student?.enrollments?.length) return false;
  const tutorIds = [...new Set(student.enrollments.map((item) => String(item.tutorId)).filter((id) => mongoose.isValidObjectId(id)))];
  if (!tutorIds.length) return false;
  const tutors = await Tutor.find({ _id: { $in: tutorIds } })
    .select('name fullName userId pricePerSession sessionsPerCourse pricePer25Min price')
    .lean();
  const tutorById = new Map(tutors.map((tutor) => [String(tutor._id), tutor]));
  const ownerIds = [...new Set(tutors.map((tutor) => String(tutor.userId || '')).filter((id) => mongoose.isValidObjectId(id)))];
  const owners = await User.find({ $or: [{ _id: { $in: ownerIds } }, { tutorProfileId: { $in: tutorIds } }] })
    .select('pricePerSession sessionsPerCourse pricePer25Min tutorProfileId')
    .lean();
  const ownerById = new Map(owners.map((owner) => [String(owner._id), owner]));
  const ownersByTutorId = new Map(owners.filter((owner) => owner.tutorProfileId).map((owner) => [String(owner.tutorProfileId), owner]));
  let changed = false;

  for (const enrollment of student.enrollments) {
    if (enrollment.feePerSession > 0 && enrollment.totalSessions > 0 && enrollment.tuitionFee > 0) continue;
    const tutor = tutorById.get(String(enrollment.tutorId));
    if (!tutor) continue;
    const owner = (tutor.userId && ownerById.get(String(tutor.userId))) || ownersByTutorId.get(String(tutor._id));
    const legacyRate = Number(tutor.pricePer25Min || owner?.pricePer25Min || tutor.price || 0);
    const feePerSession = Math.round(Number(tutor.pricePerSession || owner?.pricePerSession || legacyRate * 90 / 25));
    const days = enrollment.daysOfWeek?.length ? enrollment.daysOfWeek : [enrollment.dayOfWeek].filter(Number.isInteger);
    let totalSessions = Number(enrollment.totalSessions || tutor.sessionsPerCourse || owner?.sessionsPerCourse || 0);
    if (!totalSessions && enrollment.startDate && enrollment.endDate) {
      totalSessions = days.reduce((sum, day) => sum + countWeeklySessions(enrollment.startDate, enrollment.endDate, day), 0);
    }
    if (!Number.isFinite(feePerSession) || feePerSession <= 0 || !Number.isInteger(totalSessions) || totalSessions <= 0) continue;
    enrollment.feePerSession = feePerSession;
    enrollment.totalSessions = totalSessions;
    enrollment.tuitionFee = feePerSession * totalSessions;
    changed = true;
  }

  if (changed) await student.save();
  return changed;
};

const getDateInTimeZone = (date, timeZone) => {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${values.year}-${values.month}-${values.day}`;
};

<<<<<<< HEAD
const getTimeInTimeZone = (date, timeZone) => {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${values.hour}:${values.minute}`;
};

const addCalendarDays = (dateKey, days) => {
  const date = new Date(`${dateKey}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
};

=======
>>>>>>> 5e8aa018bc8bbe54dc3c98a7fa61a1ae45977d10
const findAuthenticatedUser = async (identity) => {
  if (identity.id) {
    const userById = await User.findById(identity.id);
    if (userById) return userById;
  }
  if (identity.email) {
    return User.findOne({ email: identity.email.toLowerCase() });
  }
  return null;
};

const ensureTutorProfile = async (user) => {
  if (user.role !== 'tutor') return null;

  let tutor = user.tutorProfileId ? await Tutor.findById(user.tutorProfileId) : null;
  if (!tutor) tutor = await Tutor.findOne({ userId: user._id });
  if (!tutor) tutor = await Tutor.findOne({ email: user.email });

  if (!tutor) {
    try {
      tutor = await Tutor.findOneAndUpdate(
        { userId: user._id },
        {
          $setOnInsert: {
            userId: user._id,
            email: user.email,
            name: user.fullName,
            fullName: user.fullName,
            title: user.title || '',
            bio: user.bio || '',
            subjectsTaught: user.subjectsTaught || [],
            pricePerSession: user.pricePerSession || Math.round(Number(user.pricePer25Min || 0) * 90 / 25),
            sessionsPerCourse: user.sessionsPerCourse || 0,
            pricePer25Min: user.pricePer25Min || 0,
          },
        },
        { new: true, upsert: true }
      );
    } catch (error) {
      if (error.code !== 11000) throw error;
      tutor = await Tutor.findOne({ userId: user._id });
      if (!tutor) throw error;
    }
  } else {
    tutor.set('userId', user._id);
    if (!tutor.get('email')) tutor.set('email', user.email);
    if (!tutor.fullName && !tutor.name) {
      tutor.fullName = user.fullName;
      tutor.name = user.fullName;
    }
    await tutor.save();
  }

  if (String(user.tutorProfileId || '') !== String(tutor._id)) {
    user.tutorProfileId = tutor._id;
    await user.save();
  }

  return tutor;
};

exports.findAuthenticatedUser = findAuthenticatedUser;
exports.ensureTutorProfile = ensureTutorProfile;
exports.syncStudentEnrollmentPricing = syncStudentEnrollmentPricing;

exports.updateTutorCourseSettings = async (req, res) => {
  try {
    const { id } = req.params;
<<<<<<< HEAD
    const { pricePerSession } = req.body || {};
    if (!mongoose.isObjectIdOrHexString(id)) {
      return res.status(400).json({ message: 'Mã gia sư không hợp lệ.' });
    }
    if (!Number.isSafeInteger(pricePerSession) || pricePerSession <= 0) {
      return res.status(400).json({ message: 'Nhập học phí một buổi là số nguyên dương.' });
=======
    const { pricePerSession, sessionsPerCourse } = req.body || {};
    if (!mongoose.isObjectIdOrHexString(id)) {
      return res.status(400).json({ message: 'Mã gia sư không hợp lệ.' });
    }
    if (!Number.isSafeInteger(pricePerSession) || pricePerSession <= 0
      || !Number.isInteger(sessionsPerCourse) || sessionsPerCourse < 1 || sessionsPerCourse > 500
      || !Number.isSafeInteger(pricePerSession * sessionsPerCourse)) {
      return res.status(400).json({ message: 'Nhập học phí nguyên dương và số buổi từ 1 đến 500.' });
>>>>>>> 5e8aa018bc8bbe54dc3c98a7fa61a1ae45977d10
    }

    const user = await User.findOne({ _id: id, role: 'tutor' });
    if (!user) return res.status(404).json({ message: 'Không tìm thấy tài khoản gia sư.' });
    const tutor = await ensureTutorProfile(user);
<<<<<<< HEAD
    tutor.set({ pricePerSession });
=======
    tutor.set({ pricePerSession, sessionsPerCourse });
>>>>>>> 5e8aa018bc8bbe54dc3c98a7fa61a1ae45977d10
    await tutor.save();
    await recordAdminActivity({
      actorId: req.user.id,
      action: 'tutor_course_settings_updated',
      targetType: 'user',
      targetId: user._id,
      targetLabel: user.fullName,
<<<<<<< HEAD
      details: `Đã cập nhật học phí: ${pricePerSession.toLocaleString('vi-VN')} ₫/buổi`,
    });
    res.json({ success: true, data: { pricePerSession } });
  } catch (error) {
    console.error('Không thể lưu cấu hình khóa học:', error.message);
    res.status(500).json({ message: 'Không thể lưu học phí của gia sư.' });
=======
      details: `Đã cập nhật khóa học: ${pricePerSession.toLocaleString('vi-VN')} ₫/buổi · ${sessionsPerCourse} buổi/khóa`,
    });
    res.json({ success: true, data: { pricePerSession, sessionsPerCourse } });
  } catch (error) {
    console.error('Không thể lưu cấu hình khóa học:', error.message);
    res.status(500).json({ message: 'Không thể lưu học phí và số buổi của gia sư.' });
>>>>>>> 5e8aa018bc8bbe54dc3c98a7fa61a1ae45977d10
  }
};

exports.enrollStudent = async (req, res) => {
  try {
<<<<<<< HEAD
    const { tutorId, subject, dayOfWeek, daysOfWeek, startTime, startDate, endDate, timeZone } = req.body;
=======
    const { tutorId, subject, dayOfWeek, daysOfWeek, startTime, startDate, timeZone } = req.body;
>>>>>>> 5e8aa018bc8bbe54dc3c98a7fa61a1ae45977d10
    const selectedDays = Array.isArray(daysOfWeek) ? daysOfWeek.map(Number) : [Number(dayOfWeek)];
    if (!mongoose.isValidObjectId(tutorId) || !subject || !String(subject).trim()) {
      return res.status(400).json({ message: 'Vui lòng chọn gia sư và môn học hợp lệ' });
    }
    if (selectedDays.length !== 2 || selectedDays.some((day) => !Number.isInteger(day) || day < 0 || day > 6)
      || new Set(selectedDays).size !== 2 || !/^([01]\d|2[0-3]):[0-5]\d$/.test(startTime || '')) {
      return res.status(400).json({ message: 'Vui lòng chọn ngày và giờ học hợp lệ' });
    }
<<<<<<< HEAD
    if (!isValidCalendarDate(startDate) || !isValidCalendarDate(endDate) || endDate < startDate) {
=======
    if (!isValidCalendarDate(startDate)) {
>>>>>>> 5e8aa018bc8bbe54dc3c98a7fa61a1ae45977d10
      return res.status(400).json({ message: 'Vui lòng chọn khoảng thời gian học hợp lệ' });
    }
    const enrollmentTimeZone = typeof timeZone === 'string' && timeZone.trim() ? timeZone.trim() : 'Asia/Ho_Chi_Minh';
    try {
      new Intl.DateTimeFormat('en-US', { timeZone: enrollmentTimeZone });
    } catch {
      return res.status(400).json({ message: 'Múi giờ của lịch học không hợp lệ' });
    }

    const student = await findAuthenticatedUser(req.user);
    if (!student || student.role !== 'student') {
      return res.status(403).json({ message: 'Chỉ học viên mới có thể đăng ký lớp học' });
    }
    if (!student.grade?.trim()) {
      return res.status(400).json({ message: 'Hãy cập nhật lớp đang học trong hồ sơ trước' });
    }

<<<<<<< HEAD
    const tutor = await Tutor.findById(tutorId).select('name fullName userId pricePerSession pricePer25Min price');
    if (!tutor) return res.status(404).json({ message: 'Không tìm thấy gia sư đã chọn' });

    const tutorOwner = tutor.userId
      ? await User.findById(tutor.userId).select('pricePerSession pricePer25Min').lean()
      : await User.findOne({ tutorProfileId: tutor._id }).select('pricePerSession pricePer25Min').lean();
    const legacyRate = Number(tutor.pricePer25Min || tutorOwner?.pricePer25Min || tutor.price || 0);
    const pricePerSession = Number(tutor.pricePerSession || tutorOwner?.pricePerSession || Math.round(legacyRate * 90 / 25));
    const durationMinutes = 90;
    if (!Number.isFinite(pricePerSession) || pricePerSession <= 0) {
      return res.status(400).json({ message: 'Trung tâm chưa thiết lập học phí cho khóa này.' });
    }
    const totalSessions = selectedDays.reduce(
      (total, day) => total + countWeeklySessions(startDate, endDate, day),
      0,
    );
    if (totalSessions <= 0) {
      return res.status(400).json({ message: 'Khoảng thời gian đã chọn không có buổi học.' });
    }
    if (totalSessions > 500) {
      return res.status(400).json({ message: 'Khóa học không thể vượt quá 500 buổi.' });
    }
    const feePerSession = Math.round(pricePerSession);
    const tuitionFee = feePerSession * totalSessions;
    if (!Number.isSafeInteger(tuitionFee)) {
      return res.status(400).json({ message: 'Tổng học phí khóa học vượt quá giới hạn cho phép.' });
    }
=======
    const tutor = await Tutor.findById(tutorId).select('name fullName userId pricePerSession sessionsPerCourse pricePer25Min price');
    if (!tutor) return res.status(404).json({ message: 'Không tìm thấy gia sư đã chọn' });

    const tutorOwner = tutor.userId
      ? await User.findById(tutor.userId).select('pricePerSession sessionsPerCourse pricePer25Min').lean()
      : await User.findOne({ tutorProfileId: tutor._id }).select('pricePerSession sessionsPerCourse pricePer25Min').lean();
    const legacyRate = Number(tutor.pricePer25Min || tutorOwner?.pricePer25Min || tutor.price || 0);
    const pricePerSession = Number(tutor.pricePerSession || tutorOwner?.pricePerSession || Math.round(legacyRate * 90 / 25));
    const durationMinutes = 90;
    const configuredSessionCount = Number(tutor.sessionsPerCourse || tutorOwner?.sessionsPerCourse || 0);
    if (!Number.isInteger(configuredSessionCount) || configuredSessionCount < 0 || configuredSessionCount > 500) {
      return res.status(400).json({ message: 'Số buổi của khóa học không hợp lệ.' });
    }
    const totalSessions = configuredSessionCount;
    if (!Number.isFinite(pricePerSession) || pricePerSession <= 0) {
      return res.status(400).json({ message: 'Trung tâm chưa thiết lập học phí cho khóa này.' });
    }
    if (totalSessions === 0) {
      return res.status(400).json({ message: 'Trung tâm chưa thiết lập số buổi cho khóa này.' });
    }
    const endDate = getCourseEndDate(startDate, selectedDays, totalSessions);
    if (!endDate) return res.status(400).json({ message: 'Không thể tự tính thời hạn khóa học.' });
    const feePerSession = Math.round(pricePerSession);
    const tuitionFee = feePerSession * totalSessions;
>>>>>>> 5e8aa018bc8bbe54dc3c98a7fa61a1ae45977d10

    const cleanSubject = String(subject).trim();
    const existingEnrollment = student.enrollments.find(
      (item) => item.tutorId.toString() === tutor._id.toString()
        && item.subject.toLocaleLowerCase('vi-VN') === cleanSubject.toLocaleLowerCase('vi-VN')
        && item.status !== 'rejected'
    );
    if (existingEnrollment) {
      return res.status(409).json({ message: 'Bạn đã có lớp học này trong danh sách' });
    }

    const scheduleConflict = await findScheduleConflict({
      tutorId: tutor._id,
      studentId: student._id,
      schedule: { daysOfWeek: selectedDays, startTime, startDate, endDate, durationMinutes, timeZone: enrollmentTimeZone },
    });
    if (scheduleConflict) {
      return res.status(409).json({ message: scheduleConflict.message, conflict: scheduleConflict });
    }
    student.enrollments.push({
      tutorId: tutor._id,
      tutorName: tutor.fullName || tutor.name,
      subject: cleanSubject,
      className: student.grade,
      dayOfWeek: selectedDays[0],
      daysOfWeek: selectedDays,
      startTime,
      startDate,
      endDate,
      timeZone: enrollmentTimeZone,
      durationMinutes,
      feePerSession,
      totalSessions,
      tuitionFee,
      attendanceStatus: 'pending',
      status: 'pending'
    });
    await student.save();

    res.status(201).json({
      message: 'Đã thêm lớp học vào hồ sơ',
      data: student.enrollments[student.enrollments.length - 1]
    });
  } catch (error) {
    res.status(500).json({ message: 'Không thể thêm lớp học', error: error.message });
  }
};

exports.markEnrollmentAttendance = async (req, res) => {
  try {
    const student = await findAuthenticatedUser(req.user);
    if (!student || student.role !== 'student') return res.status(403).json({ message: 'Chỉ học viên mới có thể điểm danh' });
    const enrollment = student.enrollments.id(req.params.enrollmentId);
    if (!enrollment) return res.status(404).json({ message: 'Không tìm thấy lớp học' });
    if (enrollment.status === 'pending' || enrollment.status === 'rejected') {
      return res.status(409).json({ message: 'Lớp học chưa được gia sư xác nhận' });
    }
    if (enrollment.paymentStatus !== 'paid') {
      return res.status(409).json({ message: 'H\u1ecdc ph\u00ed ch\u01b0a \u0111\u01b0\u1ee3c gia s\u01b0 x\u00e1c nh\u1eadn n\u00ean ch\u01b0a th\u1ec3 \u0111i\u1ec3m danh.' });
    }    enrollment.attendanceStatus = 'attended';
    enrollment.attendedAt = new Date();
    await student.save();
    res.json({ message: 'Điểm danh thành công', data: enrollmentForStudent(enrollment.toObject()) });
  } catch (error) {
    res.status(500).json({ message: 'Không thể điểm danh', error: error.message });
  }
};

// 1. API ĐĂNG KÝ (POST /api/auth/register)
exports.register = async (req, res) => {
  try {
    const { fullName, email, password, role, phone } = req.body;
    if (role !== undefined && !['student', 'tutor'].includes(role)) {
      return res.status(400).json({ message: 'Chỉ có thể đăng ký tài khoản học viên hoặc gia sư.' });
    }

    // Kiểm tra xem email đã tồn tại chưa
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'Email này đã được sử dụng' });
    }

    // Băm (mã hóa) mật khẩu bằng bcrypt
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Tạo user mới
    const newUser = new User({
      fullName,
      email,
      password: hashedPassword, // Lưu mật khẩu đã mã hóa
      role: role || 'student',
      phone
    });

    await newUser.save();

    const token = jwt.sign(
      { id: newUser._id.toString(), email: newUser.email, role: newUser.role },
      sessionSecret,
      { expiresIn: '1d' }
    );

    res.status(201).json({
      token,
      message: 'Đăng ký tài khoản thành công!',
      user: {
        id: newUser._id,
        fullName: newUser.fullName,
        email: newUser.email,
        role: newUser.role
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server khi đăng ký', error: error.message });
  }
};

// 2. API ĐĂNG NHẬP (POST /api/auth/login)
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Kiểm tra user có tồn tại không
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ message: 'Email hoặc mật khẩu không chính xác!' });
    }

    // So sánh mật khẩu nhập vào với mật khẩu đã băm trong Database
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Email hoặc mật khẩu không chính xác!' });
    }
    if (user.status === 'blocked') {
      return res.status(403).json({ message: 'Tài khoản đã bị tạm khóa. Vui lòng liên hệ trung tâm.' });
    }

    // Sinh mã JWT Token chứa ID và Role của user
    const token = jwt.sign(
      { id: user._id.toString(), email: user.email, role: user.role },
      sessionSecret,
      { expiresIn: '1d' } // Token có hiệu lực 1 ngày
    );

    res.status(200).json({
      message: 'Đăng nhập thành công!',
      token,
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server khi đăng nhập', error: error.message });
  }
};

const enrollmentForStudent = (enrollment) => {
  delete enrollment.tutorPayout;
  delete enrollment.paymentConfirmedBy;
  if (enrollment.status !== 'active' || enrollment.paymentStatus !== 'paid') {
    delete enrollment.meetingLink;
    delete enrollment.curriculumLink;
    delete enrollment.materials;
  }
  return enrollment;
};

const profileForAccount = (user) => {
  const profile = user.toObject();
  delete profile.password;
  (profile.enrollments || []).forEach(enrollmentForStudent);
  return profile;
};

// 3. CẬP NHẬT HỒ SƠ & KỸ NĂNG CÁ NHÂN (PUT /api/auth/profile)
exports.getProfile = async (req, res) => {
  try {
    const user = await findAuthenticatedUser(req.user);
    if (!user) return res.status(404).json({ message: 'Không tìm thấy người dùng' });
    if (user.role === 'student') await syncStudentEnrollmentPricing(user);
    res.json({ success: true, data: profileForAccount(user) });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi khi tải hồ sơ', error: error.message });
  }
};

exports.updateProfile = async (req, res) => {
  try {
    const {
      fullName,
      phone,
      gender,
      birthYear,
      region,
      city,
      educationLevel,
      institution,
      major,
      grade,
      parentName,
      parentPhone,
      subjectsTaught,
      hourlyRate,
      title,
      bio,
    } = req.body;
    const updates = {
      fullName,
      phone,
      gender,
      birthYear,
      region,
      city,
      educationLevel,
      institution,
      major,
      grade,
      parentName,
      parentPhone,
      subjectsTaught,
      hourlyRate,
      title,
      bio,
    };
    Object.keys(updates).forEach((key) => updates[key] === undefined && delete updates[key]);

    const currentUser = await findAuthenticatedUser(req.user);
    if (!currentUser) {
      return res.status(404).json({ message: 'Không tìm thấy người dùng của phiên đăng nhập này' });
    }
    const updatedUser = await User.findByIdAndUpdate(
      currentUser._id,
      updates,
      { new: true, runValidators: true }
    ).select('-password');

    if (!updatedUser) {
      return res.status(404).json({ message: 'Không tìm thấy người dùng!' });
    }

    const profile = profileForAccount(updatedUser);
    if (updatedUser.role === 'tutor') {
      const tutor = await ensureTutorProfile(updatedUser);
      tutor.set({
        name: updatedUser.fullName,
        fullName: updatedUser.fullName,
        title: updatedUser.title || '',
        bio: updatedUser.bio || '',
        gender: updatedUser.gender || '',
        birthYear: updatedUser.birthYear || null,
        region: updatedUser.region || '',
        city: updatedUser.city || '',
        educationLevel: updatedUser.educationLevel || '',
        institution: updatedUser.institution || '',
        major: updatedUser.major || '',
        subjectsTaught: updatedUser.subjectsTaught || [],
      });
      await tutor.save();
      profile.pricePerSession = tutor.pricePerSession || updatedUser.pricePerSession
        || Math.round(Number(tutor.pricePer25Min || updatedUser.pricePer25Min || tutor.price || 0) * 90 / 25);
    }

    res.status(200).json({
      success: true,
      message: 'Cập nhật hồ sơ thành công!',
      data: profile
    });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server khi cập nhật hồ sơ', error: error.message });
  }
};

exports.getTutorDashboard = async (req, res) => {
  try {
    const user = await findAuthenticatedUser(req.user);
    if (!user || user.role !== 'tutor') {
      return res.status(403).json({ message: 'Chỉ gia sư mới có thể xem bảng điều khiển này' });
    }

    const tutor = await ensureTutorProfile(user);
    const students = await User.find({
      role: 'student',
      'enrollments.tutorId': tutor._id,
    }).select('fullName grade enrollments').lean();

    const enrollments = students.flatMap((student) => student.enrollments
      .filter((enrollment) => String(enrollment.tutorId) === String(tutor._id) && enrollment.status !== 'rejected')
      .map((enrollment) => ({
        _id: String(enrollment._id),
        studentId: String(student._id),
        studentName: student.fullName,
        grade: student.grade,
        subject: enrollment.subject,
        className: enrollment.className,
        dayOfWeek: enrollment.dayOfWeek,
        daysOfWeek: enrollment.daysOfWeek?.length ? enrollment.daysOfWeek : [enrollment.dayOfWeek].filter(Number.isInteger),
        startTime: enrollment.startTime,
        startDate: enrollment.startDate,
        endDate: enrollment.endDate,
        timeZone: enrollment.timeZone || 'Asia/Ho_Chi_Minh',
        durationMinutes: enrollment.durationMinutes,
        feePerSession: enrollment.feePerSession || 0,
        totalSessions: enrollment.totalSessions || 0,
        tuitionFee: enrollment.tuitionFee || 0,
        paymentStatus: enrollment.paymentStatus || 'unpaid',
        paymentMode: enrollment.paymentMode || 'manual',
        paymentSubmittedAt: enrollment.paymentSubmittedAt || null,
        paidAt: enrollment.paidAt || null,
        paymentRecipient: enrollment.paymentRecipient || null,
        tutorPayout: enrollment.tutorPayout ? {
          amount: enrollment.tutorPayout.amount,
          paidAt: enrollment.tutorPayout.paidAt,
        } : null,
        materials: (enrollment.materials || []).map((material) => ({
          _id: String(material._id),
          name: material.name,
          mimeType: material.mimeType,
          size: material.size,
          uploadedAt: material.uploadedAt,
        })),
        meetingLink: enrollment.meetingLink || '',
        curriculumLink: enrollment.curriculumLink || '',
        sessions: enrollment.sessions || [],
<<<<<<< HEAD
        cancellationRequests: enrollment.cancellationRequests || [],
=======
>>>>>>> 5e8aa018bc8bbe54dc3c98a7fa61a1ae45977d10
        status: enrollment.status || 'active',
        enrolledAt: enrollment.enrolledAt,
      })));

    res.json({
      success: true,
      data: {
        profile: {
          fullName: user.fullName,
          email: user.email,
          phone: user.phone,
          avatar: user.avatar || '',
          gender: user.gender || '',
          birthYear: user.birthYear || null,
          region: user.region || '',
          city: user.city || '',
          educationLevel: user.educationLevel || '',
          institution: user.institution || '',
          major: user.major || '',
          title: user.title || '',
          subjectsTaught: user.subjectsTaught || [],
          pricePerSession: tutor.pricePerSession || user.pricePerSession || Math.round(Number(tutor.pricePer25Min || user.pricePer25Min || tutor.price || 0) * 90 / 25),
          pricePer25Min: user.pricePer25Min || tutor.pricePer25Min || tutor.price || 0,
          bio: user.bio || '',
        },
        tutorProfileId: String(tutor._id),
        enrollments,
      },
    });
  } catch (error) {
    res.status(500).json({ message: 'Không thể tải bảng điều khiển gia sư', error: error.message });
  }
};

exports.updateTutorEnrollmentStatus = async (req, res) => {
  try {
    const user = await findAuthenticatedUser(req.user);
    if (!user || user.role !== 'tutor') {
      return res.status(403).json({ message: 'Chỉ gia sư mới có thể xử lý yêu cầu học' });
    }

    const { status } = req.body;
    if (!['active', 'rejected'].includes(status)) {
      return res.status(400).json({ message: 'Trạng thái xử lý không hợp lệ' });
    }
    if (!mongoose.isValidObjectId(req.params.studentId)) {
      return res.status(400).json({ message: 'Mã học viên không hợp lệ' });
    }

    const tutor = await ensureTutorProfile(user);
    const student = await User.findOne({ _id: req.params.studentId, role: 'student' });
    if (!student) return res.status(404).json({ message: 'Không tìm thấy học viên' });

    const enrollment = student.enrollments.id(req.params.enrollmentId);
    if (!enrollment || String(enrollment.tutorId) !== String(tutor._id)) {
      return res.status(404).json({ message: 'Không tìm thấy yêu cầu học này' });
    }
    if (enrollment.status !== 'pending') {
      return res.status(409).json({ message: 'Yêu cầu này đã được xử lý trước đó' });
    }

    if (status === 'active') {
      const scheduleConflict = await findScheduleConflict({
        tutorId: tutor._id,
        studentId: student._id,
        excludeEnrollmentId: enrollment._id,
        schedule: enrollment,
      });
      if (scheduleConflict) {
        return res.status(409).json({ message: scheduleConflict.message, conflict: scheduleConflict });
      }
    }
    enrollment.status = status;
    await student.save();
    const accepted = status === 'active';
    await createNotification({
      recipientId: student._id,
      type: accepted ? 'enrollment_accepted' : 'enrollment_rejected',
      title: accepted ? 'Gia sư đã nhận yêu cầu học' : 'Gia sư chưa thể nhận yêu cầu',
      message: accepted
        ? `Gia sư ${user.fullName} đã đồng ý dạy môn ${enrollment.subject}.`
        : `Gia sư ${user.fullName} đã từ chối yêu cầu học môn ${enrollment.subject}.`,
      relatedEnrollmentId: String(enrollment._id),
      dedupeKey: `enrollment-${status}:${student._id}:${enrollment._id}`,
    });
    res.json({ success: true, data: { enrollmentId: String(enrollment._id), status } });
  } catch (error) {
    res.status(500).json({ message: 'Không thể xử lý yêu cầu học', error: error.message });
  }
};

exports.completeTutorLesson = async (req, res) => {
  try {
    const user = await findAuthenticatedUser(req.user);
    if (!user || user.role !== 'tutor') {
      return res.status(403).json({ message: 'Chỉ gia sư mới có thể hoàn tất buổi học' });
    }
    if (!mongoose.isValidObjectId(req.params.studentId)) {
      return res.status(400).json({ message: 'Mã học viên không hợp lệ' });
    }
    const { lessonDate } = req.params;
    if (!isValidCalendarDate(lessonDate)) {
      return res.status(400).json({ message: 'Ngày buổi học không hợp lệ' });
    }
    const { rating, feedback = '' } = req.body;
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({ message: 'Vui lòng chọn mức đánh giá từ 1 đến 5 sao' });
    }
    if (typeof feedback !== 'string' || feedback.length > 1000) {
      return res.status(400).json({ message: 'Nhận xét không được vượt quá 1000 ký tự' });
    }

    const tutor = await ensureTutorProfile(user);
    const student = await User.findOne({ _id: req.params.studentId, role: 'student' });
    if (!student) return res.status(404).json({ message: 'Không tìm thấy học viên' });
    const enrollment = student.enrollments.id(req.params.enrollmentId);
    if (!enrollment || String(enrollment.tutorId) !== String(tutor._id)) {
      return res.status(404).json({ message: 'Không tìm thấy lớp học này' });
    }
    if (enrollment.status === 'pending' || enrollment.status === 'rejected') {
      return res.status(409).json({ message: 'Chỉ lớp đã được xác nhận mới có thể hoàn tất buổi học' });
    }
    if (enrollment.paymentStatus !== 'paid') {
      return res.status(409).json({ message: 'H\u1ecdc ph\u00ed ch\u01b0a \u0111\u01b0\u1ee3c gia s\u01b0 x\u00e1c nh\u1eadn n\u00ean ch\u01b0a th\u1ec3 ho\u00e0n t\u1ea5t bu\u1ed5i h\u1ecdc.' });
    }    const scheduledDays = enrollment.daysOfWeek?.length ? enrollment.daysOfWeek : [enrollment.dayOfWeek];
    if (enrollment.dayOfWeek === undefined
      || !scheduledDays.includes(new Date(`${lessonDate}T00:00:00Z`).getUTCDay())) {
      return res.status(400).json({ message: 'Ngày chọn không khớp với lịch học hàng tuần của lớp' });
    }
    if ((enrollment.startDate && lessonDate < enrollment.startDate)
      || (enrollment.endDate && lessonDate > enrollment.endDate)) {
      return res.status(400).json({ message: 'Ngày chọn nằm ngoài thời hạn của lớp học' });
    }
    const lessonTimeZone = enrollment.timeZone || 'Asia/Ho_Chi_Minh';
    if (lessonDate > getDateInTimeZone(new Date(), lessonTimeZone)) {
      return res.status(400).json({ message: 'Không thể đánh dấu hoàn thành một buổi học trong tương lai' });
    }

    const existingSession = enrollment.sessions.find((session) => session.lessonDate === lessonDate);
    if (existingSession?.completedAt) {
      return res.status(409).json({ message: 'Buổi học này đã được hoàn tất và đánh giá' });
    }
    const completedCount = enrollment.sessions.filter((session) => session.completedAt).length;
    if (!existingSession && enrollment.totalSessions > 0 && completedCount >= enrollment.totalSessions) {
      return res.status(409).json({ message: 'Khóa học đã ghi nhận đủ số buổi đã thống nhất' });
    }
    const session = existingSession || enrollment.sessions.create({ lessonDate });
    session.completedAt = new Date();
    session.completedBy = user._id;
    session.rating = rating;
    session.feedback = feedback.trim();
    session.ratedAt = new Date();
    if (!existingSession) enrollment.sessions.push(session);
    await student.save();

    const dateLabel = new Date(`${lessonDate}T00:00:00Z`).toLocaleDateString('vi-VN', { timeZone: 'UTC' });
    await Promise.all([
      createNotification({
        recipientId: student._id,
        type: 'lesson_completed',
        title: 'Buổi học đã hoàn thành',
        message: `Gia sư ${user.fullName} đã xác nhận hoàn thành buổi ${enrollment.subject} ngày ${dateLabel}.`,
        relatedEnrollmentId: String(enrollment._id),
        lessonDate,
        dedupeKey: `lesson-completed:${student._id}:${enrollment._id}:${lessonDate}`,
      }),
      createNotification({
        recipientId: student._id,
        type: 'lesson_reviewed',
        title: 'Gia sư đã đánh giá buổi học',
        message: `Buổi ${enrollment.subject} được đánh giá ${rating}/5 sao.${feedback.trim() ? ` Nhận xét: ${feedback.trim()}` : ''}`,
        relatedEnrollmentId: String(enrollment._id),
        lessonDate,
        dedupeKey: `lesson-reviewed:${student._id}:${enrollment._id}:${lessonDate}`,
      }),
    ]);

    res.json({
      success: true,
      message: 'Đã hoàn tất và đánh giá buổi học',
      data: { lessonDate, completedAt: session.completedAt, rating: session.rating, feedback: session.feedback },
    });
  } catch (error) {
    res.status(500).json({ message: 'Không thể hoàn tất buổi học', error: error.message });
  }
};

<<<<<<< HEAD
exports.requestTutorLessonCancellation = async (req, res) => {
  try {
    const user = await findAuthenticatedUser(req.user);
    if (!user || user.role !== 'tutor') {
      return res.status(403).json({ message: 'Chỉ gia sư mới có thể gửi yêu cầu hủy ca dạy' });
    }
    if (!mongoose.isValidObjectId(req.params.studentId) || !mongoose.isValidObjectId(req.params.enrollmentId)) {
      return res.status(400).json({ message: 'Mã học viên hoặc lớp học không hợp lệ' });
    }

    const { lessonDate } = req.params;
    if (!isValidCalendarDate(lessonDate)) {
      return res.status(400).json({ message: 'Ngày ca học không hợp lệ' });
    }
    const { reason, proposedSchedules } = req.body || {};
    const cleanReason = typeof reason === 'string' ? reason.trim() : '';
    if (!cleanReason || cleanReason.length > 500) {
      return res.status(400).json({ message: 'Vui lòng nhập lý do hủy ca (tối đa 500 ký tự)' });
    }
    if (!Array.isArray(proposedSchedules) || proposedSchedules.length < 1 || proposedSchedules.length > 3) {
      return res.status(400).json({ message: 'Vui lòng đề xuất từ 1 đến 3 lịch học bù' });
    }

    const tutor = await ensureTutorProfile(user);
    const student = await User.findOne({ _id: req.params.studentId, role: 'student' });
    if (!student) return res.status(404).json({ message: 'Không tìm thấy học viên' });
    const enrollment = student.enrollments.id(req.params.enrollmentId);
    if (!enrollment || String(enrollment.tutorId) !== String(tutor._id)) {
      return res.status(404).json({ message: 'Không tìm thấy lớp học này' });
    }
    if (enrollment.status !== 'active' || enrollment.paymentStatus !== 'paid') {
      return res.status(409).json({ message: 'Chỉ lớp đang hoạt động và đã xác nhận học phí mới có thể gửi yêu cầu hủy ca' });
    }

    const timeZone = enrollment.timeZone || 'Asia/Ho_Chi_Minh';
    const today = getDateInTimeZone(new Date(), timeZone);
    const currentTime = getTimeInTimeZone(new Date(), timeZone);
    const scheduledDays = enrollment.daysOfWeek?.length ? enrollment.daysOfWeek : [enrollment.dayOfWeek];
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(enrollment.startTime || '')
      || !scheduledDays.includes(new Date(`${lessonDate}T00:00:00Z`).getUTCDay())
      || (enrollment.startDate && lessonDate < enrollment.startDate)
      || (enrollment.endDate && lessonDate > enrollment.endDate)) {
      return res.status(400).json({ message: 'Ngày ca học không khớp với lịch hoặc thời hạn của lớp' });
    }
    if (lessonDate < today || (lessonDate === today && enrollment.startTime && enrollment.startTime <= currentTime)) {
      return res.status(409).json({ message: 'Không thể gửi yêu cầu hủy cho ca học đã bắt đầu hoặc đã qua' });
    }
    if (enrollment.sessions?.some((session) => session.lessonDate === lessonDate && session.completedAt)) {
      return res.status(409).json({ message: 'Ca học này đã được ghi nhận hoàn thành' });
    }

    const hasPendingRequest = enrollment.cancellationRequests?.some(
      (request) => request.lessonDate === lessonDate && request.status === 'pending',
    );
    if (hasPendingRequest) {
      return res.status(409).json({ message: 'Ca học này đã có yêu cầu hủy đang chờ giáo vụ xử lý' });
    }

    const latestProposalDate = addCalendarDays(today, 7);
    const seenSchedules = new Set();
    const validatedSchedules = [];
    for (const proposal of proposedSchedules) {
      if (!proposal || typeof proposal.date !== 'string' || typeof proposal.time !== 'string'
        || !isValidCalendarDate(proposal.date) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(proposal.time)) {
        return res.status(400).json({ message: 'Mỗi lịch học bù cần có ngày và giờ hợp lệ' });
      }
      if (proposal.date < today || proposal.date > latestProposalDate) {
        return res.status(400).json({ message: 'Lịch học bù phải nằm trong 7 ngày tới' });
      }
      if (proposal.date === today && proposal.time <= currentTime) {
        return res.status(400).json({ message: 'Giờ học bù phải nằm trong tương lai' });
      }
      const key = `${proposal.date}T${proposal.time}`;
      if (seenSchedules.has(key)) {
        return res.status(400).json({ message: 'Các lịch học bù không được trùng nhau' });
      }
      seenSchedules.add(key);
      validatedSchedules.push({ date: proposal.date, time: proposal.time });
    }

    const administrators = await User.find({ role: 'admin', status: { $ne: 'blocked' } }).select('_id').lean();
    if (!administrators.length) {
      return res.status(503).json({ message: 'Hiện chưa có giáo vụ trực tuyến để nhận yêu cầu này. Vui lòng thử lại sau.' });
    }

    const cancellationRequest = {
      lessonDate,
      reason: cleanReason,
      proposedSchedules: validatedSchedules,
      status: 'pending',
      submittedAt: new Date(),
    };
    enrollment.cancellationRequests.push(cancellationRequest);
    await student.save();

    const savedCancellationRequest = enrollment.cancellationRequests[enrollment.cancellationRequests.length - 1];
    const proposalLabel = validatedSchedules.map(({ date, time }) => `${date} ${time}`).join(', ');
    let notificationWarning = '';
    try {
      await Promise.all(administrators.map((administrator) => createNotification({
        recipientId: administrator._id,
        type: 'lesson_cancellation_requested',
        title: 'Gia sư gửi yêu cầu hủy ca',
        message: `${user.fullName} · ${student.fullName} · ${enrollment.subject} ngày ${lessonDate}. Lý do: ${cleanReason}. Lịch đề xuất: ${proposalLabel}.`,
        relatedEnrollmentId: String(enrollment._id),
        lessonDate,
        dedupeKey: `lesson-cancellation:${savedCancellationRequest._id}`,
      })));
    } catch (error) {
      console.error('Cancellation request saved but admin notification failed:', error.message);
      notificationWarning = ' Yêu cầu đã lưu nhưng thông báo giáo vụ chưa gửi được; vui lòng liên hệ giáo vụ trực tiếp.';
    }

    res.status(201).json({
      success: true,
      message: `Yêu cầu hủy ca đã được gửi đến giáo vụ. Lịch học vẫn giữ nguyên cho đến khi được duyệt.${notificationWarning}`,
      data: {
        _id: String(savedCancellationRequest._id),
        lessonDate,
        reason: cleanReason,
        status: 'pending',
        proposedSchedules: validatedSchedules,
        submittedAt: savedCancellationRequest.submittedAt,
      },
    });
  } catch (error) {
    res.status(500).json({ message: 'Không thể gửi yêu cầu hủy ca học', error: error.message });
  }
};

=======
>>>>>>> 5e8aa018bc8bbe54dc3c98a7fa61a1ae45977d10
// 4. ĐỔI MẬT KHẨU (PUT /api/auth/change-password)
exports.changePassword = async (req, res) => {
  try {
    const { oldPassword, newPassword } = req.body;

    const user = await findAuthenticatedUser(req.user);
    if (!user) {
      return res.status(404).json({ message: 'Không tìm thấy người dùng!' });
    }

    // Kiểm tra mật khẩu cũ có đúng không
    const isMatch = await bcrypt.compare(oldPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Mật khẩu cũ không chính xác!' });
    }

    // Mã hóa mật khẩu mới
    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(newPassword, salt);
    await user.save();

    res.status(200).json({
      success: true,
      message: 'Đổi mật khẩu thành công!'
    });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server khi đổi mật khẩu', error: error.message });
  }
};

// 5. ADMIN KHÓA / CẬP NHẬT TRẠNG THÁI TÀI KHOẢN (PUT /api/auth/admin/status/:id)
exports.updateUserStatus = async (req, res) => {
  try {
    const targetUserId = req.params.id;
    const { status } = req.body;
    if (!['active', 'blocked'].includes(status)) {
      return res.status(400).json({ message: 'Trạng thái tài khoản không hợp lệ' });
    }
    if (String(req.user?.id) === String(targetUserId)) {
      return res.status(400).json({ message: 'Bạn không thể đổi trạng thái tài khoản của chính mình' });
    }

    const user = await User.findByIdAndUpdate(
      targetUserId,
      { status },
      { new: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({ message: 'Không tìm thấy tài khoản cần khóa!' });
    }

    await recordAdminActivity({
      actorId: req.user.id, action: status === 'blocked' ? 'account_blocked' : 'account_unblocked',
      targetType: 'user', targetId: user._id, targetLabel: user.fullName,
      details: `Admin đã ${status === 'blocked' ? 'khóa' : 'mở khóa'} tài khoản ${user.email}.`,
    });

    res.status(200).json({
      success: true,
      message: `Đã cập nhật trạng thái tài khoản thành: ${status}`,
      data: user
    });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server khi cập nhật trạng thái', error: error.message });
  }
};

// 6. ADMIN XÓA TÀI KHOẢN (DELETE /api/auth/admin/:id)
exports.deleteUserByAdmin = async (req, res) => {
  try {
    const targetUserId = req.params.id;
    if (String(req.user?.id) === String(targetUserId)) {
      return res.status(400).json({ message: 'Bạn không thể xóa tài khoản của chính mình' });
    }

    const user = await User.findOneAndDelete({
      _id: targetUserId,
      enrollments: { $not: { $elemMatch: {
        paymentRecipient: 'center',
        paymentStatus: { $in: ['paid', 'pending_confirmation'] },
      } } },
    });
    if (!user) {
      if (await User.exists({ _id: targetUserId })) {
        return res.status(409).json({ message: 'Tài khoản có hồ sơ học phí của trung tâm. Hãy khóa tài khoản để giữ số liệu.' });
      }
      return res.status(404).json({ message: 'Không tìm thấy tài khoản để xóa!' });
    }

    res.status(200).json({
      success: true,
      message: 'Đã xóa tài khoản vĩnh viễn khỏi hệ thống!'
    });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server khi xóa tài khoản', error: error.message });
  }
};
