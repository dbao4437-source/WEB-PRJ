const mongoose = require('mongoose');
const Tutor = require('../models/Tutor');
<<<<<<< HEAD
const User = require('../models/User');

const formatTutor = (tutor, owner) => {
  const data = typeof tutor.toObject === 'function' ? tutor.toObject() : tutor;
  const legacyRate = Number(data.pricePer25Min || owner?.pricePer25Min || data.price || 0);
  const pricePerSession = Number(data.pricePerSession || owner?.pricePerSession || 0);
=======

const formatTutor = (tutor) => {
  const data = typeof tutor.toObject === 'function' ? tutor.toObject() : tutor;
>>>>>>> 5e8aa018bc8bbe54dc3c98a7fa61a1ae45977d10
  return {
    _id: data._id,
    name: data.name || data.fullName,
    fullName: data.fullName || data.name || 'Giảng viên TutorCenter',
    subjectsTaught: data.subjectsTaught?.length ? data.subjectsTaught : data.subjects || data.specialties || data.expertise || [],
    subjects: data.subjects || data.subjectsTaught || data.specialties || data.expertise || [],
    title: data.title || '',
    bio: data.bio || '',
    avatar: data.avatar || '',
    rating: data.rating ?? 5,
    reviewCount: data.reviewCount || 0,
    achievements: data.achievements || [],
    teachingForm: data.teachingForm || data['teaching form'] || '',
<<<<<<< HEAD
    pricePerSession: pricePerSession > 0 ? pricePerSession : Math.round(legacyRate * 90 / 25),
    sessionsPerCourse: Number(data.sessionsPerCourse || owner?.sessionsPerCourse || 0),
    pricePer25Min: data.pricePer25Min || owner?.pricePer25Min || data.price || 0,
=======
    pricePerSession: Number(data.pricePerSession) > 0
      ? Number(data.pricePerSession)
      : Math.round(Number(data.pricePer25Min ?? data.price ?? 0) * 90 / 25),
    sessionsPerCourse: Number(data.sessionsPerCourse) || 0,
    pricePer25Min: data.pricePer25Min ?? data.price ?? 0,
>>>>>>> 5e8aa018bc8bbe54dc3c98a7fa61a1ae45977d10
    price: data.price ?? data.pricePer25Min ?? 0,
  };
};

<<<<<<< HEAD
const getTutorOwners = async (tutors) => {
  const tutorIds = tutors.map((tutor) => tutor._id);
  const userIds = tutors
    .map((tutor) => tutor.userId)
    .filter((id) => mongoose.isValidObjectId(id));
  const owners = await User.find({
    $or: [
      { _id: { $in: userIds } },
      { tutorProfileId: { $in: tutorIds } },
    ],
  })
    .select('pricePerSession sessionsPerCourse pricePer25Min tutorProfileId')
    .lean();
  const ownersById = new Map(owners.map((owner) => [String(owner._id), owner]));
  const ownersByTutorId = new Map(
    owners.filter((owner) => owner.tutorProfileId)
      .map((owner) => [String(owner.tutorProfileId), owner]),
  );
  return new Map(tutors.map((tutor) => [
    String(tutor._id),
    ownersById.get(String(tutor.userId)) || ownersByTutorId.get(String(tutor._id)),
  ]));
};

=======
>>>>>>> 5e8aa018bc8bbe54dc3c98a7fa61a1ae45977d10
exports.getTutors = async (req, res) => {
  try {
    const { keyword, subject } = req.query;
    const tutors = await Tutor.find().lean();
<<<<<<< HEAD
    const tutorOwners = await getTutorOwners(tutors);
=======
>>>>>>> 5e8aa018bc8bbe54dc3c98a7fa61a1ae45977d10
    const normalizedKeyword = String(keyword || '').trim().toLocaleLowerCase();
    const normalizedSubject = String(subject || '').trim().toLocaleLowerCase();

    const results = tutors
<<<<<<< HEAD
      .map((tutor) => formatTutor(tutor, tutorOwners.get(String(tutor._id))))
=======
      .map(formatTutor)
>>>>>>> 5e8aa018bc8bbe54dc3c98a7fa61a1ae45977d10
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
<<<<<<< HEAD
    const tutorOwners = await getTutorOwners([tutor]);
    res.json({ success: true, data: formatTutor(tutor, tutorOwners.get(String(tutor._id))) });
=======
    res.json({ success: true, data: formatTutor(tutor) });
>>>>>>> 5e8aa018bc8bbe54dc3c98a7fa61a1ae45977d10
  } catch (error) {
    res.status(500).json({ message: 'Không thể lấy thông tin gia sư', error: error.message });
  }
};

exports.createTutor = async (req, res) => {
  try {
    const { name, fullName, bio, subjects, subjectsTaught, title, achievements, avatar, rating, reviewCount, price, pricePerSession, sessionsPerCourse, pricePer25Min, teachingForm } = req.body;
    const tutor = await Tutor.create({
      name: name || fullName,
      bio,
      subjects,
      subjectsTaught,
      title,
      achievements,
      avatar,
      rating: rating ?? 5,
      reviewCount: reviewCount ?? 0,
      price,
      pricePerSession,
      sessionsPerCourse,
      pricePer25Min,
      teachingForm,
    });
    res.status(201).json({ message: 'Đã thêm gia sư', data: formatTutor(tutor) });
  } catch (error) {
    res.status(400).json({ message: 'Không thể tạo hồ sơ gia sư', error: error.message });
  }
};

// === Added for Tutor Search & Profile (WEB-PRJ integration) ===
const fs = require('node:fs');
const path = require('node:path');
const UserModel = require('../models/User');
const tutorService = require('../services/tutorService');

const isValidProfileEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || '').trim());
const UPLOAD_AVATAR_RE = /^\/uploads\/[A-Za-z0-9._-]+\.(?:jpg|jpeg|png|webp)$/i;
const DEFAULT_AVATAR_RE = /^\/images\/(?!.*\.\.)[A-Za-z0-9._/-]+\.(?:jpg|jpeg|png|webp|svg)$/i;
const isAllowedAvatarPath = (value) => value === '' || UPLOAD_AVATAR_RE.test(value) || DEFAULT_AVATAR_RE.test(value);

