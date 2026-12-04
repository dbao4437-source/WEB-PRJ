const Tutor = require('../models/Tutor');
const User = require('../models/User');
const BookingRequest = require('../models/Booking');
const { resolveTutorAvatar } = require('../data/tutorAvatars');

const dayNames = ['Chủ Nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
const ALL_DAYS = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'Chủ Nhật'];
const ALL_SHIFTS = ['Sáng', 'Chiều', 'Tối'];

function computeFreeAvailability(busySlots = [], bookedSlots = []) {
  const occupied = new Set([
    ...(Array.isArray(busySlots) ? busySlots : []).map((slot) => `${slot.day}|${slot.shift}`),
    ...(Array.isArray(bookedSlots) ? bookedSlots : []).map((slot) => `${slot.day}|${slot.shift}`),
  ]);
  const free = [];
  for (const day of ALL_DAYS) {
    for (const shift of ALL_SHIFTS) {
      if (!occupied.has(`${day}|${shift}`)) free.push({ day, shift });
    }
  }
  return free;
}
const getShiftFromStartTime = (startTime = '') => {
  const [hourText] = String(startTime).split(':');
  const hour = Number(hourText);
  if (!Number.isFinite(hour)) return '';
  if (hour < 12) return 'Sáng';
  if (hour < 18) return 'Chiều';
  return 'Tối';
};

async function getBookedSlotsForTutor(tutorId) {
  if (!tutorId) return [];
  const students = await User.find({
    role: 'student',
    'enrollments.tutorId': tutorId,
  }).select('fullName enrollments').lean();

  const seen = new Set();
  const slots = [];
  for (const student of students) {
    for (const enrollment of student.enrollments || []) {
      if (String(enrollment.tutorId) !== String(tutorId) || enrollment.status !== 'active') continue;
      const shift = getShiftFromStartTime(enrollment.startTime);
      if (!shift) continue;
      const days = enrollment.daysOfWeek?.length
        ? enrollment.daysOfWeek
        : [enrollment.dayOfWeek];
      for (const dayIdx of days) {
        if (!Number.isInteger(dayIdx) || dayIdx < 0 || dayIdx > 6) continue;
        const day = dayNames[dayIdx];
        const key = `${day}|${shift}`;
        if (seen.has(key)) continue;
        seen.add(key);
        slots.push({
          day,
          shift,
          studentName: student.fullName || '',
          subject: enrollment.subject || '',
          startTime: enrollment.startTime || '',
        });
      }
    }
  }
  return slots;
}
const oldDayIndex = day => Math.max(0, dayNames.indexOf(day));
const teachingModes = format => (format === 'Cả hai' ? ['online', 'offline'] : [format === 'Online' ? 'online' : 'offline']);
const publicProjection = '-phone -contactEmail';

function tutorDTO(document, { includePrivate = false } = {}) {
  if (!document) return null;
  const tutor = typeof document.toObject === 'function' ? document.toObject() : { ...document };
  const fullName = tutor.fullName || tutor.name || '';
  const subjects = tutor.subjects?.length ? tutor.subjects : (tutor.subjectsTaught || []);
  const levels = tutor.grades || [];
  const format = tutor.teachingFormat || tutor.teachingForm || tutor['teaching form'] || 'Cả hai';
  const fee = Number(tutor.hourlyRate ?? tutor.price ?? tutor.pricePer25Min ?? 0) || 0;
  const dto = {
    id: String(tutor._id || tutor.id),
    _id: String(tutor._id || tutor.id),
    userId: String(tutor.userId?._id || tutor.userId || ''),
    name: fullName,
    fullName,
    avatar: resolveTutorAvatar(fullName, tutor.avatar),
    subjects,
    subjectsTaught: subjects,
    levels,
    gradeLevels: levels,
    areas: tutor.areas || [],
    location: (tutor.areas || []).join(', '),
    mode: format,
    teachingFormat: format,
    teachingModes: teachingModes(format),
    fee,
    hourlyRate: fee,
    rating: Number(tutor.rating ?? 5) || 5,
    experienceYears: Number(tutor.experienceYears || 0) || 0,
    bio: tutor.bio || '',
    education: tutor.education || '',
    major: tutor.major || '',
    certificates: tutor.certificates || [],
    availability: tutor.availability || [],
    busySlots: tutor.busySlots || [],
    weeklyAvailability: (tutor.availability || []).map(slot => ({
      dayOfWeek: oldDayIndex(slot.day),
      timeSlot: slot.shift,
      isBooked: false,
    })),
    teachingStyle: tutor.teachingStyle || '',
    achievements: tutor.achievements || [],
    stats: tutor.stats || { studentsCount: 0, lessonsCount: 0, responseTime: 'Chưa cập nhật' },
    reviews: tutor.reviews || [],
  };
  if (includePrivate) {
    dto.phone = tutor.phone || '';
    dto.contactEmail = tutor.contactEmail || '';
  }
  if (tutor.userId && typeof tutor.userId === 'object' && tutor.userId.email) {
    dto.loginEmail = tutor.userId.email;
  } else if (tutor.email) {
    dto.loginEmail = tutor.email;
  }
  return dto;
}

