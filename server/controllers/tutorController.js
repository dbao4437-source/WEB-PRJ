const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Tutor = require('../models/Tutor');
const BookingRequest = require('../models/Booking');
const { resolveTutorAvatar } = require('../data/tutorAvatars');
const {
  contactConflict,
  computeFreeAvailability,
  createTutor: createTutorRecord,
  findAdminTutors,
  findPublicTutors,
  findTutorById,
  findTutorByUserId,
  getBookedSlotsForTutor,
  normalizePagination,
  normalizeTutorInput,
  tutorDTO,
  validateTutorInput,
} = require('../services/tutorService');

const emailIsValid = value => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || '').trim());
const cleanContact = input => ({
  ...input,
  ...(input.phone !== undefined ? { phone: String(input.phone).replace(/[\s.\-()]/g, '') } : {}),
  ...(input.contactEmail !== undefined ? { contactEmail: String(input.contactEmail).trim().toLowerCase() } : {}),
});

// === LongNhat legacy compatibility handlers (used by /api/auth/tutors) ===
const formatTutorLegacy = (tutor) => {
  const data = typeof tutor.toObject === 'function' ? tutor.toObject() : tutor;
  const fullName = data.fullName || data.name || 'Giảng viên TutorCenter';
  return {
    _id: data._id,
    name: data.name || data.fullName,
    fullName,
    subjectsTaught: data.subjectsTaught?.length ? data.subjectsTaught : data.subjects || data.specialties || data.expertise || [],
    subjects: data.subjects || data.subjectsTaught || data.specialties || data.expertise || [],
    title: data.title || '',
    bio: data.bio || '',
    avatar: resolveTutorAvatar(fullName, data.avatar),
    rating: data.rating ?? 5,
    reviewCount: data.reviewCount || 0,
    achievements: data.achievements || [],
    teachingForm: data.teachingForm || data['teaching form'] || data.teachingFormat || '',
    pricePer25Min: data.pricePer25Min ?? data.price ?? data.hourlyRate ?? 0,
    price: data.price ?? data.hourlyRate ?? data.pricePer25Min ?? 0,
  };
};

exports.getTutors = async (req, res) => {
  try {
    const { keyword, subject } = req.query;
    const tutors = await Tutor.find().lean();
    const normalizedKeyword = String(keyword || '').trim().toLocaleLowerCase();
    const normalizedSubject = String(subject || '').trim().toLocaleLowerCase();

    const results = tutors
      .map(formatTutorLegacy)
      .filter((tutor) => {
        const nameMatches = !normalizedKeyword || tutor.fullName.toLocaleLowerCase().includes(normalizedKeyword);
        const tutorSubjects = Array.isArray(tutor.subjectsTaught) ? tutor.subjectsTaught : [tutor.subjectsTaught];
        const subjectMatches = !normalizedSubject || normalizedSubject === '__all__' || tutorSubjects.some((item) => String(item).toLocaleLowerCase().includes(normalizedSubject));
        return nameMatches && subjectMatches;
      })
      .sort((a, b) => Number(b.rating || 0) - Number(a.rating || 0) || Number(b.reviewCount || 0) - Number(a.reviewCount || 0));

    res.json(results);
  } catch (error) {
    res.status(500).json({ message: 'Không thể lấy danh sách gia sư', error: error.message });
  }
};

exports.getTutorById = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: 'Mã gia sư không hợp lệ' });
  }
  try {
    const tutor = await Tutor.findById(req.params.id).lean();
    if (!tutor) return res.status(404).json({ message: 'Không tìm thấy gia sư' });
    res.json({ success: true, data: formatTutorLegacy(tutor) });
  } catch (error) {
    res.status(500).json({ message: 'Không thể lấy thông tin gia sư', error: error.message });
  }
};

