import { Router } from 'express'
import { changeMyPassword, getMe, removeUser, resetPassword, updateMe, usersList } from '../controllers/userController.js'
import { authenticate, authorize } from '../middleware/auth.js'
import { requireDatabase } from '../config/database.js'
import { uploadImage } from '../middleware/upload.js'

const router = Router()
router.use(requireDatabase, authenticate)

router.get('/me', getMe)
router.put('/me', updateMe)
router.post('/me/avatar', uploadImage.single('image'), (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'Vui lòng chọn ảnh.' })
  return res.status(201).json({ path: `/uploads/${req.file.filename}` })
})
router.put('/me/password', authorize('student'), changeMyPassword)

router.get('/', authorize('admin'), usersList)
router.put('/:userId/password', authorize('admin'), resetPassword)
router.delete('/:userId', authorize('admin'), removeUser)

export default router
