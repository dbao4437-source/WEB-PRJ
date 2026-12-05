const test = require('node:test');
const assert = require('node:assert/strict');
const Tutor = require('../models/Tutor');
const tutorService = require('../services/tutorService');

test('normalizePagination falls back on invalid values and caps limit at 50', () => {
  assert.deepEqual(tutorService.normalizePagination(undefined, undefined), { page: 1, limit: 10 });
  assert.deepEqual(tutorService.normalizePagination('-2', 'abc'), { page: 1, limit: 10 });
  assert.deepEqual(tutorService.normalizePagination('0', '0'), { page: 1, limit: 10 });
  assert.deepEqual(tutorService.normalizePagination('3', '9'), { page: 3, limit: 9 });
  assert.deepEqual(tutorService.normalizePagination('2', '50'), { page: 2, limit: 50 });
  assert.deepEqual(tutorService.normalizePagination('2', '51'), { page: 2, limit: 10 });
});

test('validateTutorInput validates required fields, phone, email, format, and availability', () => {
  const missingAll = tutorService.validateTutorInput({}, { requireAll: true });
  assert.ok(missingAll.fullName);
  assert.ok(missingAll.subjects);
  assert.ok(missingAll.grades);
  assert.ok(missingAll.areas);
  assert.ok(missingAll.education);
  assert.ok(missingAll.phone);
  assert.ok(missingAll.contactEmail);
  assert.ok(missingAll.hourlyRate);

  const invalidFields = tutorService.validateTutorInput({
    phone: '012345',
    contactEmail: 'invalid-email',
    teachingFormat: 'Hybrid',
    experienceYears: -1,
    availability: [{ day: 'Thứ 2', shift: '' }],
  });
  assert.ok(invalidFields.phone);
  assert.ok(invalidFields.contactEmail);
  assert.ok(invalidFields.teachingFormat);
  assert.ok(invalidFields.experienceYears);
  assert.ok(invalidFields.availability);

  const valid = tutorService.validateTutorInput({
    fullName: 'Nguyễn Minh Anh',
    subjects: ['Toán'],
    grades: ['Cấp 3 (THPT)'],
    areas: ['Cầu Giấy'],
    education: 'ĐHQG Hà Nội (VNU)',
    phone: '+84987654321',
    contactEmail: 'minhanh@example.com',
    hourlyRate: 250000,
    teachingFormat: 'Cả hai',
    experienceYears: 4,
    availability: [{ day: 'Thứ 2', shift: 'Tối' }],
  }, { requireAll: true });
  assert.equal(valid, null);
});

test('normalizeTutorInput maps aliases and weeklyAvailability', () => {
  const normalized = tutorService.normalizeTutorInput({
    name: 'Trần Hoàng Nam',
    subjectsTaught: ['Vật lý'],
    levels: ['Cấp 3 (THPT)'],
    area: 'Đống Đa',
    mode: 'Online',
    fee: 200000,
    weeklyAvailability: [{ dayOfWeek: 1, timeSlot: 'Tối' }],
  });
  assert.equal(normalized.fullName, 'Trần Hoàng Nam');
  assert.deepEqual(normalized.subjects, ['Vật lý']);
  assert.deepEqual(normalized.grades, ['Cấp 3 (THPT)']);
  assert.deepEqual(normalized.areas, ['Đống Đa']);
  assert.equal(normalized.teachingFormat, 'Online');
  assert.equal(normalized.hourlyRate, 200000);
  assert.deepEqual(normalized.availability, [{ day: 'Thứ 2', shift: 'Tối' }]);
});

test('computeFreeAvailability excludes busySlots and bookedSlots', () => {
  const free = tutorService.computeFreeAvailability(
    [{ day: 'Thứ 2', shift: 'Sáng' }],
    [{ day: 'Thứ 2', shift: 'Chiều' }],
  );
  assert.equal(free.length, 19);
  assert.equal(free.some((slot) => slot.day === 'Thứ 2' && slot.shift === 'Sáng'), false);
  assert.equal(free.some((slot) => slot.day === 'Thứ 2' && slot.shift === 'Chiều'), false);
  assert.equal(free.some((slot) => slot.day === 'Thứ 2' && slot.shift === 'Tối'), true);
});

