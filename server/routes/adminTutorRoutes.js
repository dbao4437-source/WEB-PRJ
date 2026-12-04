const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const authorize = require('../middleware/authorize');
const {
  createAdminTutor,
  deleteAdminTutor,
  listAdminTutors,
  updateAdminTutor,
} = require('../Controllers/tutorController');

const router = express.Router();
router.use(authMiddleware, authorize('admin'));
router.get('/', listAdminTutors);
router.post('/', createAdminTutor);
router.put('/:id', updateAdminTutor);
router.delete('/:id', deleteAdminTutor);

module.exports = router;