// === Unified TutorCenter APIs (paginated /api/tutors, /api/admin/tutors, /api/tutors/me) ===
exports.listTutors = async (req, res, next) => {
  try {
    const pagination = normalizePagination(req.query.page, req.query.limit);
    const dayValue = req.query.day ?? req.query.dayOfWeek;
    const legacyDays = ['Chủ Nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
    const day = dayValue !== undefined && /^\d$/.test(String(dayValue)) ? legacyDays[Number(dayValue)] : dayValue;
    const rawFormat = req.query.format || req.query.mode || req.query.teachingMode;
    const format = rawFormat === 'online' ? 'Online' : rawFormat === 'offline' ? 'Offline' : rawFormat;
    res.json(await findPublicTutors({
      keyword: req.query.keyword || req.query.q || req.query.search,
      subject: req.query.subject,
      grade: req.query.grade || req.query.level,
      area: req.query.area || req.query.location,
      format,
      day,
      shift: req.query.shift || req.query.timeSlot,
      minFee: req.query.minFee,
      maxFee: req.query.maxFee,
      sort: req.query.sort,
    }, pagination));
  } catch (error) {
    next(error);
  }
};

exports.getTutor = async (req, res, next) => {
  try {
    const tutor = await findTutorById(req.params.id);
    if (!tutor) return res.status(404).json({ message: 'Không tìm thấy gia sư.' });
    return res.json(tutor);
  } catch (error) {
    return next(error);
  }
};

const mergeTutorAndUserProfile = (tutorDoc, userDoc) => {
  const dto = tutorDTO(tutorDoc, { includePrivate: true });
  if (!dto) return null;
  const tutorObj = typeof tutorDoc?.toObject === 'function' ? tutorDoc.toObject() : (tutorDoc || {});
  const userObj = typeof userDoc?.toObject === 'function' ? userDoc.toObject() : (userDoc || {});

  const fullName = dto.fullName || userObj.fullName || '';
  const subjects = dto.subjects?.length
    ? dto.subjects
    : (Array.isArray(userObj.subjectsTaught) ? userObj.subjectsTaught.filter(Boolean) : []);
  const education = dto.education || userObj.institution || '';
  const major = dto.major || userObj.major || '';
  const bio = dto.bio || userObj.bio || '';
  const avatar = dto.avatar || userObj.avatar || '';
  const phone = dto.phone || userObj.phone || '';
  const title = String(tutorObj.title || '').trim() || userObj.title || '';
  const loginEmail = userObj.email || dto.loginEmail || '';

  return {
    ...dto,
    name: fullName,
    fullName,
    avatar,
    phone,
    bio,
    education,
    major,
    subjects,
    subjectsTaught: subjects,
    title,
    gender: userObj.gender || '',
    birthYear: userObj.birthYear ?? null,
    region: userObj.region || '',
    city: userObj.city || '',
    email: loginEmail,
    loginEmail,
  };
};

const findOwnTutorAndUser = async (userId, { lean = false } = {}) => {
  const userQuery = User.findById(userId);
  const user = lean ? await userQuery.lean() : await userQuery;
  let tutorQuery = Tutor.findOne({ userId });
  let tutor = lean ? await tutorQuery.lean() : await tutorQuery;
  if (!tutor && (user?.tutorId || user?.tutorProfileId)) {
    tutorQuery = Tutor.findById(user.tutorId || user.tutorProfileId);
    tutor = lean ? await tutorQuery.lean() : await tutorQuery;
  }
  return { tutor, user };
};

exports.getMyTutor = async (req, res, next) => {
  try {
    const { tutor, user } = await findOwnTutorAndUser(req.user.id, { lean: true });
    if (!tutor) return res.status(404).json({ message: 'Tài khoản chưa có hồ sơ gia sư.' });
    return res.json(mergeTutorAndUserProfile(tutor, user));
  } catch (error) {
    return next(error);
  }
};

exports.updateMyTutor = async (req, res, next) => {
  try {
    const { tutor: current, user } = await findOwnTutorAndUser(req.user.id);
    if (!current || !user) return res.status(404).json({ message: 'Tài khoản chưa có hồ sơ gia sư.' });

    const body = req.body || {};
    const cleanStringList = (value) => (Array.isArray(value) ? value.map((item) => String(item || '').trim()).filter(Boolean) : undefined);

    const fullName = body.fullName !== undefined || body.name !== undefined
      ? String(body.fullName ?? body.name ?? '').trim()
      : (current.fullName || current.name || user.fullName || '');
    const avatar = body.avatar !== undefined ? String(body.avatar || '').trim() : (current.avatar || '');
    const gender = body.gender !== undefined ? String(body.gender || '').trim() : (user.gender || '');
    const rawBirthYear = body.birthYear !== undefined ? body.birthYear : user.birthYear;
    const birthYear = rawBirthYear === null || rawBirthYear === undefined || rawBirthYear === '' ? null : Number(rawBirthYear);
    const title = body.title !== undefined ? String(body.title || '').trim() : (current.title || user.title || '');
    const region = body.region !== undefined ? String(body.region || '').trim() : (user.region || '');
    const city = body.city !== undefined ? String(body.city || '').trim() : (user.city || '');
    const phone = body.phone !== undefined ? String(body.phone || '').replace(/[\s.\-()]/g, '') : (current.phone || '');
    const contactEmail = body.contactEmail !== undefined ? String(body.contactEmail || '').trim().toLowerCase() : (current.contactEmail || '');
    const subjects = cleanStringList(body.subjects ?? body.subjectsTaught) ?? (current.subjects?.length ? current.subjects : current.subjectsTaught || []);
    const grades = cleanStringList(body.grades ?? body.levels ?? body.gradeLevels) ?? (current.grades || []);
    const areas = cleanStringList(body.areas) ?? (current.areas || []);
    const teachingFormat = body.teachingFormat !== undefined || body.mode !== undefined
      ? String(body.teachingFormat ?? body.mode ?? '').trim()
      : (current.teachingFormat || current.teachingForm || 'Cả hai');
    const rawExp = body.experienceYears !== undefined ? body.experienceYears : current.experienceYears;
    const experienceYears = rawExp === '' || rawExp === null || rawExp === undefined ? NaN : Number(rawExp);
    const education = body.education !== undefined ? String(body.education || '').trim() : (current.education || '');
    const major = body.major !== undefined ? String(body.major || '').trim() : (current.major || '');
    const certificates = cleanStringList(body.certificates) ?? (current.certificates || []);
    const bio = body.bio !== undefined ? String(body.bio || '').trim() : (current.bio || '');

    const errors = {};
    const maxBirthYear = new Date().getFullYear() - 16;
    if (!fullName) errors.fullName = 'Vui lòng nhập họ tên gia sư.';
    if (!subjects.length || subjects.length > 5) errors.subjects = 'Chọn từ 1 đến 5 môn dạy.';
    if (!grades.length) errors.grades = 'Chọn ít nhất một cấp lớp.';
    if (!areas.length) errors.areas = 'Chọn ít nhất một khu vực dạy.';
    if (!['Online', 'Offline', 'Cả hai'].includes(teachingFormat)) errors.teachingFormat = 'Hình thức dạy không hợp lệ.';
    if (!Number.isFinite(experienceYears) || experienceYears < 0) errors.experienceYears = 'Số năm kinh nghiệm phải là số không âm.';
    if (!education) errors.education = 'Vui lòng chọn hoặc nhập học vấn.';
    if (!/^(?:0(?:3|5|7|8|9)\d{8}|\+84(?:3|5|7|8|9)\d{8})$/.test(phone)) {
      errors.phone = 'Nhập số Việt Nam hợp lệ, ví dụ 0987654321 hoặc +84987654321.';
    }
    if (!emailIsValid(contactEmail)) errors.contactEmail = 'Email liên hệ không đúng định dạng.';
    if (birthYear !== null && (!Number.isInteger(birthYear) || birthYear < 1940 || birthYear > maxBirthYear)) {
      errors.birthYear = `Năm sinh phải nằm trong khoảng 1940 đến ${maxBirthYear}.`;
    }
    if (!['', 'Nam', 'Nữ', 'Khác'].includes(gender)) errors.gender = 'Giới tính không hợp lệ.';

    if (Object.keys(errors).length) {
      return res.status(400).json({ message: Object.values(errors)[0], errors });
    }
    if (await contactConflict({ phone, contactEmail }, current._id)) {
      return res.status(409).json({ message: 'Số điện thoại hoặc email liên hệ đã được gia sư khác sử dụng.' });
    }

    Object.assign(current, {
      fullName,
      name: fullName,
      avatar,
      title,
      phone,
      contactEmail,
      subjects,
      subjectsTaught: subjects,
      grades,
      areas,
      teachingFormat,
      teachingForm: teachingFormat,
      experienceYears,
      education,
      major,
      certificates,
      bio,
    });

    Object.assign(user, {
      fullName,
      phone,
      gender,
      birthYear,
      title,
      bio,
      region,
      city,
      avatar,
      subjectsTaught: subjects,
      institution: education,
      major,
    });

    await Promise.all([current.save(), user.save()]);
    return res.json(mergeTutorAndUserProfile(current, user));
  } catch (error) {
    return next(error);
  }
};

exports.updateTutorProfileById = async (req, res, next) => {
  try {
    if (req.user.role === 'admin') {
      return res.status(400).json({ message: 'Admin hãy dùng /api/admin/tutors/:id để chỉnh sửa hồ sơ.' });
    }
    const current = await Tutor.findById(req.params.id);
    if (!current) return res.status(404).json({ message: 'Không tìm thấy gia sư.' });
    if (req.user.role !== 'tutor' || String(current.userId) !== req.user.id) {
      return res.status(403).json({ message: 'Gia sư chỉ được sửa hồ sơ của chính mình.' });
    }
    req.params.id = String(current._id);
    req.user.tutorId = String(current._id);
    return exports.updateMyTutor(req, res, next);
  } catch (error) {
    return next(error);
  }
};

exports.updateAvailability = async (req, res, next) => {
  try {
    const tutor = await Tutor.findById(req.params.id);
    if (!tutor) return res.status(404).json({ message: 'Không tìm thấy gia sư.' });
    if (req.user.role !== 'admin' && String(tutor.userId) !== req.user.id) {
      return res.status(403).json({ message: 'Bạn chỉ được sửa lịch rảnh của chính mình.' });
    }

    const bookedSlots = await getBookedSlotsForTutor(tutor._id);
    const bookedKeys = new Set(bookedSlots.map((slot) => `${slot.day}|${slot.shift}`));

    let rawBusy = req.body?.busySlots;
    if (!Array.isArray(rawBusy) && Array.isArray(req.body?.availability)) {
      rawBusy = computeFreeAvailability(req.body.availability, bookedSlots);
    }
    const errors = validateTutorInput({ availability: rawBusy });
    if (errors) return res.status(400).json({ message: errors.availability, errors });

    const cleanedBusy = [];
    const seenKeys = new Set();
    for (const slot of rawBusy) {
      const key = `${slot.day}|${slot.shift}`;
      if (bookedKeys.has(key) || seenKeys.has(key)) continue;
      seenKeys.add(key);
      cleanedBusy.push({ day: slot.day, shift: slot.shift });
    }

    tutor.busySlots = cleanedBusy;
    tutor.availability = computeFreeAvailability(cleanedBusy, bookedSlots);
    await tutor.save();
    const dto = tutorDTO(tutor);
    dto.busySlots = cleanedBusy;
    dto.bookedSlots = bookedSlots;
    dto.availability = tutor.availability;
    return res.json(dto);
  } catch (error) {
    return next(error);
  }
};

exports.listAdminTutors = async (req, res, next) => {
  try {
    const pagination = normalizePagination(req.query.page, req.query.limit);
    return res.json(await findAdminTutors(pagination));
  } catch (error) {
    return next(error);
  }
};

exports.createAdminTutor = async (req, res, next) => {
  let account;
  try {
    const body = req.body || {};
    const email = String(body.loginEmail || body.email || '').trim().toLowerCase();
    const password = body.loginPassword;
    if (!emailIsValid(email)) return res.status(400).json({ message: 'Email đăng nhập không hợp lệ.' });
    if (typeof password !== 'string' || password.length < 6) return res.status(400).json({ message: 'Mật khẩu ban đầu cần ít nhất 6 ký tự.' });
    if (await User.exists({ email })) return res.status(409).json({ message: 'Email đăng nhập đã được sử dụng.' });
    const tutorInput = cleanContact(normalizeTutorInput(body));
    tutorInput.hourlyRate = Number(body.hourlyRate ?? body.fee);
    tutorInput.price = tutorInput.hourlyRate;
    const errors = validateTutorInput(tutorInput, { requireAll: true });
    if (errors) return res.status(400).json({ message: Object.values(errors)[0], errors });
    if (await contactConflict(tutorInput)) return res.status(409).json({ message: 'Số điện thoại hoặc email liên hệ đã được gia sư khác sử dụng.' });
    if (!Number.isFinite(tutorInput.hourlyRate) || tutorInput.hourlyRate <= 0) return res.status(400).json({ message: 'Học phí phải là số dương.' });

    account = await User.create({
      email,
      password: await bcrypt.hash(password, 10),
      role: 'tutor',
      fullName: tutorInput.fullName,
      avatar: tutorInput.avatar || '',
      phone: tutorInput.phone || '',
    });
    const tutor = await createTutorRecord({ ...tutorInput, email, userId: account._id });
    account.tutorId = tutor.id;
    account.tutorProfileId = tutor.id;
    await account.save();
    return res.status(201).json({ ...tutor, userId: String(account._id), loginEmail: email });
  } catch (error) {
    if (account?._id) await User.findByIdAndDelete(account._id).catch(() => {});
    if (error.code === 11000) return res.status(409).json({ message: 'Email hoặc thông tin gia sư đã tồn tại.' });
    return next(error);
  }
};

exports.updateAdminTutor = async (req, res, next) => {
  try {
    const current = await Tutor.findById(req.params.id);
    if (!current) return res.status(404).json({ message: 'Không tìm thấy gia sư.' });
    const body = req.body || {};
    const tutorInput = cleanContact(normalizeTutorInput(body));
    delete tutorInput.hourlyRate;
    delete tutorInput.price;
    const errors = validateTutorInput({ ...tutorInput, hourlyRate: body.hourlyRate ?? body.fee });
    if (errors) return res.status(400).json({ message: Object.values(errors)[0], errors });
    if (await contactConflict(tutorInput, current._id)) {
      return res.status(409).json({ message: 'Số điện thoại hoặc email liên hệ đã được gia sư khác sử dụng.' });
    }
    const email = String(body.loginEmail || body.email || '').trim().toLowerCase();
    if (!emailIsValid(email)) return res.status(400).json({ message: 'Email đăng nhập không hợp lệ.' });
    const otherUser = await User.findOne({ email, _id: { $ne: current.userId } });
    if (otherUser) return res.status(409).json({ message: 'Email đăng nhập đã được sử dụng.' });
    const account = await User.findById(current.userId);
    if (!account) return res.status(409).json({ message: 'Tài khoản gia sư chưa được liên kết.' });

    const allowed = ['fullName', 'name', 'avatar', 'subjects', 'subjectsTaught', 'grades', 'areas', 'teachingFormat', 'teachingForm', 'hourlyRate', 'price', 'rating', 'experienceYears', 'bio', 'education', 'major', 'certificates', 'phone', 'contactEmail', 'availability', 'teachingStyle', 'achievements', 'stats', 'reviews'];
    const updates = Object.fromEntries(Object.entries(tutorInput).filter(([key]) => allowed.includes(key)));
    if (body.hourlyRate !== undefined || body.fee !== undefined) {
      updates.hourlyRate = Number(body.hourlyRate ?? body.fee);
      updates.price = updates.hourlyRate;
    }
    updates.email = email;
    Object.assign(current, updates);
    account.email = email;
    account.loginEmail = email;
    account.fullName = current.fullName;
    account.avatar = current.avatar || '';
    await Promise.all([current.save(), account.save()]);
    return res.json({ ...tutorDTO(current, { includePrivate: true }), loginEmail: email, userId: String(account._id) });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ message: 'Email hoặc thông tin gia sư đã tồn tại.' });
    return next(error);
  }
};

exports.deleteAdminTutor = async (req, res, next) => {
  try {
    const tutor = await Tutor.findById(req.params.id);
    if (!tutor) return res.status(404).json({ message: 'Không tìm thấy gia sư.' });
    const activeClasses = await BookingRequest.countDocuments({ tutorId: tutor._id, status: 'accepted' });
    if (activeClasses > 0) {
      return res.status(409).json({ message: `Gia sư đang đứng lớp (${activeClasses} lớp đã duyệt) nên không thể xóa.` });
    }
    await BookingRequest.deleteMany({ tutorId: tutor._id });
    await Tutor.findByIdAndDelete(tutor._id);
    if (tutor.userId) await User.findByIdAndDelete(tutor.userId);
    return res.status(204).end();
  } catch (error) {
    return next(error);
  }
};