const safeDeleteOldAvatar = async (previousAvatar, currentTutorId, currentUserId) => {
  if (!previousAvatar || !previousAvatar.startsWith('/uploads/')) return;
  const fileName = path.basename(previousAvatar);
  if (previousAvatar !== `/uploads/${fileName}`) return;

  const uploadsDir = path.resolve(__dirname, '..', 'uploads');
  const classMaterialsDir = path.resolve(uploadsDir, 'class-materials');
  const targetPath = path.resolve(uploadsDir, fileName);

  if (!targetPath.startsWith(`${uploadsDir}${path.sep}`)) return;
  if (targetPath === classMaterialsDir || targetPath.startsWith(`${classMaterialsDir}${path.sep}`)) return;

  const [usedByTutor, usedByUser] = await Promise.all([
    Tutor.exists({ _id: { $ne: currentTutorId }, avatar: previousAvatar }),
    UserModel.exists({ _id: { $ne: currentUserId }, avatar: previousAvatar }),
  ]);
  if (usedByTutor || usedByUser) return;

  try {
    await fs.promises.unlink(targetPath);
  } catch (err) {
    if (err?.code !== 'ENOENT') {
      console.warn(`Không thể xóa ảnh đại diện cũ (${targetPath}):`, err?.message || err);
    }
  }
};

