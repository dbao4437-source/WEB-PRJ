const mongoose = require('mongoose');
const Tutor = require('../../../models/Tutor');
const User = require('../../../models/User');

const DAY_NAMES = ['Chủ Nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
const ACTIVE_ENROLLMENT_STATUSES = ['pending', 'active'];
const ACTIVE_ENROLLMENT_STATUS_SET = new Set(ACTIVE_ENROLLMENT_STATUSES);

const isValidDateKey = (value) => /^\d{4}-\d{2}-\d{2}$/.test(String(value || ''));

const getShiftFromStartTime = (startTime = '') => {
  const text = String(startTime || '').trim();
  if (!text) return '';
  const [hourText] = text.split(':');
  if (!/^\d{1,2}$/.test(hourText)) return '';
  const hour = Number(hourText);
  if (!Number.isFinite(hour) || hour < 0 || hour > 23) return '';
  if (hour < 12) return 'Sáng';
  if (hour < 18) return 'Chiều';
  return 'Tối';
};

const getDateKeyInTimeZone = (date = new Date(), timeZone = 'Asia/Ho_Chi_Minh') => {
  const formatWithZone = (zone) => {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: zone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(date);
    const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
    return `${values.year}-${values.month}-${values.day}`;
  };
  try {
    return formatWithZone(timeZone || 'Asia/Ho_Chi_Minh');
  } catch {
    return formatWithZone('Asia/Ho_Chi_Minh');
  }
};

const getScheduleDays = (schedule = {}) => {
  const raw = Array.isArray(schedule.daysOfWeek) && schedule.daysOfWeek.length
    ? schedule.daysOfWeek
    : Number.isInteger(schedule.dayOfWeek) ? [schedule.dayOfWeek] : [];
  const seen = new Set();
  const days = [];
  for (const value of raw) {
    const dayIdx = Number(value);
    if (!Number.isInteger(dayIdx) || dayIdx < 0 || dayIdx > 6 || seen.has(dayIdx)) continue;
    seen.add(dayIdx);
    days.push(dayIdx);
  }
  return days;
};

const getFirstDateForDayInRange = (startDate, endDate, dayIdx) => {
  const start = Date.parse(`${startDate}T00:00:00Z`);
  const end = Date.parse(`${endDate}T00:00:00Z`);
  if (!Number.isFinite(start) || !Number.isFinite(end) || start > end) return null;
  const offset = (dayIdx - new Date(start).getUTCDay() + 7) % 7;
  const first = start + offset * 86400000;
  return first <= end ? new Date(first).toISOString().slice(0, 10) : null;
};

const isEnrollmentActiveNow = (enrollment, now = new Date()) => {
  if (!enrollment) return false;
  const status = enrollment.status ?? 'active';
  if (!ACTIVE_ENROLLMENT_STATUS_SET.has(status)) return false;
  if (isValidDateKey(enrollment.endDate)) {
    const todayKey = getDateKeyInTimeZone(now, enrollment.timeZone || 'Asia/Ho_Chi_Minh');
    if (enrollment.endDate < todayKey) return false;
  }
  return true;
};

const getDateKeys = (startDate, endDate) => {
  const start = Date.parse(`${startDate}T00:00:00Z`);
  const end = Date.parse(`${endDate}T00:00:00Z`);
  if (!Number.isFinite(start) || !Number.isFinite(end) || start > end) return [];

  const dates = [];
  for (let timestamp = start; timestamp <= end; timestamp += 86400000) {
    dates.push(new Date(timestamp).toISOString().slice(0, 10));
  }
  return dates;
};

const getZonedInstant = (dateKey, startTime, timeZone) => {
  const [year, month, day] = dateKey.split('-').map(Number);
  const [hour, minute] = startTime.split(':').map(Number);
  const target = Date.UTC(year, month - 1, day, hour, minute);
  let guess = target;

  for (let attempt = 0; attempt < 4; attempt += 1) {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }).formatToParts(new Date(guess));
    const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
    const represented = Date.UTC(
      Number(values.year), Number(values.month) - 1, Number(values.day),
      Number(values.hour), Number(values.minute),
    );
    const adjustment = target - represented;
    if (adjustment === 0) return guess;
    guess += adjustment;
  }

  return guess;
};

