const express = require('express');
const {
  register,
  login,
  getProfile,
  updateProfile,
  getTutorDashboard,
  updateTutorEnrollmentStatus,
  completeTutorLesson,
  enrollStudent,
  markEnrollmentAttendance,
  changePassword,
  updateUserStatus,
  deleteUserByAdmin,
  getAdminDashboard,
  updateAdminMeetingLink,
  updateAdminEnrollmentStatus,
} = require('../Controllers/authController');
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
router.post('/enrollments', authMiddleware, enrollStudent);
router.put('/enrollments/:enrollmentId/attendance', authMiddleware, markEnrollmentAttendance);
router.put('/change-password', authMiddleware, changePassword);
router.get('/admin/dashboard', authMiddleware, adminMiddleware, getAdminDashboard);
router.put('/admin/students/:studentId/enrollments/:enrollmentId/meeting-link', authMiddleware, adminMiddleware, updateAdminMeetingLink);
router.put('/admin/students/:studentId/enrollments/:enrollmentId/status', authMiddleware, adminMiddleware, updateAdminEnrollmentStatus);
router.put('/admin/status/:id', authMiddleware, adminMiddleware, updateUserStatus);
router.delete('/admin/:id', authMiddleware, adminMiddleware, deleteUserByAdmin);
router.get('/tutors', getTutors);
router.get('/tutors/:id', getTutorById);

module.exports = router;
