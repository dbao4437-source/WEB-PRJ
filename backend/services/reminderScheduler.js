const User = require('../models/User');
const { createNotification } = require('./notificationService');

const dayNumbers = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
const reminderLeadMinutes = 30;

const getZonedParts = (date, timeZone) => {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return {
    date: `${values.year}-${values.month}-${values.day}`,
    dayOfWeek: dayNumbers[values.weekday],
    time: `${values.hour}:${values.minute}`,
  };
};

const runLessonReminderCheck = async (now = new Date()) => {
  const students = await User.find({
    role: 'student',
    'enrollments.0': { $exists: true },
  }).select('_id enrollments').lean();
  const targetTime = new Date(now.getTime() + reminderLeadMinutes * 60_000);

  for (const student of students) {
    for (const enrollment of student.enrollments) {
      if (enrollment.status !== 'active' || enrollment.paymentStatus !== 'paid') continue;
      const scheduledDays = enrollment.daysOfWeek?.length ? enrollment.daysOfWeek : [enrollment.dayOfWeek];
      if (!scheduledDays.some(Number.isInteger) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(enrollment.startTime || '')) continue;

      const timeZone = enrollment.timeZone || 'Asia/Ho_Chi_Minh';
      let localTarget;
      try {
        localTarget = getZonedParts(targetTime, timeZone);
      } catch (error) {
        console.error(`Múi giờ không hợp lệ cho enrollment ${enrollment._id}:`, error.message);
        continue;
      }

      if (!scheduledDays.includes(localTarget.dayOfWeek) || localTarget.time !== enrollment.startTime) continue;
      if (enrollment.startDate && localTarget.date < enrollment.startDate) continue;
      if (enrollment.endDate && localTarget.date > enrollment.endDate) continue;

      await createNotification({
        recipientId: student._id,
        type: 'lesson_reminder',
        title: 'Buổi học sắp bắt đầu',
        message: `Buổi học ${enrollment.subject} với gia sư ${enrollment.tutorName} sẽ bắt đầu sau 30 phút.`,
        relatedEnrollmentId: String(enrollment._id),
        lessonDate: localTarget.date,
        dedupeKey: `lesson-reminder:${student._id}:${enrollment._id}:${localTarget.date}`,
      });
    }
  }
};

const startReminderScheduler = () => {
  let running = false;
  const run = async () => {
    if (running) return;
    running = true;
    try {
      await runLessonReminderCheck();
    } catch (error) {
      console.error('Không thể kiểm tra lịch nhắc buổi học:', error.message);
    } finally {
      running = false;
    }
  };
  run();
  return setInterval(run, 60_000);
};

module.exports = { startReminderScheduler, runLessonReminderCheck };