const getOccurrences = (schedule) => {
  const days = getScheduleDays(schedule);
  if (!isValidDateKey(schedule?.startDate) || !isValidDateKey(schedule?.endDate) || !schedule?.startTime || !days.length) {
    return [];
  }

  const timeZone = schedule.timeZone || 'Asia/Ho_Chi_Minh';
  const durationMinutes = Number(schedule.durationMinutes) > 0 ? Number(schedule.durationMinutes) : 90;
  return getDateKeys(schedule.startDate, schedule.endDate)
    .filter((dateKey) => days.includes(new Date(`${dateKey}T00:00:00Z`).getUTCDay()))
    .map((dateKey) => {
      const start = getZonedInstant(dateKey, schedule.startTime, timeZone);
      return { dateKey, start, end: start + durationMinutes * 60000 };
    });
};

const formatClock = (timestamp, timeZone) => new Intl.DateTimeFormat('vi-VN', {
  timeZone,
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
}).format(new Date(timestamp));

const formatSlotLabels = (dayIndices, shift) => dayIndices
  .map((dayIdx) => `${DAY_NAMES[dayIdx]} (${shift})`)
  .join(', ');

const findShiftOverlap = (candidate, existing) => {
  const candidateDays = getScheduleDays(candidate);
  const existingDays = getScheduleDays(existing);
  const commonDays = candidateDays.filter((dayIdx) => existingDays.includes(dayIdx));
  if (!commonDays.length) return null;

  const candidateShift = getShiftFromStartTime(candidate?.startTime);
  const existingShift = getShiftFromStartTime(existing?.startTime);
  if (!candidateShift || !existingShift || candidateShift !== existingShift) return null;

  const cStart = isValidDateKey(candidate?.startDate) ? candidate.startDate : '';
  const cEnd = isValidDateKey(candidate?.endDate) ? candidate.endDate : '';
  const eStart = isValidDateKey(existing?.startDate) ? existing.startDate : '';
  const eEnd = isValidDateKey(existing?.endDate) ? existing.endDate : '';

  if (cStart && eEnd && cStart > eEnd) return null;
  if (eStart && cEnd && eStart > cEnd) return null;

  const overlapStart = cStart && eStart ? (cStart > eStart ? cStart : eStart) : (cStart || eStart);
  const overlapEnd = cEnd && eEnd ? (cEnd < eEnd ? cEnd : eEnd) : (cEnd || eEnd);

  if (overlapStart && overlapEnd) {
    if (overlapStart > overlapEnd) return null;
    const matchedDays = [];
    let firstDate = '';
    for (const dayIdx of commonDays) {
      const dateKey = getFirstDateForDayInRange(overlapStart, overlapEnd, dayIdx);
      if (!dateKey) continue;
      matchedDays.push(dayIdx);
      if (!firstDate || dateKey < firstDate) firstDate = dateKey;
    }
    if (!matchedDays.length) return null;
    return { days: matchedDays, shift: candidateShift, firstDate };
  }

  return { days: commonDays, shift: candidateShift, firstDate: overlapStart || '' };
};

const normalizeManualBusySlots = (rawSlots = []) => {
  const seen = new Set();
  const slots = [];
  for (const slot of Array.isArray(rawSlots) ? rawSlots : []) {
    const day = String(slot?.day || '').trim();
    const shift = String(slot?.shift || '').trim();
    if (!day || !shift) continue;
    const key = `${day}|${shift}`;
    if (seen.has(key)) continue;
    seen.add(key);
    slots.push({ day, shift });
  }
  return slots;
};

const resolveTutorContext = async ({ tutorId, tutorUserId = null, tutor = null } = {}) => {
  let tutorDoc = tutor;
  const needsLookup = !tutorDoc || tutorDoc.busySlots === undefined;
  if (needsLookup && tutorId && mongoose.isValidObjectId(tutorId)) {
    tutorDoc = await Tutor.findById(tutorId).select('_id userId busySlots').lean();
    if (!tutorDoc) {
      tutorDoc = await Tutor.findOne({ userId: tutorId }).select('_id userId busySlots').lean();
    }
  } else if (needsLookup && tutorUserId && mongoose.isValidObjectId(tutorUserId)) {
    tutorDoc = await Tutor.findOne({ userId: tutorUserId }).select('_id userId busySlots').lean();
  }

  const byId = new Map();
  for (const candidate of [
    tutorDoc?._id,
    tutorDoc?.userId?._id || tutorDoc?.userId,
    tutorId,
    tutorUserId,
  ]) {
    if (candidate && mongoose.isValidObjectId(candidate)) {
      byId.set(String(candidate), new mongoose.Types.ObjectId(String(candidate)));
    }
  }

  return {
    tutorDoc: tutorDoc || null,
    objectIds: [...byId.values()],
    idSet: new Set(byId.keys()),
  };
};

