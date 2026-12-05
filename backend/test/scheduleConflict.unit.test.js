const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const Tutor = require('../models/Tutor');
const User = require('../models/User');
const {
  findScheduleConflict,
  getTutorBookedSlots,
  getTutorOccupiedSlots,
} = require('../features/enrollments/services/scheduleConflictService');

const mockModels = ({ tutorDoc = null, students = [] }) => {
  const originalFindById = Tutor.findById;
  const originalFindOne = Tutor.findOne;
  const originalUserFind = User.find;

  const makeQuery = (result) => ({
    select() { return this; },
    async lean() { return result; },
  });

  Tutor.findById = () => makeQuery(tutorDoc);
  Tutor.findOne = () => makeQuery(tutorDoc);
  User.find = () => makeQuery(students);

  return () => {
    Tutor.findById = originalFindById;
    Tutor.findOne = originalFindOne;
    User.find = originalUserFind;
  };
};

test('chặn đăng ký khi trùng ca gia sư tự đánh dấu bận (Thứ 2 Chiều & Thứ 4 Chiều)', async () => {
  const tutorId = new mongoose.Types.ObjectId();
  const studentId = new mongoose.Types.ObjectId();
  const restore = mockModels({
    tutorDoc: {
      _id: tutorId,
      busySlots: [
        { day: 'Thứ 2', shift: 'Chiều' },
        { day: 'Thứ 4', shift: 'Chiều' },
      ],
    },
    students: [],
  });

  try {
    const conflict = await findScheduleConflict({
      tutorId,
      studentId,
      schedule: {
        daysOfWeek: [1, 3],
        startTime: '14:00',
        startDate: '2026-12-06',
        endDate: '2027-05-20',
        durationMinutes: 90,
        timeZone: 'Asia/Ho_Chi_Minh',
      },
    });

    assert.ok(conflict);
    assert.equal(conflict.type, 'tutor_busy');
    assert.match(conflict.message, /Thứ 2 \(Chiều\)/);
    assert.match(conflict.message, /Thứ 4 \(Chiều\)/);
  } finally {
    restore();
  }
});

test('lớp Chờ duyệt (pending) lập tức hiện Có lịch và chặn học viên khác đăng ký trùng ca', async () => {
  const tutorId = new mongoose.Types.ObjectId();
  const studentAId = new mongoose.Types.ObjectId();
  const studentBId = new mongoose.Types.ObjectId();
  const pendingEnrollmentId = new mongoose.Types.ObjectId();
  const students = [
    {
      _id: studentAId,
      fullName: 'Học viên A',
      enrollments: [
        {
          _id: pendingEnrollmentId,
          tutorId,
          subject: 'Toán',
          className: '10A',
          dayOfWeek: 1,
          daysOfWeek: [1, 3],
          startTime: '14:00',
          startDate: '2026-12-06',
          endDate: '2027-05-20',
          durationMinutes: 90,
          timeZone: 'Asia/Ho_Chi_Minh',
          status: 'pending',
        },
      ],
    },
  ];
  const restore = mockModels({
    tutorDoc: { _id: tutorId, busySlots: [] },
    students,
  });

  try {
    const bookedSlots = await getTutorBookedSlots({
      tutorId,
      now: new Date('2026-12-06T03:00:00Z'),
    });
    assert.equal(bookedSlots.length, 2);
    assert.equal(bookedSlots.some((slot) => slot.day === 'Thứ 2' && slot.shift === 'Chiều' && slot.status === 'pending'), true);
    assert.equal(bookedSlots.some((slot) => slot.day === 'Thứ 4' && slot.shift === 'Chiều' && slot.status === 'pending'), true);

    const conflict = await findScheduleConflict({
      tutorId,
      studentId: studentBId,
      schedule: {
        daysOfWeek: [1, 3],
        startTime: '14:00',
        startDate: '2026-12-06',
        endDate: '2027-05-20',
        durationMinutes: 90,
        timeZone: 'Asia/Ho_Chi_Minh',
      },
    });
    assert.ok(conflict);
    assert.equal(conflict.reason, 'tutor_pending_enrollment');
    assert.match(conflict.message, /Thứ 2 \(Chiều\)/);
  } finally {
    restore();
  }
});