exports.listTutors = async (req, res, next) => {
  try {
    const pagination = tutorService.normalizePagination(req.query.page, req.query.limit);
    const dayValue = req.query.day ?? req.query.dayOfWeek;
    const legacyDays = ['Chủ Nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
    const day = dayValue !== undefined && /^\d$/.test(String(dayValue)) ? legacyDays[Number(dayValue)] : dayValue;
    const rawFormat = req.query.format || req.query.mode || req.query.teachingMode;
    const format = rawFormat === 'online' ? 'Online' : rawFormat === 'offline' ? 'Offline' : rawFormat;
    res.json(await tutorService.findPublicTutors({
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
    const tutor = await tutorService.findTutorById(req.params.id);
    if (!tutor) return res.status(404).json({ message: 'Không tìm thấy gia sư.' });
    return res.json(tutor);
  } catch (error) {
    return next(error);
  }
};

const mergeTutorAndUserProfile = (tutorDoc, userDoc) => {
  const dto = tutorService.tutorDTO(tutorDoc, { includePrivate: true });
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
  const avatar = String(tutorObj.avatar || userObj.avatar || '').trim();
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
  const userQuery = UserModel.findById(userId);
  const user = lean ? await userQuery.lean() : await userQuery;
  if (!user) return { tutor: null, user: null };

  let tutorQuery = Tutor.findOne({ userId: user._id });
  let tutor = lean ? await tutorQuery.lean() : await tutorQuery;
  if (!tutor && user.tutorProfileId) {
    tutorQuery = Tutor.findById(user.tutorProfileId);
    tutor = lean ? await tutorQuery.lean() : await tutorQuery;
  }
  if (!tutor && user.email) {
    tutorQuery = Tutor.findOne({ email: user.email });
    tutor = lean ? await tutorQuery.lean() : await tutorQuery;
  }

  if (!tutor && user.role === 'tutor') {
    const subjects = Array.isArray(user.subjectsTaught) ? user.subjectsTaught.filter(Boolean) : [];
    const created = await Tutor.findOneAndUpdate(
      { userId: user._id },
      {
        $setOnInsert: {
          userId: user._id,
          email: user.email,
          name: user.fullName || '',
          fullName: user.fullName || '',
          title: user.title || '',
          bio: user.bio || '',
          avatar: user.avatar || '',
          phone: user.phone || '',
          education: user.institution || '',
          major: user.major || '',
          subjects,
          subjectsTaught: subjects,
          hourlyRate: Number(user.hourlyRate || 0) || 0,
          pricePerSession: Number(user.pricePerSession || 0) || 0,
          sessionsPerCourse: Number(user.sessionsPerCourse || 0) || 0,
          pricePer25Min: Number(user.pricePer25Min || 0) || 0,
        },
      },
      { new: true, upsert: true },
    );
    tutor = lean ? created.toObject() : created;
  }

  if (tutor && String(user.tutorProfileId || '') !== String(tutor._id)) {
    if (lean) {
      await UserModel.updateOne({ _id: user._id }, { $set: { tutorProfileId: tutor._id } });
    } else {
      user.tutorProfileId = tutor._id;
      await user.save();
    }
  }

  return { tutor, user };
};

exports.getMyTutor = async (req, res, next) => {
  try {
    const authUserId = req.user?.id || req.user?.sub;
    const { tutor, user } = await findOwnTutorAndUser(authUserId, { lean: true });
    if (!tutor || !user) return res.status(404).json({ message: 'Tài khoản chưa có hồ sơ gia sư.' });
    return res.json(mergeTutorAndUserProfile(tutor, user));
  } catch (error) {
    return next(error);
  }
};

exports.updateMyTutor = async (req, res, next) => {
  try {
    const authUserId = req.user?.id || req.user?.sub;
    const { tutor: current, user } = await findOwnTutorAndUser(authUserId);
    if (!current || !user) return res.status(404).json({ message: 'Tài khoản chưa có hồ sơ gia sư.' });

    const body = req.body || {};
    const cleanStringList = (value) => (Array.isArray(value) ? value.map((item) => String(item || '').trim()).filter(Boolean) : undefined);

    const fullName = body.fullName !== undefined || body.name !== undefined
      ? String(body.fullName ?? body.name ?? '').trim()
      : (current.fullName || current.name || user.fullName || '');
    const previousAvatar = String(current.avatar || '').trim();
    const avatar = body.avatar !== undefined ? String(body.avatar || '').trim() : previousAvatar;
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
    if (!isAllowedAvatarPath(avatar)) {
      errors.avatar = 'Đường dẫn ảnh đại diện không hợp lệ. Chỉ chấp nhận ảnh tải lên (/uploads/...) hoặc ảnh mặc định (/images/...).';
    }
    if (!subjects.length || subjects.length > 5) errors.subjects = 'Chọn từ 1 đến 5 môn dạy.';
    if (!grades.length) errors.grades = 'Chọn ít nhất một cấp lớp.';
    if (!areas.length) errors.areas = 'Chọn ít nhất một khu vực dạy.';
    if (!['Online', 'Offline', 'Cả hai'].includes(teachingFormat)) errors.teachingFormat = 'Hình thức dạy không hợp lệ.';
    if (!Number.isFinite(experienceYears) || experienceYears < 0) errors.experienceYears = 'Số năm kinh nghiệm phải là số không âm.';
    if (!education) errors.education = 'Vui lòng chọn hoặc nhập học vấn.';
    if (!/^(?:0(?:3|5|7|8|9)\d{8}|\+84(?:3|5|7|8|9)\d{8})$/.test(phone)) {
      errors.phone = 'Nhập số Việt Nam hợp lệ, ví dụ 0987654321 hoặc +84987654321.';
    }
    if (!isValidProfileEmail(contactEmail)) errors.contactEmail = 'Email liên hệ không đúng định dạng.';
    if (birthYear !== null && (!Number.isInteger(birthYear) || birthYear < 1940 || birthYear > maxBirthYear)) {
      errors.birthYear = `Năm sinh phải nằm trong khoảng 1940 đến ${maxBirthYear}.`;
    }
    if (!['', 'Nam', 'Nữ', 'Khác'].includes(gender)) errors.gender = 'Giới tính không hợp lệ.';

    if (Object.keys(errors).length) {
      return res.status(400).json({ message: Object.values(errors)[0], errors });
    }
    if (await tutorService.contactConflict({ phone, contactEmail }, current._id)) {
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
    if (!current.userId) current.userId = user._id;
    if (!current.email && user.email) current.email = user.email;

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
      tutorProfileId: current._id,
    });

    await Promise.all([current.save(), user.save()]);
    if (previousAvatar && previousAvatar !== avatar) {
      await safeDeleteOldAvatar(previousAvatar, current._id, user._id);
    }
    return res.json(mergeTutorAndUserProfile(current, user));
  } catch (error) {
    return next(error);
  }
};

exports.updateTutorProfileById = async (req, res, next) => {
  try {
    if (req.user.role === 'admin') {
      return res.status(400).json({ message: 'Tài khoản quản trị không sử dụng chức năng tự cập nhật hồ sơ gia sư này.' });
    }
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Mã gia sư không hợp lệ.' });
    }
    const authUserId = String(req.user?.id || req.user?.sub || '');
    const current = await Tutor.findById(req.params.id);
    if (!current) return res.status(404).json({ message: 'Không tìm thấy gia sư.' });
    const ownerUser = await UserModel.findById(authUserId).select('tutorProfileId').lean();
    const isOwner = String(current.userId || '') === authUserId || String(ownerUser?.tutorProfileId || '') === String(current._id);
    if (req.user.role !== 'tutor' || !isOwner) {
      return res.status(403).json({ message: 'Gia sư chỉ được sửa hồ sơ của chính mình.' });
    }
    return exports.updateMyTutor(req, res, next);
  } catch (error) {
    return next(error);
  }
};

exports.updateAvailability = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Mã gia sư không hợp lệ.' });
    }
    const tutor = await Tutor.findById(req.params.id);
    if (!tutor) return res.status(404).json({ message: 'Không tìm thấy gia sư.' });
    const authUserId = String(req.user?.id || req.user?.sub || '');
    if (req.user.role !== 'admin') {
      const ownerUser = await UserModel.findById(authUserId).select('tutorProfileId').lean();
      const isOwner = String(tutor.userId || '') === authUserId || String(ownerUser?.tutorProfileId || '') === String(tutor._id);
      if (!isOwner) {
        return res.status(403).json({ message: 'Bạn chỉ được sửa lịch rảnh của chính mình.' });
      }
    }

    const bookedSlots = await tutorService.getBookedSlotsForTutor(tutor._id);
    const bookedKeys = new Set(bookedSlots.map((slot) => `${slot.day}|${slot.shift}`));

    let rawBusy = req.body?.busySlots;
    if (!Array.isArray(rawBusy) && Array.isArray(req.body?.availability)) {
      rawBusy = tutorService.computeFreeAvailability(req.body.availability, bookedSlots);
    }
    const errors = tutorService.validateTutorInput({ availability: rawBusy });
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
    tutor.availability = tutorService.computeFreeAvailability(cleanedBusy, bookedSlots);
    await tutor.save();
    const dto = tutorService.tutorDTO(tutor);
    dto.busySlots = cleanedBusy;
    dto.bookedSlots = bookedSlots;
    dto.availability = tutor.availability;
    return res.json(dto);
  } catch (error) {
    return next(error);
  }
};