function normalizeTutorInput(body = {}) {
  const output = {};
  const fullName = body.fullName ?? body.name;
  const subjects = body.subjects ?? body.subjectsTaught;
  const format = body.teachingFormat ?? body.mode;
  const fee = body.hourlyRate ?? body.fee;
  const mapping = {
    fullName,
    name: fullName,
    avatar: body.avatar,
    subjects,
    subjectsTaught: subjects,
    grades: body.grades ?? body.levels ?? body.gradeLevels,
    areas: body.areas ?? (body.area ? [body.area] : undefined),
    teachingFormat: format,
    teachingForm: format,
    hourlyRate: fee,
    price: fee,
    rating: body.rating,
    experienceYears: body.experienceYears,
    bio: body.bio,
    education: body.education,
    major: body.major,
    certificates: body.certificates,
    phone: body.phone,
    contactEmail: body.contactEmail,
    availability: body.availability ?? (Array.isArray(body.weeklyAvailability)
      ? body.weeklyAvailability.map(slot => ({
          day: dayNames[Number(slot.dayOfWeek)] || String(slot.dayOfWeek),
          shift: slot.shift || slot.timeSlot,
        }))
      : undefined),
    teachingStyle: body.teachingStyle,
    achievements: body.achievements,
    stats: body.stats,
    reviews: body.reviews,
  };
  for (const [key, value] of Object.entries(mapping)) {
    if (value !== undefined) output[key] = value;
  }
  return output;
}

function validateTutorInput(input, { requireAll = false } = {}) {
  const errors = {};
  const required = key => requireAll || input[key] !== undefined;
  if (required('fullName') && !String(input.fullName || '').trim()) errors.fullName = 'Vui lòng nhập họ tên gia sư.';
  if (required('subjects') && (!Array.isArray(input.subjects) || !input.subjects.length || input.subjects.some(x => typeof x !== 'string' || !x.trim()))) {
    errors.subjects = 'Gia sư cần có ít nhất một môn dạy.';
  }
  if (required('grades') && (!Array.isArray(input.grades) || !input.grades.length)) errors.grades = 'Gia sư cần có ít nhất một cấp lớp.';
  if (required('areas') && (!Array.isArray(input.areas) || !input.areas.length)) errors.areas = 'Gia sư cần có ít nhất một khu vực dạy.';
  if (required('education') && !String(input.education || '').trim()) errors.education = 'Vui lòng cập nhật học vấn.';
  if (required('phone') && !String(input.phone || '').trim()) errors.phone = 'Vui lòng nhập số điện thoại.';
  if (required('contactEmail') && !String(input.contactEmail || '').trim()) errors.contactEmail = 'Vui lòng nhập email liên hệ.';
  if (required('hourlyRate') && (!Number.isFinite(Number(input.hourlyRate)) || Number(input.hourlyRate) <= 0)) errors.hourlyRate = 'Học phí phải là số dương.';
  if (input.teachingFormat !== undefined && !['Online', 'Offline', 'Cả hai'].includes(input.teachingFormat)) errors.teachingFormat = 'Hình thức dạy không hợp lệ.';
  if (input.experienceYears !== undefined && (!Number.isFinite(Number(input.experienceYears)) || Number(input.experienceYears) < 0)) errors.experienceYears = 'Số năm kinh nghiệm không hợp lệ.';
  if (input.phone !== undefined && !/^(?:0(?:3|5|7|8|9)\d{8}|\+84(?:3|5|7|8|9)\d{8})$/.test(String(input.phone).replace(/[\s.\-()]/g, ''))) {
    errors.phone = 'Số điện thoại Việt Nam không hợp lệ.';
  }
  if (input.contactEmail !== undefined && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(input.contactEmail).trim())) {
    errors.contactEmail = 'Email liên hệ không hợp lệ.';
  }
  if (input.availability !== undefined && (!Array.isArray(input.availability) || input.availability.some(slot => !slot?.day || !slot?.shift))) {
    errors.availability = 'Mỗi khung giờ cần có ngày và ca.';
  }
  return Object.keys(errors).length ? errors : null;
}

function normalizePagination(pageValue, limitValue) {
  const positiveInteger = (value, fallback) => {
    const text = String(value ?? '');
    if (!/^\d+$/.test(text)) return fallback;
    const parsed = Number(text);
    return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : fallback;
  };
  const page = positiveInteger(pageValue, 1);
  const requestedLimit = positiveInteger(limitValue, 10);
  const limit = requestedLimit <= 50 ? requestedLimit : 10;
  return { page, limit };
}