const getTutorBookedSlots = async ({ tutorId, tutorUserId = null, tutor = null, now = new Date() } = {}) => {
  const { objectIds, idSet } = await resolveTutorContext({
    tutorId,
    tutorUserId,
    tutor: tutor || { _id: tutorId, userId: tutorUserId, busySlots: [] },
  });
  if (!objectIds.length) return [];

  const students = await User.find({
    role: 'student',
    'enrollments.tutorId': { $in: objectIds },
  }).select('fullName enrollments').lean();

  const slotByKey = new Map();
  const slots = [];
  for (const student of students) {
    for (const enrollment of student.enrollments || []) {
      if (!idSet.has(String(enrollment.tutorId)) || !isEnrollmentActiveNow(enrollment, now)) continue;
      const shift = getShiftFromStartTime(enrollment.startTime);
      if (!shift) continue;
      const days = getScheduleDays(enrollment);
      const rangeEntry = {
        startDate: enrollment.startDate || '',
        endDate: enrollment.endDate || '',
        status: enrollment.status || 'active',
      };
      for (const dayIdx of days) {
        const day = DAY_NAMES[dayIdx];
        const key = `${day}|${shift}`;
        const existingSlot = slotByKey.get(key);
        if (existingSlot) {
          existingSlot.ranges.push(rangeEntry);
          continue;
        }
        const entry = {
          day,
          shift,
          studentName: student.fullName || '',
          subject: enrollment.subject || '',
          startTime: enrollment.startTime || '',
          status: enrollment.status || 'active',
          startDate: enrollment.startDate || '',
          endDate: enrollment.endDate || '',
          ranges: [rangeEntry],
        };
        slotByKey.set(key, entry);
        slots.push(entry);
      }
    }
  }

  return slots;
};

const getTutorOccupiedSlots = async ({ tutorId, tutorUserId = null, tutor = null, now = new Date() } = {}) => {
  const context = await resolveTutorContext({ tutorId, tutorUserId, tutor });
  const busySlots = normalizeManualBusySlots(context.tutorDoc?.busySlots || []);
  const bookedSlots = await getTutorBookedSlots({
    tutorId: context.tutorDoc?._id || tutorId,
    tutorUserId: context.tutorDoc?.userId?._id || context.tutorDoc?.userId || tutorUserId,
    tutor: {
      ...context.tutorDoc,
      _id: context.tutorDoc?._id || tutorId,
      userId: context.tutorDoc?.userId?._id || context.tutorDoc?.userId || tutorUserId,
      busySlots,
    },
    now,
  });

  const bookedKeys = new Set(bookedSlots.map((slot) => `${slot.day}|${slot.shift}`));
  const occupiedSlots = [
    ...bookedSlots.map((slot) => ({ ...slot, source: 'booked' })),
    ...busySlots
      .filter((slot) => !bookedKeys.has(`${slot.day}|${slot.shift}`))
      .map((slot) => ({ ...slot, source: 'manual' })),
  ];

  return { busySlots, bookedSlots, occupiedSlots };
};

