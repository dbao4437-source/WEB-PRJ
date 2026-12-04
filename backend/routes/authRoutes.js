const express = require('express');
const {
  register,
  login,
  getProfile,
  updateProfile,
  getTutorDashboard,
  updateTutorEnrollmentStatus,
  completeTutorLesson,
<<<<<<< HEAD
  requestTutorLessonCancellation,
=======
>>>>>>> 5e8aa018bc8bbe54dc3c98a7fa61a1ae45977d10
  enrollStudent,
  markEnrollmentAttendance,
  changePassword,
  updateUserStatus,
  deleteUserByAdmin,
  getAdminDashboard,
<<<<<<< HEAD
  searchAdminAuditLogs,
=======
>>>>>>> 5e8aa018bc8bbe54dc3c98a7fa61a1ae45977d10
  updateAdminMeetingLink,
  updateAdminEnrollmentStatus,
  updateTutorCourseSettings,
} = require('../Controllers/authController');
const {
  getEnrollmentPaymentInstructions,
  payEnrollmentTuition,
  getTuitionQr,
  updateTuitionQr,
  reviewTuitionTransfer,
  recordTutorPayout,
} = require('../features/enrollments/controllers/paymentController');
const {
  uploadClassMaterial,
  downloadClassMaterial,
} = require('../features/enrollments/controllers/classMaterialController');
const { getTutors, getTutorById } = require('../Controllers/tutorController');
const authMiddleware = require('../middleware/authMiddleware');
const adminMiddleware = require('../middleware/adminMiddleware');

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.get('/profile', authMiddleware, getProfile);
router.put('/profile', authMiddleware, updateProfile);
router.get('/tutor/dashboard', authMiddleware, getTutorDashboard);
router.put('/tutor/students/:studentId/enrollments/:enrollmentId', authMiddleware, updateTutorEnrollmentStatus);
router.put('/tutor/students/:studentId/enrollments/:enrollmentId/sessions/:lessonDate/complete', authMiddleware, completeTutorLesson);
<<<<<<< HEAD
router.post('/tutor/students/:studentId/enrollments/:enrollmentId/sessions/:lessonDate/cancellation-requests', authMiddleware, requestTutorLessonCancellation);
=======
>>>>>>> 5e8aa018bc8bbe54dc3c98a7fa61a1ae45977d10
router.post('/tutor/students/:studentId/enrollments/:enrollmentId/materials', authMiddleware, uploadClassMaterial);
router.get('/students/:studentId/enrollments/:enrollmentId/materials/:materialId', authMiddleware, downloadClassMaterial);
router.post('/enrollments', authMiddleware, enrollStudent);
router.get('/enrollments/:enrollmentId/payment-instructions', authMiddleware, getEnrollmentPaymentInstructions);
router.put('/enrollments/:enrollmentId/pay', authMiddleware, payEnrollmentTuition);
router.put('/enrollments/:enrollmentId/attendance', authMiddleware, markEnrollmentAttendance);
router.put('/change-password', authMiddleware, changePassword);
router.get('/admin/dashboard', authMiddleware, adminMiddleware, getAdminDashboard);
<<<<<<< HEAD
router.get('/admin/audit-logs', authMiddleware, adminMiddleware, searchAdminAuditLogs);
=======
>>>>>>> 5e8aa018bc8bbe54dc3c98a7fa61a1ae45977d10
router.put('/admin/tutors/:id/course-settings', authMiddleware, adminMiddleware, updateTutorCourseSettings);
router.get('/admin/tuition/qr', authMiddleware, adminMiddleware, getTuitionQr);
router.put('/admin/tuition/qr', authMiddleware, adminMiddleware, updateTuitionQr);
router.put('/admin/students/:studentId/enrollments/:enrollmentId/payment/review', authMiddleware, adminMiddleware, reviewTuitionTransfer);
router.put('/admin/students/:studentId/enrollments/:enrollmentId/payout', authMiddleware, adminMiddleware, recordTutorPayout);
router.put('/admin/students/:studentId/enrollments/:enrollmentId/meeting-link', authMiddleware, adminMiddleware, updateAdminMeetingLink);
router.put('/admin/students/:studentId/enrollments/:enrollmentId/status', authMiddleware, adminMiddleware, updateAdminEnrollmentStatus);
router.put('/admin/status/:id', authMiddleware, adminMiddleware, updateUserStatus);
router.delete('/admin/:id', authMiddleware, adminMiddleware, deleteUserByAdmin);
router.get('/tutors', getTutors);
router.get('/tutors/:id', getTutorById);

module.exports = router;
