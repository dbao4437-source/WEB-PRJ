const User = require('../../../models/User');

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
  const days = schedule.daysOfWeek?.length
    ? schedule.daysOfWeek
    : Number.isInteger(schedule.dayOfWeek) ? [schedule.dayOfWeek] : [];
  if (!schedule.startDate || !schedule.endDate || !schedule.startTime || !days.length) return [];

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

const findScheduleConflict = async ({
  tutorId,
  studentId,
  schedule,
  excludeEnrollmentId,
}) => {
  const candidateOccurrences = getOccurrences(schedule);
  if (!candidateOccurrences.length) return null;

  const students = await User.find({
    role: 'student',
    $or: [
      { _id: studentId },
      { enrollments: { $elemMatch: { tutorId, status: 'active' } } },
    ],
  }).select('fullName enrollments').lean();

  for (const student of students) {
    for (const enrollment of student.enrollments || []) {
      if (enrollment.status !== 'active' || String(enrollment._id) === String(excludeEnrollmentId || '')) continue;

      const isSameTutor = String(enrollment.tutorId) === String(tutorId);
      const isSameStudent = String(student._id) === String(studentId);
      if (!isSameTutor && !isSameStudent) continue;

      const existingOccurrences = getOccurrences(enrollment);
      for (const candidate of candidateOccurrences) {
        const existing = existingOccurrences.find((occurrence) =>
          candidate.start < occurrence.end && occurrence.start < candidate.end);
        if (!existing) continue;

        const timeZone = schedule.timeZone || 'Asia/Ho_Chi_Minh';
        const dateLabel = new Date(`${candidate.dateKey}T00:00:00Z`).toLocaleDateString('vi-VN', {
          timeZone: 'UTC', day: '2-digit', month: '2-digit', year: 'numeric',
        });
        const ownerLabel = isSameTutor
          ? `gia sư đã có lớp ${enrollment.subject || ''}`
          : 'bạn đã có lớp học khác';
        return {
          type: isSameTutor ? 'tutor' : 'student',
          date: candidate.dateKey,
          className: enrollment.className || '',
          subject: enrollment.subject || '',
          message: `Khung giờ bị trùng: ${ownerLabel} ngày ${dateLabel}, ${formatClock(existing.start, timeZone)}–${formatClock(existing.end, timeZone)}. Vui lòng chọn lịch khác.`,
        };
      }
    }
  }

  return null;
};

module.exports = { findScheduleConflict };