test('getShiftFromStartTime maps morning, afternoon, evening correctly', () => {
  assert.equal(tutorService.getShiftFromStartTime('08:30'), 'Sáng');
  assert.equal(tutorService.getShiftFromStartTime('14:00'), 'Chiều');
  assert.equal(tutorService.getShiftFromStartTime('19:30'), 'Tối');
  assert.equal(tutorService.getShiftFromStartTime('invalid'), '');
});

test('tutorDTO hides private fields publicly and preserves legacy pricing fields', () => {
  const doc = {
    _id: '507f1f77bcf86cd799439011',
    fullName: 'Lê Thu Hà',
    subjects: ['Tiếng Anh'],
    grades: ['Cấp 3 (THPT)'],
    areas: ['Ba Đình'],
    teachingFormat: 'Online',
    hourlyRate: 300000,
    pricePerSession: 450000,
    sessionsPerCourse: 12,
    pricePer25Min: 125000,
    phone: '0987654321',
    contactEmail: 'thuha@example.com',
  };

  const publicDto = tutorService.tutorDTO(doc);
  assert.equal(publicDto.phone, undefined);
  assert.equal(publicDto.contactEmail, undefined);
  assert.equal(publicDto.pricePerSession, 450000);
  assert.equal(publicDto.sessionsPerCourse, 12);
  assert.equal(publicDto.pricePer25Min, 125000);

  const privateDto = tutorService.tutorDTO(doc, { includePrivate: true });
  assert.equal(privateDto.phone, '0987654321');
  assert.equal(privateDto.contactEmail, 'thuha@example.com');
});

test('findPublicTutors escapes special regex characters, applies filters, stable sort, and pagination', async () => {
  const originalFind = Tutor.find;
  const originalCount = Tutor.countDocuments;
  let capturedQuery;
  let capturedSort;
  let capturedSkip;
  let capturedLimit;

  Tutor.find = (query) => {
    capturedQuery = query;
    return {
      select() { return this; },
      sort(sortObj) { capturedSort = sortObj; return this; },
      skip(skipNum) { capturedSkip = skipNum; return this; },
      limit(limitNum) { capturedLimit = limitNum; return this; },
      async lean() {
        return [
          {
            _id: '507f1f77bcf86cd799439012',
            fullName: 'Phạm Quang Huy',
            subjects: ['Tin học'],
            grades: ['Luyện thi'],
            areas: ['Cầu Giấy'],
            teachingFormat: 'Cả hai',
            hourlyRate: 220000,
            rating: 4.9,
            experienceYears: 5,
            availability: [{ day: 'Thứ 3', shift: 'Tối' }],
          },
        ];
      },
    };
  };
  Tutor.countDocuments = async () => 11;

  try {
    const result = await tutorService.findPublicTutors(
      {
        keyword: 'C++ (Toán)',
        subject: 'Tin học',
        grade: 'Luyện thi',
        area: 'Cầu Giấy',
        format: 'Online',
        day: 'Thứ 3',
        shift: 'Tối',
        sort: 'fee-asc',
      },
      { page: 2, limit: 9 },
    );

    assert.equal(result.total, 11);
    assert.equal(result.page, 2);
    assert.equal(result.limit, 9);
    assert.equal(result.totalPages, 2);
    assert.equal(result.data.length, 1);
    assert.deepEqual(capturedSort, { hourlyRate: 1, _id: 1 });
    assert.equal(capturedSkip, 9);
    assert.equal(capturedLimit, 9);
    assert.ok(Array.isArray(capturedQuery.$and));
    const keywordCond = capturedQuery.$and[0].$or[0].fullName;
    assert.ok(keywordCond instanceof RegExp);
    assert.equal(keywordCond.test('C++ (Toán)'), true);
  } finally {
    Tutor.find = originalFind;
    Tutor.countDocuments = originalCount;
  }
});