const findScheduleConflict = async ({
  tutorId,
  tutorUserId = null,
  tutor = null,
  studentId,
  schedule,
  excludeEnrollmentId,
}) => {
  const candidateDays = getScheduleDays(schedule);
  const candidateShift = getShiftFromStartTime(schedule?.startTime);
  const candidateOccurrences = getOccurrences(schedule);
  const activeCandidateDays = isValidDateKey(schedule?.startDate) && isValidDateKey(schedule?.endDate)
    ? candidateDays.filter((dayIdx) => Boolean(getFirstDateForDayInRange(schedule.startDate, schedule.endDate, dayIdx)))
    : candidateDays;

  if (!activeCandidateDays.length && !candidateOccurrences.length) return null;

  const { tutorDoc, objectIds: tutorIdentityIds, idSet: tutorIdSet } = await resolveTutorContext({
    tutorId,
    tutorUserId,
    tutor,
  });

  if (candidateShift && activeCandidateDays.length) {
    const manualBusySlots = normalizeManualBusySlots(tutorDoc?.busySlots || []);
    if (manualBusySlots.length) {
      const manualBusyKeys = new Set(manualBusySlots.map((slot) => `${slot.day}|${slot.shift}`));
      const matchedDays = activeCandidateDays.filter(
        (dayIdx) => manualBusyKeys.has(`${DAY_NAMES[dayIdx]}|${candidateShift}`),
      );
      if (matchedDays.length) {
        const slotLabels = formatSlotLabels(matchedDays, candidateShift);
        return {
          type: 'tutor_busy',
          reason: 'manual_busy',
          shift: candidateShift,
          days: matchedDays.map((dayIdx) => DAY_NAMES[dayIdx]),
          slots: matchedDays.map((dayIdx) => ({ day: DAY_NAMES[dayIdx], shift: candidateShift })),
          message: `Gia sư đã bận vào ${slotLabels}. Vui lòng chọn lịch khác.`,
        };
      }
    }
  }

  const queryOr = [];
  if (studentId && mongoose.isValidObjectId(studentId)) {
    queryOr.push({ _id: studentId });
  }
  if (tutorIdentityIds.length) {
    queryOr.push({
      enrollments: {
        $elemMatch: {
          tutorId: { $in: tutorIdentityIds },
          status: { $in: ACTIVE_ENROLLMENT_STATUSES },
        },
      },
    });
  }
  if (!queryOr.length) return null;

  const students = await User.find({
    role: 'student',
    $or: queryOr,
  }).select('fullName enrollments').lean();

  for (const student of students) {
    for (const enrollment of student.enrollments || []) {
      if (excludeEnrollmentId && String(enrollment._id) === String(excludeEnrollmentId)) continue;
      const enrollmentStatus = enrollment.status ?? 'active';
      if (!ACTIVE_ENROLLMENT_STATUS_SET.has(enrollmentStatus)) continue;

      const isSameTutor = tutorIdSet.has(String(enrollment.tutorId));
      const isSameStudent = Boolean(studentId && String(student._id) === String(studentId));
      if (!isSameTutor && !isSameStudent) continue;

      if (isSameTutor) {
        const shiftOverlap = findShiftOverlap(schedule, enrollment);
        if (shiftOverlap) {
          const slotLabels = formatSlotLabels(shiftOverlap.days, shiftOverlap.shift);
          const statusNote = enrollmentStatus === 'pending' ? 'đang có yêu cầu chờ duyệt' : 'đã có lớp';
          const subjectNote = enrollment.subject ? ` môn ${enrollment.subject}` : '';
          return {
            type: 'tutor',
            reason: enrollmentStatus === 'pending' ? 'tutor_pending_enrollment' : 'tutor_active_enrollment',
            date: shiftOverlap.firstDate,
            shift: shiftOverlap.shift,
            days: shiftOverlap.days.map((dayIdx) => DAY_NAMES[dayIdx]),
            slots: shiftOverlap.days.map((dayIdx) => ({ day: DAY_NAMES[dayIdx], shift: shiftOverlap.shift })),
            className: enrollment.className || '',
            subject: enrollment.subject || '',
            message: `Trùng lịch: gia sư ${statusNote}${subjectNote} vào ${slotLabels}. Vui lòng chọn lịch khác.`,
          };
        }
      }

      if (!candidateOccurrences.length) continue;
      const existingOccurrences = getOccurrences(enrollment);
      for (const candidate of candidateOccurrences) {
        const existing = existingOccurrences.find((occurrence) =>
          candidate.start < occurrence.end && occurrence.start < candidate.end);
        if (!existing) continue;

        const timeZone = schedule.timeZone || 'Asia/Ho_Chi_Minh';
        const dayIdx = new Date(`${candidate.dateKey}T00:00:00Z`).getUTCDay();
        const shift = getShiftFromStartTime(schedule.startTime) || getShiftFromStartTime(enrollment.startTime);
        const slotLabel = shift ? `${DAY_NAMES[dayIdx]} (${shift})` : DAY_NAMES[dayIdx];
        const dateLabel = new Date(`${candidate.dateKey}T00:00:00Z`).toLocaleDateString('vi-VN', {
          timeZone: 'UTC', day: '2-digit', month: '2-digit', year: 'numeric',
        });
        const ownerLabel = isSameTutor
          ? `gia sư đã có lớp ${enrollment.subject || ''}`.trim()
          : 'bạn đã có lớp học khác';
        return {
          type: isSameTutor ? 'tutor' : 'student',
          date: candidate.dateKey,
          shift,
          days: [DAY_NAMES[dayIdx]],
          className: enrollment.className || '',
          subject: enrollment.subject || '',
          message: `Khung giờ bị trùng: ${ownerLabel} vào ${slotLabel}, ngày ${dateLabel}, ${formatClock(existing.start, timeZone)}–${formatClock(existing.end, timeZone)}. Vui lòng chọn lịch khác.`,
        };
      }
    }
  }

  return null;
};

module.exports = {
  DAY_NAMES,
  ACTIVE_ENROLLMENT_STATUSES,
  getShiftFromStartTime,
  getDateKeyInTimeZone,
  getScheduleDays,
  isEnrollmentActiveNow,
  findShiftOverlap,
  getTutorBookedSlots,
  getTutorOccupiedSlots,
  findScheduleConflict,
};