test('lớp Đã nhận (active) chặn đăng ký trùng cùng ca (08:00 chặn 10:00 cùng ca Sáng)', async () => {
  const tutorId = new mongoose.Types.ObjectId();
  const studentAId = new mongoose.Types.ObjectId();
  const studentBId = new mongoose.Types.ObjectId();
  const restore = mockModels({
    tutorDoc: { _id: tutorId, busySlots: [] },
    students: [
      {
        _id: studentAId,
        fullName: 'Học viên A',
        enrollments: [
          {
            _id: new mongoose.Types.ObjectId(),
            tutorId,
            subject: 'Vật lý',
            className: '11A',
            dayOfWeek: 2,
            daysOfWeek: [2, 5],
            startTime: '08:00',
            startDate: '2026-12-07',
            endDate: '2027-02-28',
            durationMinutes: 90,
            timeZone: 'Asia/Ho_Chi_Minh',
            status: 'active',
          },
        ],
      },
    ],
  });

  try {
    const conflict = await findScheduleConflict({
      tutorId,
      studentId: studentBId,
      schedule: {
        daysOfWeek: [2, 5],
        startTime: '10:00',
        startDate: '2026-12-10',
        endDate: '2027-01-30',
        durationMinutes: 90,
        timeZone: 'Asia/Ho_Chi_Minh',
      },
    });
    assert.ok(conflict);
    assert.equal(conflict.reason, 'tutor_active_enrollment');
    assert.match(conflict.message, /Thứ 3 \(Sáng\)/);
  } finally {
    restore();
  }
});

test('duyệt lớp pending -> active loại trừ chính nó (excludeEnrollmentId) nên không tự bị chặn 409', async () => {
  const tutorId = new mongoose.Types.ObjectId();
  const studentId = new mongoose.Types.ObjectId();
  const pendingEnrollmentId = new mongoose.Types.ObjectId();
  const pendingEnrollment = {
    _id: pendingEnrollmentId,
    tutorId,
    subject: 'Tiếng Anh',
    className: '12A',
    dayOfWeek: 1,
    daysOfWeek: [1, 3],
    startTime: '14:00',
    startDate: '2026-12-06',
    endDate: '2027-05-20',
    durationMinutes: 90,
    timeZone: 'Asia/Ho_Chi_Minh',
    status: 'pending',
  };
  const restore = mockModels({
    tutorDoc: { _id: tutorId, busySlots: [] },
    students: [{ _id: studentId, fullName: 'Học viên A', enrollments: [pendingEnrollment] }],
  });

  try {
    const conflict = await findScheduleConflict({
      tutorId,
      studentId,
      excludeEnrollmentId: pendingEnrollmentId,
      schedule: pendingEnrollment,
    });
    assert.equal(conflict, null);
  } finally {
    restore();
  }
});

test('lớp bị Từ chối (rejected) tự trả lại ô lịch và không chặn đăng ký mới', async () => {
  const tutorId = new mongoose.Types.ObjectId();
  const studentAId = new mongoose.Types.ObjectId();
  const studentBId = new mongoose.Types.ObjectId();
  const restore = mockModels({
    tutorDoc: { _id: tutorId, busySlots: [] },
    students: [
      {
        _id: studentAId,
        fullName: 'Học viên A',
        enrollments: [
          {
            _id: new mongoose.Types.ObjectId(),
            tutorId,
            subject: 'Hóa học',
            className: '10A',
            dayOfWeek: 1,
            daysOfWeek: [1, 3],
            startTime: '14:00',
            startDate: '2026-12-06',
            endDate: '2027-05-20',
            durationMinutes: 90,
            timeZone: 'Asia/Ho_Chi_Minh',
            status: 'rejected',
          },
        ],
      },
    ],
  });

  try {
    const occupied = await getTutorOccupiedSlots({
      tutorId,
      now: new Date('2026-12-06T03:00:00Z'),
    });
    assert.equal(occupied.bookedSlots.length, 0);
    assert.equal(occupied.occupiedSlots.length, 0);

    const conflict = await findScheduleConflict({
      tutorId,
      studentId: studentBId,
      schedule: {
        daysOfWeek: [1, 3],
        startTime: '14:00',
        startDate: '2026-12-06',
        endDate: '2027-05-20',
        durationMinutes: 90,
        timeZone: 'Asia/Ho_Chi_Minh',
      },
    });
    assert.equal(conflict, null);
  } finally {
    restore();
  }
});