async function findPublicTutors(filters = {}, { page = 1, limit = 10 } = {}) {
  const and = [];
  const keyword = String(filters.keyword || '').trim();
  if (keyword) {
    const regex = new RegExp(keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    and.push({ $or: [{ fullName: regex }, { name: regex }, { subjects: regex }, { subjectsTaught: regex }, { certificates: regex }, { major: regex }, { teachingStyle: regex }] });
  }
  if (filters.subject) and.push({ $or: [{ subjects: filters.subject }, { subjectsTaught: filters.subject }] });
  if (filters.grade) and.push({ grades: filters.grade });
  if (filters.area) and.push({ areas: new RegExp(String(filters.area).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') });
  if (filters.format && filters.format !== 'Cả hai') and.push({ teachingFormat: { $in: [filters.format, 'Cả hai'] } });
  if (filters.day && filters.shift) and.push({ availability: { $elemMatch: { day: filters.day, shift: filters.shift } } });
  else if (filters.day) and.push({ 'availability.day': filters.day });
  else if (filters.shift) and.push({ 'availability.shift': filters.shift });
  if (filters.minFee) and.push({ hourlyRate: { $gte: Number(filters.minFee) } });
  if (filters.maxFee) and.push({ hourlyRate: { $lte: Number(filters.maxFee) } });

  const sortMap = {
    'fee-asc': { hourlyRate: 1, _id: 1 },
    'fee-desc': { hourlyRate: -1, _id: 1 },
    'rating-desc': { rating: -1, _id: 1 },
    'rating-asc': { rating: 1, _id: 1 },
    'experience-desc': { experienceYears: -1, _id: 1 },
  };
  const sort = sortMap[filters.sort] || { createdAt: 1, _id: 1 };
  const query = and.length ? { $and: and } : {};
  const [records, total] = await Promise.all([
    Tutor.find(query).select(publicProjection).sort(sort).skip((page - 1) * limit).limit(limit).lean(),
    Tutor.countDocuments(query),
  ]);
  return {
    data: records.map(tutor => tutorDTO(tutor)),
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
}

async function findTutorById(id, { includePrivate = false, includeLoginEmail = false } = {}) {
  let query = Tutor.findById(id);
  if (!includePrivate) query = query.select(publicProjection);
  if (includeLoginEmail) query = query.populate({ path: 'userId', select: 'email' });
  const tutor = await query.lean();
  const dto = tutorDTO(tutor, { includePrivate });
  if (!dto) return null;
  const bookedSlots = await getBookedSlotsForTutor(tutor._id);
  const busySlots = Array.isArray(tutor.busySlots) ? tutor.busySlots : [];
  dto.busySlots = busySlots;
  dto.bookedSlots = bookedSlots;
  dto.availability = computeFreeAvailability(busySlots, bookedSlots);
  return dto;
}

async function findTutorByUserId(userId, { includeLoginEmail = false } = {}) {
  let query = Tutor.findOne({ userId });
  if (includeLoginEmail) query = query.populate({ path: 'userId', select: 'email' });
  return query.lean();
}

async function findAdminTutors({ page = 1, limit = 10 } = {}) {
  const [records, total] = await Promise.all([
    Tutor.find().populate({ path: 'userId', select: 'email' }).sort({ fullName: 1, _id: 1 }).skip((page - 1) * limit).limit(limit).lean(),
    Tutor.countDocuments(),
  ]);
  const tutorIds = records.map(tutor => tutor._id);
  const activeCounts = tutorIds.length
    ? await BookingRequest.aggregate([
        { $match: { tutorId: { $in: tutorIds }, status: 'accepted' } },
        { $group: { _id: '$tutorId', count: { $sum: 1 } } },
      ])
    : [];
  const activeMap = new Map(activeCounts.map(item => [String(item._id), item.count]));
  return {
    data: records.map(tutor => ({
      ...tutorDTO(tutor, { includePrivate: true }),
      activeClasses: activeMap.get(String(tutor._id)) || 0,
    })),
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
}

async function createTutor(data) {
  const tutor = await Tutor.create(data);
  return tutorDTO(tutor, { includePrivate: true });
}

async function contactConflict({ phone, contactEmail }, exceptId = null) {
  const or = [];
  if (phone) or.push({ phone: String(phone).replace(/[\s.\-()]/g, '') });
  if (contactEmail) or.push({ contactEmail: String(contactEmail).trim().toLowerCase() });
  if (!or.length) return null;
  const filter = { $or: or };
  if (exceptId) filter._id = { $ne: exceptId };
  return Tutor.exists(filter);
}

module.exports = {
  dayNames,
  computeFreeAvailability,
  getShiftFromStartTime,
  getBookedSlotsForTutor,
  tutorDTO,
  normalizeTutorInput,
  validateTutorInput,
  normalizePagination,
  findPublicTutors,
  findTutorById,
  findTutorByUserId,
  findAdminTutors,
  createTutor,
  contactConflict,
};
