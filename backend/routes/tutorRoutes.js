const express = require('express');
const { getTutors, getTutorById, createTutor } = require('../Controllers/tutorController');

const router = express.Router();

router.get('/', getTutors);
router.get('/:id', getTutorById);
router.post('/', createTutor);

module.exports = router;