test('lớp active đã quá ngày kết thúc (endDate) tự trả lại ô lịch', async () => {
  const tutorId = new mongoose.Types.ObjectId();
  const studentAId = new mongoose.Types.ObjectId();
  const studentBId = new mongoose.Types.ObjectId();
  const restore = mockModels({
    tutorDoc: { _id: tutorId, busySlots: [] },
    students: [
      {
        _id: studentAId,
        fullName: 'Học viên cũ',
        enrollments: [
          {
            _id: new mongoose.Types.ObjectId(),
            tutorId,
            subject: 'Toán',
            className: '9A',
            dayOfWeek: 1,
            daysOfWeek: [1, 3],
            startTime: '14:00',
            startDate: '2026-09-01',
            endDate: '2026-11-30',
            durationMinutes: 90,
            timeZone: 'Asia/Ho_Chi_Minh',
            status: 'active',
          },
        ],
      },
    ],
  });

  try {
    const bookedSlots = await getTutorBookedSlots({
      tutorId,
      now: new Date('2026-12-06T03:00:00Z'),
    });
    assert.equal(bookedSlots.length, 0);

    const conflict = await findScheduleConflict({
      tutorId,
      studentId: studentBId,
      schedule: {
        daysOfWeek: [1, 3],
        startTime: '14:00',
        startDate: '2026-12-06',
        endDate: '2027-05-20',
        durationMinutes: 90,
        timeZone: 'Asia/Ho_Chi_Minh',
      },
    });
    assert.equal(conflict, null);
  } finally {
    restore();
  }
});

test('ô trống cho phép đăng ký và nhận lớp bình thường', async () => {
  const tutorId = new mongoose.Types.ObjectId();
  const studentId = new mongoose.Types.ObjectId();
  const restore = mockModels({
    tutorDoc: {
      _id: tutorId,
      busySlots: [{ day: 'Thứ 6', shift: 'Tối' }],
    },
    students: [],
  });

  try {
    const conflict = await findScheduleConflict({
      tutorId,
      studentId,
      schedule: {
        daysOfWeek: [2, 4],
        startTime: '18:00',
        startDate: '2026-12-07',
        endDate: '2027-03-01',
        durationMinutes: 90,
        timeZone: 'Asia/Ho_Chi_Minh',
      },
    });
    assert.equal(conflict, null);
  } finally {
    restore();
  }
});

test('hai lớp cùng thứ và ca nhưng khoảng ngày không chồng nhau thì không bị chặn', async () => {
  const tutorId = new mongoose.Types.ObjectId();
  const studentAId = new mongoose.Types.ObjectId();
  const studentBId = new mongoose.Types.ObjectId();
  const restore = mockModels({
    tutorDoc: { _id: tutorId, busySlots: [] },
    students: [
      {
        _id: studentAId,
        fullName: 'Học viên A',
        enrollments: [
          {
            _id: new mongoose.Types.ObjectId(),
            tutorId,
            subject: 'Toán',
            className: '10A',
            dayOfWeek: 1,
            daysOfWeek: [1, 3],
            startTime: '14:00',
            startDate: '2026-12-06',
            endDate: '2026-12-20',
            durationMinutes: 90,
            timeZone: 'Asia/Ho_Chi_Minh',
            status: 'active',
          },
        ],
      },
    ],
  });

  try {
    const conflict = await findScheduleConflict({
      tutorId,
      studentId: studentBId,
      schedule: {
        daysOfWeek: [1, 3],
        startTime: '14:00',
        startDate: '2027-01-04',
        endDate: '2027-02-28',
        durationMinutes: 90,
        timeZone: 'Asia/Ho_Chi_Minh',
      },
    });
    assert.equal(conflict, null);
  } finally {
    restore();
  }
});
