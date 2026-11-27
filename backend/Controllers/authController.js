const User = require('../models/User');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Tutor = require('../models/Tutor');
const AdminAuditLog = require('../models/AdminAuditLog');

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
      User.find({ role: 'tutor' }).select('fullName email phone status title bio subjectsTaught educationLevel institution major tutorProfileId rating reviewCount').lean(),
      Tutor.find().select('userId email').lean(),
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
      startTime: enrollment.startTime || '',
      startDate: enrollment.startDate || '',
      endDate: enrollment.endDate || '',
      durationMinutes: enrollment.durationMinutes || 90,
      status: enrollment.status || 'active',
      meetingLink: enrollment.meetingLink || '',
      curriculumLink: enrollment.curriculumLink || '',
      sessions: enrollment.sessions || [],
    })));

    const tutorIdByUserId = new Map(tutorProfiles.filter((profile) => profile.userId).map((profile) => [String(profile.userId), String(profile._id)]));
    const tutorIdByEmail = new Map(tutorProfiles.filter((profile) => profile.email).map((profile) => [String(profile.email).toLowerCase(), String(profile._id)]));
    const tutorDirectory = tutorUsers.map((tutor) => {
      const tutorId = String(tutor.tutorProfileId || tutorIdByUserId.get(String(tutor._id)) || tutorIdByEmail.get(String(tutor.email).toLowerCase()) || '');
      const tutorClasses = classRows.filter((item) => item.tutorId === tutorId);
      return {
        _id: String(tutor._id), fullName: tutor.fullName, email: tutor.email, phone: tutor.phone || '',
        status: tutor.status || 'active', title: tutor.title || '', bio: tutor.bio || '',
        subjects: tutor.subjectsTaught || [], educationLevel: tutor.educationLevel || '',
        institution: tutor.institution || '', major: tutor.major || '', rating: tutor.rating || 0,
        reviewCount: tutor.reviewCount || 0, classCount: tutorClasses.filter((item) => item.status === 'active').length,
        pendingCount: tutorClasses.filter((item) => item.status === 'pending').length,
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
        stats: { totalUsers, students, tutors, blockedUsers, pendingEnrollments: pendingRows[0]?.total || 0 },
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
    res.status(500).json({ message: 'Không thể tải dữ liệu quản trị từ MongoDB', error: error.message });
  }
};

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

exports.enrollStudent = async (req, res) => {
  try {
    const { tutorId, subject, dayOfWeek, startTime, startDate, endDate, timeZone } = req.body;
    if (!mongoose.isValidObjectId(tutorId) || !subject || !String(subject).trim()) {
      return res.status(400).json({ message: 'Vui lòng chọn gia sư và môn học hợp lệ' });
    }
    if (!Number.isInteger(Number(dayOfWeek)) || Number(dayOfWeek) < 0 || Number(dayOfWeek) > 6 || !/^([01]\d|2[0-3]):[0-5]\d$/.test(startTime || '')) {
      return res.status(400).json({ message: 'Vui lòng chọn ngày và giờ học hợp lệ' });
    }
    if (!isValidCalendarDate(startDate) || !isValidCalendarDate(endDate) || startDate > endDate) {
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

    const tutor = await Tutor.findById(tutorId).select('name fullName');
    if (!tutor) return res.status(404).json({ message: 'Không tìm thấy gia sư đã chọn' });

    const cleanSubject = String(subject).trim();
    const existingEnrollment = student.enrollments.find(
      (item) => item.tutorId.toString() === tutor._id.toString()
        && item.subject.toLocaleLowerCase('vi-VN') === cleanSubject.toLocaleLowerCase('vi-VN')
        && item.status !== 'rejected'
    );
    if (existingEnrollment) {
      return res.status(409).json({ message: 'Bạn đã có lớp học này trong danh sách' });
    }

    student.enrollments.push({
      tutorId: tutor._id,
      tutorName: tutor.fullName || tutor.name,
      subject: cleanSubject,
      className: student.grade,
      dayOfWeek: Number(dayOfWeek),
      startTime,
      startDate,
      endDate,
      timeZone: enrollmentTimeZone,
      durationMinutes: 90,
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
    enrollment.attendanceStatus = 'attended';
    enrollment.attendedAt = new Date();
    await student.save();
    res.json({ message: 'Điểm danh thành công', data: enrollment });
  } catch (error) {
    res.status(500).json({ message: 'Không thể điểm danh', error: error.message });
  }
};

// 1. API ĐĂNG KÝ (POST /api/auth/register)
exports.register = async (req, res) => {
  try {
    const { fullName, email, password, role, phone } = req.body;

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

    res.status(201).json({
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
      process.env.JWT_SECRET || 'secretkey',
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

// 3. CẬP NHẬT HỒ SƠ & KỸ NĂNG CÁ NHÂN (PUT /api/auth/profile)
exports.getProfile = async (req, res) => {
  try {
    const user = await findAuthenticatedUser(req.user);
    if (!user) return res.status(404).json({ message: 'Không tìm thấy người dùng' });
    res.json({ success: true, data: user.toObject({ transform: (_doc, result) => { delete result.password; return result; } }) });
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
      pricePer25Min,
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
      pricePer25Min,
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
        pricePer25Min: updatedUser.pricePer25Min || 0,
        price: updatedUser.pricePer25Min || 0,
      });
      await tutor.save();
    }

    res.status(200).json({
      success: true,
      message: 'Cập nhật hồ sơ thành công!',
      data: updatedUser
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
        startTime: enrollment.startTime,
        startDate: enrollment.startDate,
        endDate: enrollment.endDate,
        timeZone: enrollment.timeZone || 'Asia/Ho_Chi_Minh',
        durationMinutes: enrollment.durationMinutes,
        meetingLink: enrollment.meetingLink || '',
        curriculumLink: enrollment.curriculumLink || '',
        sessions: enrollment.sessions || [],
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
    if (enrollment.dayOfWeek === undefined
      || new Date(`${lessonDate}T00:00:00Z`).getUTCDay() !== enrollment.dayOfWeek) {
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

    const user = await User.findByIdAndDelete(targetUserId);
    if (!user) {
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
