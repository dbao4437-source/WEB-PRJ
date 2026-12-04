const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const authorize = require('../middleware/authorize');
const { changeBookingStatus, createBooking, listBookings } = require('../Controllers/bookingController');

const router = express.Router();
router.post('/', authMiddleware, authorize('student'), createBooking);
router.get('/', authMiddleware, authorize('admin', 'tutor', 'student'), listBookings);
router.patch('/:id/approve', authMiddleware, authorize('admin', 'tutor'), (req, res, next) => {
  req.params.action = 'approve';
  return changeBookingStatus(req, res, next);
});
router.patch('/:id/reject', authMiddleware, authorize('admin', 'tutor'), (req, res, next) => {
  req.params.action = 'reject';
  return changeBookingStatus(req, res, next);
});

module.exports = router;
