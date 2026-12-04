const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const authorize = require('../middleware/authorize');
const { uploadImage } = require('../middleware/upload');
const {
  changeMyPassword,
  getMe,
  removeUser,
  resetPassword,
  updateMe,
  usersList,
} = require('../Controllers/userController');

const router = express.Router();
router.use(authMiddleware);

router.get('/me', getMe);
router.put('/me', updateMe);
router.post('/me/avatar', uploadImage.single('image'), (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'Vui lòng chọn ảnh.' });
  return res.status(201).json({ path: `/uploads/${req.file.filename}` });
});
router.put('/me/password', authorize('student'), changeMyPassword);

router.get('/', authorize('admin'), usersList);
router.put('/:userId/password', authorize('admin'), resetPassword);
router.delete('/:userId', authorize('admin'), removeUser);

module.exports = router;
