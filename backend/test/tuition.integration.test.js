const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');
const { once } = require('node:events');
const fs = require('node:fs/promises');
const { tmpdir } = require('node:os');
const filePath = require('node:path');
const { test } = require('node:test');
const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
<<<<<<< HEAD
const Tutor = require('../models/Tutor');
=======
>>>>>>> 5e8aa018bc8bbe54dc3c98a7fa61a1ae45977d10
const Notification = require('../models/Notification');
const TuitionSettings = require('../features/enrollments/models/TuitionSettings');
const authRoutes = require('../routes/authRoutes');

const dbName = `tutorcenter_tuition_test_${randomBytes(8).toString('hex')}`;
const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+eKqsAAAAASUVORK5CYII=';
const unknownId = () => new mongoose.Types.ObjectId().toString();
const pastDate = (days) => new Date(Date.now() - days * 86_400_000).toISOString().slice(0, 10);
<<<<<<< HEAD
const futureDate = (days) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
=======
>>>>>>> 5e8aa018bc8bbe54dc3c98a7fa61a1ae45977d10
const dayOfWeek = (date) => new Date(`${date}T00:00:00Z`).getUTCDay();

test('Học phí và trả lương qua API với MongoDB', async (t) => {
  let server;
  t.after(async () => {
    try {
      if (server) await new Promise((resolve) => server.close(resolve));
      if (mongoose.connection.readyState === 1 && mongoose.connection.name === dbName) {
        await mongoose.connection.dropDatabase();
      }
    } finally {
      await mongoose.disconnect();
    }
  });
  await mongoose.connect('mongodb://127.0.0.1:27017', { dbName, serverSelectionTimeoutMS: 4000 });
  assert.equal(mongoose.connection.name, dbName);
  const app = express();
  app.use(express.json({ limit: '3mb' }));
  app.use('/api/auth', authRoutes);
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const origin = `http://127.0.0.1:${server.address().port}`;
  const api = `${origin}/api/auth`;

  const request = async (method, route, token, data, statuses = 200) => {
    const response = await fetch(api + route, {
      method,
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(data !== undefined ? { 'Content-Type': 'application/json' } : {}),
      },
      body: data === undefined ? undefined : JSON.stringify(data),
    });
    const body = await response.json();
    const expected = Array.isArray(statuses) ? statuses : [statuses];
    assert.ok(expected.includes(response.status), `${method} ${route}: HTTP ${response.status}, mong đợi ${expected.join('/')} · ${body.message || ''} ${body.error || ''}`);
    return { status: response.status, body };
  };

  const password = randomBytes(18).toString('hex');
  const hashedPassword = await bcrypt.hash(password, 4);
  const people = {};
  for (const [key, role, fullName] of [
    ['admin', 'admin', 'Quản trị QA'],
    ['student', 'student', 'Học viên QA'],
    ['other', 'student', 'Học viên khác'],
    ['tutor', 'tutor', 'Gia sư QA'],
    ['otherTutor', 'tutor', 'Gia sư khác'],
    ['blocked', 'admin', 'Quản trị bị khóa'],
  ]) {
    const email = `${key.toLowerCase()}@qa.invalid`;
    const user = await User.create({ fullName, role, email, password: hashedPassword, grade: role === 'student' ? '10' : '' });
    const { body } = await request('POST', '/login', null, { email, password });
    people[key] = { id: user.id, token: body.token };
  }
  await User.updateOne({ _id: people.blocked.id }, { $set: { status: 'blocked' } });
  const { admin, student, other, tutor, otherTutor, blocked } = people;

  const qr = '/admin/tuition/qr';
  const adminDashboard = async () => (await request('GET', '/admin/dashboard', admin.token)).body.data;
  const tutorDashboard = async () => (await request('GET', '/tutor/dashboard', tutor.token)).body.data;
  const { tutorProfileId } = await tutorDashboard();
<<<<<<< HEAD
  await t.test('Danh sách gia sư lấy học phí từ tài khoản nếu hồ sơ chưa có', async () => {
    await User.updateOne(
      { _id: tutor.id },
      { $set: { pricePerSession: 200000 } },
    );
    await Tutor.updateOne(
      { _id: tutorProfileId },
      { $set: { pricePerSession: 0 } },
    );
    const tutors = (await request('GET', '/tutors')).body;
    const listedTutor = tutors.find((item) => item._id === String(tutorProfileId));
    assert.ok(listedTutor);
    assert.equal(listedTutor.pricePerSession, 200000);
  });
=======
>>>>>>> 5e8aa018bc8bbe54dc3c98a7fa61a1ae45977d10
  const lesson1 = pastDate(28);
  const lesson2 = pastDate(25);
  const expectedTuition = 400000;
  const intendedPayout = 300000;
  let enrollmentId;
  const path = () => `/enrollments/${enrollmentId}`;
  const adminPath = () => `/admin/students/${student.id}${path()}`;
  const tutorPath = () => `/tutor/students/${student.id}${path()}`;
  const review = (decision, statuses = 200, token = admin.token) =>
    request('PUT', `${adminPath()}/payment/review`, token, { decision }, statuses);
  const submit = (statuses = 200, token = student.token) =>
    request('PUT', `${path()}/pay`, token, undefined, statuses);
  const instructions = (statuses = 200, token = student.token) =>
    request('GET', `${path()}/payment-instructions`, token, undefined, statuses);
  const payout = (data = { amount: intendedPayout, reference: 'QA-PAYOUT' }, statuses = 200, token = admin.token) =>
    request('PUT', `${adminPath()}/payout`, token, data, statuses);
  const complete = (date, statuses = 200, token = tutor.token) =>
    request('PUT', `${tutorPath()}/sessions/${date}/complete`, token, { rating: 5, feedback: 'QA' }, statuses);

  await t.test('Vai trò và quyền truy cập QR', async () => {
    await request('GET', qr, null, undefined, 401);
    await request('GET', qr, 'not-a-token', undefined, 401);
    await request('GET', qr, student.token, undefined, 403);
    await request('PUT', qr, tutor.token, { qrImage: png }, 403);
    await request('PUT', qr, blocked.token, { qrImage: png }, 403);
    await request('GET', '/admin/dashboard', student.token, undefined, 403);
    await request('POST', '/register', null, { fullName: 'QA', email: 'new@qa.invalid', password, role: 'admin' }, 400);
    assert.equal((await request('GET', qr, admin.token)).body.data.qrImage, '');
  });

<<<<<<< HEAD
  await t.test('Đăng ký tính số buổi theo ngày kết thúc học viên chọn', async () => {
    const { body: settings } = await request(
      'PUT',
      `/admin/tutors/${tutor.id}/course-settings`,
      admin.token,
      { pricePerSession: 200000 },
    );
    assert.equal(settings.data.pricePerSession, 200000);
    const adminTutor = (await adminDashboard()).tutors.find((item) => item._id === tutor.id);
    assert.equal(adminTutor.pricePerSession, 200000);
    assert.equal(Object.hasOwn(adminTutor, 'sessionsPerCourse'), false);
    await request('POST', '/enrollments', student.token, {
      tutorId: tutorProfileId, subject: 'Toán QA', daysOfWeek: [dayOfWeek(lesson1), dayOfWeek(lesson2)],
      startDate: lesson1, startTime: '18:00', timeZone: 'Asia/Ho_Chi_Minh',
    }, 400);
    const { body } = await request('POST', '/enrollments', student.token, {
      tutorId: tutorProfileId, subject: 'Toán QA', daysOfWeek: [dayOfWeek(lesson1), dayOfWeek(lesson2)],
      startDate: lesson1, endDate: lesson2, startTime: '18:00', timeZone: 'Asia/Ho_Chi_Minh',
      totalSessions: 500, tuitionFee: 1,
=======
  await t.test('Đăng ký lấy học phí từ gia sư và chỉ thu sau khi lớp được duyệt', async () => {
    await request('PUT', `/admin/tutors/${tutor.id}/course-settings`, admin.token, { pricePerSession: 200000, sessionsPerCourse: 2 });
    const { body } = await request('POST', '/enrollments', student.token, {
      tutorId: tutorProfileId, subject: 'Toán QA', daysOfWeek: [dayOfWeek(lesson1), dayOfWeek(lesson2)],
      startDate: lesson1, startTime: '18:00', timeZone: 'Asia/Ho_Chi_Minh', tuitionFee: 1,
>>>>>>> 5e8aa018bc8bbe54dc3c98a7fa61a1ae45977d10
    }, 201);
    enrollmentId = body.data._id;
    assert.equal(body.data.tuitionFee, expectedTuition);
    assert.equal(body.data.totalSessions, 2);
    assert.equal(body.data.endDate, lesson2);
    assert.equal(body.data.status, 'pending');
    await instructions(409);
    await submit(409);
    await payout(undefined, 409);
    await request('PUT', tutorPath(), tutor.token, { status: 'active' });
    assert.equal((await instructions()).body.data.enrollment.qrImage, '');
    await submit(409);
    await review('confirm', 409);
    await complete(lesson1, 409);
  });

  await t.test('Đổi QR, từ chối định dạng sai và ảnh quá 2 MB', async () => {
    for (const qrImage of ['', 'data:image/svg+xml;base64,AAAA', 'data:image/png;base64,AAAA', png.replace('png', 'jpeg')]) {
      await request('PUT', qr, admin.token, { qrImage }, 400);
    }
    const tooLarge = Buffer.alloc(2 * 1024 * 1024 + 1);
    Buffer.from('89504e470d0a1a0a', 'hex').copy(tooLarge);
    await request('PUT', qr, admin.token, { qrImage: `data:image/png;base64,${tooLarge.toString('base64')}` }, 400);
    await request('PUT', qr, admin.token, { qrImage: png });
    assert.equal((await request('GET', qr, admin.token)).body.data.qrImage, png);
    const entry = (await instructions()).body.data.enrollment;
    assert.equal(entry.qrImage, png);
    assert.equal(entry.tuitionFee, expectedTuition);
    assert.equal(entry.paymentStatus, 'unpaid');
    await instructions(404, other.token);
    await submit(404, other.token);
    await submit(403, tutor.token);
    await request('GET', '/enrollments/not-an-id/payment-instructions', student.token, undefined, 400);
    await request('PUT', `/admin/students/${other.id}${path()}/payment/review`, admin.token, { decision: 'confirm' }, 404);
  });

  await t.test('Học viên báo chuyển khoản, admin yêu cầu gửi lại, chặn báo trùng', async () => {
    const submissions = await Promise.all([submit([200, 409]), submit([200, 409])]);
    assert.deepEqual(submissions.map(({ status }) => status).sort(), [200, 409]);
    const entry = (await instructions()).body.data.enrollment;
    assert.equal(entry.paymentStatus, 'pending_confirmation');
    assert.equal(entry.qrImage, '');
    const stats = (await adminDashboard()).stats;
    assert.equal(stats.awaitingPaymentConfirmationCount, 1);
    assert.equal(stats.totalRevenue, 0);
    await review('invalid', 400);
    await review('confirm', 403, tutor.token);
    await review('confirm', 403, student.token);
    await payout(undefined, 409);
    await review('retry');
    assert.equal((await instructions()).body.data.enrollment.paymentStatus, 'unpaid');
    assert.equal((await instructions()).body.data.enrollment.qrImage, png);
    assert.equal((await adminDashboard()).stats.awaitingPaymentConfirmationCount, 0);
    await submit();
  });

  await t.test('Duyệt một lần, ghi doanh thu, cấp quyền học và gửi thông báo', async () => {
    const approvals = await Promise.all([review('confirm', [200, 409]), review('confirm', [200, 409])]);
    assert.deepEqual(approvals.map(({ status }) => status).sort(), [200, 409]);
    await review('retry', 409);
    await submit(409);
    const entry = (await instructions()).body.data.enrollment;
    assert.equal(entry.paymentStatus, 'paid');
    assert.equal(entry.qrImage, '');
    const stats = (await adminDashboard()).stats;
    assert.equal(stats.paidCount, 1);
    assert.equal(stats.awaitingPaymentConfirmationCount, 0);
    assert.equal(stats.totalRevenue, expectedTuition);
    assert.equal(stats.totalTutorPayout, 0);
    assert.equal(await Notification.countDocuments({ recipientId: student.id, type: 'tuition_payment_confirmed' }), 1);
    assert.equal((await tutorDashboard()).enrollments.find((item) => item._id === enrollmentId).paymentStatus, 'paid');
    await request('PUT', `${path()}/attendance`, student.token);
  });

<<<<<<< HEAD
  await t.test('Tìm toàn bộ lịch sử thao tác theo tên lớp hoặc học viên', async () => {
    const auditRoute = '/admin/audit-logs';
    await request('GET', `${auditRoute}?search=QA`, null, undefined, 401);
    await request('GET', `${auditRoute}?search=QA`, student.token, undefined, 403);
    await request('PUT', `${adminPath()}/meeting-link`, admin.token, { meetingLink: 'https://meet.example.test/room' });
    await request('PUT', `${adminPath()}/meeting-link`, admin.token, { meetingLink: '' });

    const studentRecord = await User.findById(student.id);
    const className = studentRecord.enrollments.id(enrollmentId).className;
    const byClass = (await request(
      'GET',
      `${auditRoute}?search=${encodeURIComponent(className)}`,
      admin.token,
    )).body.data;
    assert.ok(byClass.total >= 1);
    assert.ok(byClass.entries.filter((entry) => entry.targetId === enrollmentId).length >= 2);

    const byStudent = (await request(
      'GET',
      `${auditRoute}?search=${encodeURIComponent(studentRecord.fullName)}`,
      admin.token,
    )).body.data;
    assert.ok(byStudent.entries.some((entry) => entry.targetId === enrollmentId));
  });

  await t.test('Gia sư gửi yêu cầu hủy ca và giáo vụ nhận được thông tin', async () => {
    const lessonDate = futureDate(2);
    const makeupDate = futureDate(3);
    const studentRecord = await User.findById(student.id);
    studentRecord.enrollments.push({
      tutorId: tutorProfileId,
      tutorName: 'Gia sư QA',
      subject: 'Toán QA',
      className: 'Lớp QA',
      dayOfWeek: dayOfWeek(lessonDate),
      daysOfWeek: [dayOfWeek(lessonDate)],
      startDate: lessonDate,
      endDate: futureDate(30),
      startTime: '18:00',
      timeZone: 'Asia/Ho_Chi_Minh',
      durationMinutes: 90,
      feePerSession: expectedTuition / 2,
      totalSessions: 5,
      tuitionFee: expectedTuition,
      paymentStatus: 'paid',
      paymentMode: 'manual',
      paidAt: new Date(),
      status: 'active',
    });
    await studentRecord.save();
    const cancellationEnrollmentId = String(studentRecord.enrollments.at(-1)._id);
    const cancellationPath = `/tutor/students/${student.id}/enrollments/${cancellationEnrollmentId}/sessions/${lessonDate}/cancellation-requests`;
    const submitCancellation = (data, statuses = 201, token = tutor.token) =>
      request('POST', cancellationPath, token, data, statuses);
    const payload = {
      reason: 'Có việc đột xuất, xin đổi buổi học.',
      proposedSchedules: [{ date: makeupDate, time: '20:00' }],
    };

    await submitCancellation(payload, 404, otherTutor.token);
    await submitCancellation({ ...payload, reason: '  ' }, 400);
    await submitCancellation({
      ...payload,
      proposedSchedules: [
        { date: makeupDate, time: '20:00' },
        { date: makeupDate, time: '20:00' },
      ],
    }, 400);
    const { body } = await submitCancellation(payload);
    assert.equal(body.data.lessonDate, lessonDate);
    assert.equal(body.data.status, 'pending');
    assert.equal(body.data.reason, payload.reason);
    await submitCancellation(payload, 409);

    const adminClass = (await adminDashboard()).enrollments.find((item) => item._id === cancellationEnrollmentId);
    assert.equal(adminClass.cancellationRequests.length, 1);
    assert.equal(adminClass.cancellationRequests[0].proposedSchedules[0].date, makeupDate);
    assert.equal(await Notification.countDocuments({
      recipientId: admin.id,
      type: 'lesson_cancellation_requested',
      relatedEnrollmentId: cancellationEnrollmentId,
    }), 1);
    const tutorClass = (await tutorDashboard()).enrollments.find((item) => item._id === cancellationEnrollmentId);
    assert.equal(tutorClass.startDate, lessonDate);
    assert.equal(tutorClass.cancellationRequests[0].status, 'pending');
  });

=======
>>>>>>> 5e8aa018bc8bbe54dc3c98a7fa61a1ae45977d10
  await t.test('Chỉ ghi trả lương sau đủ ngày học khác nhau; kiểm tra quyền và tiền', async () => {
    await payout(undefined, 403, student.token);
    await payout(undefined, 403, tutor.token);
    await payout(undefined, 403, blocked.token);
    await payout(undefined, 409);
    await complete(lesson1, 404, otherTutor.token);
    await complete(lesson1);
    await complete(lesson1, 409);
    await payout(undefined, 409);

    const rawStudent = await User.findById(student.id);
    const enrollment = rawStudent.enrollments.id(enrollmentId);
    enrollment.sessions.push({ lessonDate: lesson1, completedAt: new Date() });
    const duplicateSessionId = enrollment.sessions.at(-1)._id;
    await rawStudent.save();
    await payout(undefined, 409);
    await User.updateOne({ _id: student.id, 'enrollments._id': enrollment._id }, {
      $pull: { 'enrollments.$.sessions': { _id: duplicateSessionId } },
    });

    await complete(lesson2);
    for (const amount of [0, -1, 1.25, '300000', expectedTuition + 1]) {
      await payout({ amount, reference: 'QA-PAYOUT' }, 400);
    }
    await payout({ amount: intendedPayout, reference: ' ' }, 400);
    await payout({ amount: intendedPayout, reference: 'x'.repeat(121) }, 400);
    assert.equal((await adminDashboard()).stats.totalTutorPayout, 0);
  });

  await t.test('Hai yêu cầu trả cùng lúc chỉ ghi một khoản; đối chiếu hồ sơ và số dư', async () => {
    const payouts = await Promise.all([payout(undefined, [200, 409]), payout(undefined, [200, 409])]);
    assert.deepEqual(payouts.map(({ status }) => status).sort(), [200, 409]);
    await payout(undefined, 409);
    const dashboard = await adminDashboard();
    assert.equal(dashboard.stats.totalRevenue, expectedTuition);
    assert.equal(dashboard.stats.totalTutorPayout, intendedPayout);
    assert.equal(dashboard.stats.tuitionAfterPayouts, expectedTuition - intendedPayout);
    const row = dashboard.enrollments.find((item) => item._id === enrollmentId);
    assert.equal(row.tutorPayout.amount, intendedPayout);
    assert.equal(row.tutorPayout.reference, 'QA-PAYOUT');
    assert.ok(row.tutorPayout.paidAt);
    const tutorRow = (await tutorDashboard()).enrollments.find((item) => item._id === enrollmentId);
    assert.equal(tutorRow.tutorPayout.amount, intendedPayout);
    assert.equal(tutorRow.tutorPayout.reference, undefined);
    const studentProfile = (await request('GET', '/profile', student.token)).body.data;
    assert.equal(studentProfile.enrollments.find((item) => item._id === enrollmentId).tutorPayout, undefined);
  });

  await t.test('Khoản thử và chuyển trực tiếp cũ được loại khỏi số thu và trả lương', async () => {
    const samples = await User.findById(other.id);
    const shared = { tutorId: tutorProfileId, tutorName: 'Gia sư QA', className: '10', status: 'active',
      feePerSession: 150000, totalSessions: 1, tuitionFee: 150000, sessions: [{ lessonDate: lesson1, completedAt: new Date() }] };
    samples.enrollments.push(
      { ...shared, subject: 'Toán lịch sử', paymentStatus: 'pending_confirmation', paymentSubmittedAt: new Date() },
      { ...shared, subject: 'Toán kiểm thử', paymentStatus: 'paid', paymentMode: 'test', paymentRecipient: 'center' },
      { ...shared, subject: 'Toán chưa có số buổi', paymentStatus: 'paid', paymentRecipient: 'center', totalSessions: 0 },
    );
    await samples.save();
    const [legacy, mock, incomplete] = samples.enrollments;
    const oldPath = (enrollment) => `/admin/students/${other.id}/enrollments/${enrollment._id}`;
    const baseline = (await adminDashboard()).stats.totalRevenue;
    await request('PUT', `${oldPath(legacy)}/payment/review`, admin.token, { decision: 'confirm' });
    for (const sample of [legacy, mock, incomplete]) {
      await request('PUT', `${oldPath(sample)}/payout`, admin.token, { amount: 100000, reference: 'QA-NOT-PAID' }, 409);
    }
    const stats = (await adminDashboard()).stats;
    assert.equal(stats.totalRevenue, baseline);
    assert.equal(stats.totalTutorPayout, intendedPayout);
    assert.equal(stats.testPaymentCount, 1);
  });

  if (process.env.TUTORCENTER_BROWSER_QA === '1') {
    await t.test('Trình duyệt Edge: tải QR, thanh toán, duyệt thu, dạy đủ buổi và trả lương', { timeout: 90000 }, async (browserTest) => {
      const { withEdge, removeQaTemp } = require('./edge-browser.cjs');
      const temp = await fs.mkdtemp(filePath.join(tmpdir(), 'tutorcenter-ui-qa-'));
      browserTest.after(() => removeQaTemp(temp, 'tutorcenter-ui-qa-'));
      const dist = filePath.join(temp, 'dist');
      const pngFile = filePath.join(temp, 'qr-test.png');
      await fs.writeFile(pngFile, Buffer.from(png.split(',')[1], 'base64'));
      const { build } = await import('vite');
      await build({ root: filePath.join(__dirname, '..', '..'), logLevel: 'warn', build: { outDir: dist, emptyOutDir: false } });
      app.use('/api/notifications', require('../routes/notificationRoutes'));
      app.use('/api/overview', require('../routes/overviewRoutes'));
      app.use(express.static(dist));
      app.get('/{*spa}', (_req, res) => res.sendFile(filePath.join(dist, 'index.html')));

      const email = 'browser-student@qa.invalid';
      const browserStudent = await User.create({ fullName: 'Học viên trình duyệt', role: 'student', email, password: hashedPassword, grade: '10' });
      const { body: login } = await request('POST', '/login', null, { email, password });
      const dateA = pastDate(49);
      const dateB = pastDate(46);
      const course = (await request('POST', '/enrollments', login.token, {
        tutorId: tutorProfileId, subject: 'Toán trình duyệt', daysOfWeek: [dayOfWeek(dateA), dayOfWeek(dateB)],
        startDate: dateA, startTime: '18:00', timeZone: 'Asia/Ho_Chi_Minh',
      }, 201)).body.data;
      const courseEndpoint = `/tutor/students/${browserStudent.id}/enrollments/${course._id}`;
      await request('PUT', courseEndpoint, tutor.token, { status: 'active' });
      await TuitionSettings.deleteOne({ _id: 'center-tuition' });

      await withEdge(async ({ send, evaluate, waitForText, click, until }) => {
        const useRole = async (token, role, userId) => {
          await send('Page.navigate', { url: `${origin}/login` });
          await waitForText('body', 'Đăng nhập');
          await evaluate((credential, currentRole, id) => {
            window.localStorage.setItem('token', credential);
            window.localStorage.setItem('role', currentRole);
            window.localStorage.setItem('userId', id);
          }, token, role, userId);
          await send('Page.navigate', { url: `${origin}/` });
        };
        const finance = async () => {
          await useRole(admin.token, 'admin', admin.id);
          await click('.admin-sidebar-nav', 'Tài chính');
          await waitForText('.tuition-qr-content', 'QR nhận học phí');
        };
        const payouts = 'section[aria-labelledby="tuition-payouts-title"]';
        const transfers = 'section[aria-labelledby="tuition-transfers-title"]';
        const payoutRow = (text) => until(() => evaluate((query, value) =>
          [...document.querySelectorAll(`${query} article`)].some((row) =>
            row.innerText.includes('Toán trình duyệt') && row.innerText.includes(value)), payouts, text), text);

        await finance();
        await waitForText('.tuition-qr-content', 'Chưa thiết lập');
        const { root } = await send('DOM.getDocument');
        const { nodeId } = await send('DOM.querySelector', { nodeId: root.nodeId, selector: 'input[aria-label="Chọn ảnh QR"]' });
        assert.ok(nodeId);
        await send('DOM.setFileInputFiles', { nodeId, files: [pngFile] });
        await waitForText('.tuition-qr-preview', 'Xem trước');
        await click('.tuition-qr-content', 'Lưu mã QR');
        await waitForText('.tuition-qr-content', 'Đang sử dụng');

        await useRole(login.token, 'student', browserStudent.id);
        await click('.tutor-sidebar-nav', 'Học phí');
        await waitForText('.student-courses-panel', 'Toán trình duyệt');
        await click('.student-courses-panel', 'Thanh toán');
        await waitForText('.tuition-checkout', 'Thanh toán học phí');
        await until(() => evaluate(() => document.querySelector('.tuition-checkout-transfer img')?.naturalWidth > 0), 'ảnh QR hiện trên trang thanh toán');
        await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: false });
        assert.ok(await evaluate(() => {
          const card = document.querySelector('.tuition-checkout-card').getBoundingClientRect();
          return card.left >= 0 && card.right <= document.documentElement.clientWidth;
        }));
        await click('.tuition-checkout', 'Tôi đã chuyển khoản');
        await waitForText('.tuition-checkout', 'Đang chờ quản trị viên');
        await send('Emulation.clearDeviceMetricsOverride');

        await finance();
        await waitForText(transfers, 'Học viên trình duyệt');
        await click(transfers, 'Xác nhận đã thu');
        await payoutRow('Đã dạy 0/2 buổi');
        assert.equal(await evaluate((query) => document.querySelector(query).innerText.includes('Hoàn thành trả lương'), payouts), false);

        await request('PUT', `${courseEndpoint}/sessions/${dateA}/complete`, tutor.token, { rating: 5 });
        await click(transfers, 'Làm mới');
        await payoutRow('Đã dạy 1/2 buổi');
        assert.equal(await evaluate((query) => document.querySelector(query).innerText.includes('Hoàn thành trả lương'), payouts), false);

        await request('PUT', `${courseEndpoint}/sessions/${dateB}/complete`, tutor.token, { rating: 5 });
        await click(transfers, 'Làm mới');
        await payoutRow('Đã dạy xong');
        await click(payouts, 'Hoàn thành trả lương');
        await evaluate(() => {
          const form = document.querySelector('.tuition-payout-form');
          const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
          for (const [type, value] of [['number', '250000'], ['text', 'QA-EDGE-PAYOUT']]) {
            const input = form.querySelector(`input[type="${type}"]`);
            setValue.call(input, value);
            input.dispatchEvent(new Event('input', { bubbles: true }));
          }
        });
        await click(payouts, 'Xác nhận đã trả');
        await waitForText('.tuition-payment-history', 'QA-EDGE-PAYOUT');
        assert.equal((await adminDashboard()).enrollments.find((item) => item._id === course._id).tutorPayout.amount, 250000);

        await useRole(login.token, 'student', browserStudent.id);
        await click('.tutor-sidebar-nav', 'Học phí');
        await waitForText('.student-courses-panel', 'Đã xác nhận học phí');
      });
    });
  }
});
