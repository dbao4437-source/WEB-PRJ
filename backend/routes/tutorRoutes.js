const express = require('express');
const { getTutors, getTutorById, createTutor } = require('../Controllers/tutorController');
const authMiddleware = require('../middleware/authMiddleware');
const authorize = require('../middleware/authorize');
const { uploadImage } = require('../middleware/upload');
const {
  listTutors,
  getTutor,
  getMyTutor,
  updateMyTutor,
  updateTutorProfileById,
  updateAvailability,
} = require('../Controllers/tutorController');

const router = express.Router();

router.get('/', listTutors);
router.post('/upload/avatar', authMiddleware, authorize('admin', 'tutor'), uploadImage.single('image'), (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'Vui lòng chọn ảnh.' });
  return res.status(201).json({ path: `/uploads/${req.file.filename}` });
});
router.get('/me', authMiddleware, authorize('tutor'), getMyTutor);
router.put('/me', authMiddleware, authorize('tutor'), updateMyTutor);
router.put('/:id/availability', authMiddleware, authorize('tutor', 'admin'), updateAvailability);
router.get('/:id', getTutor);
router.put('/:id', authMiddleware, authorize('tutor'), updateTutorProfileById);
router.get('/', getTutors);
router.get('/:id', getTutorById);
router.post('/', createTutor);

module.exports = router;
