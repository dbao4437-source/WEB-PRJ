const express = require('express');
const { getOverview } = require('../Controllers/overviewController');

const router = express.Router();
router.get('/', getOverview);

module.exports = router;
